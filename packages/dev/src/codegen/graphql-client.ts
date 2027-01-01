/** GraphQL-native introspection compiler. No traversal limits or RPC projection. */

import { readIntrospection, type TypeRef } from "./graphql.ts";
import { jsonSchemaToTs, type JsonSchema } from "./json-schema-ts.ts";
import { identifierOrThrow } from "./naming.ts";
import { isSensitiveMemberName } from "./openapi.ts";

export interface GraphQLArgument {
  readonly type: string;
  readonly description?: string;
  readonly defaultValue?: string;
  /**
   * The value is a secret: typed `Redacted<T>`, so a caller wraps what it
   * sends (the client unwraps it before it sends the request).
   * Set by the name rule for `String` / `ID` inputs, or by patch.
   */
  readonly sensitive?: true;
  /**
   * Root fields only: the client sends the argument as
   * `@<name>(<arg>: ...)` on the field. Set by patch.
   */
  readonly directive?: { readonly name: string; readonly arg: string };
  /**
   * The key the API recognizes a repeated mutation by: optional for the
   * caller, and core fills a missing one with a new UUID. On a mutation's
   * argument, or on a field of an input that mutations take directly.
   * Set by patch.
   */
  readonly idempotencyToken?: true;
}
export interface GraphQLField {
  readonly type: string;
  readonly args: Record<string, GraphQLArgument>;
  readonly errors: readonly string[];
  readonly description?: string;
  readonly deprecated?: string | true;
  /**
   * The value is a secret: typed `Redacted<…>` and wrapped at runtime.
   * Set by the name rule for `String` / `ID` fields, or by patch.
   */
  readonly sensitive?: true;
}
export interface GraphQLType {
  readonly kind: string;
  readonly description?: string;
  readonly fields?: Record<string, GraphQLField>;
  readonly inputFields?: Record<string, GraphQLArgument>;
  readonly enumValues?: readonly string[];
  readonly possibleTypes?: readonly string[];
  readonly interfaces?: readonly string[];
  /** TypeScript scalar representation; custom JSON scalars default to unknown. */
  readonly scalar?: string;
  /** JSON Schema of a scalar's value, emitted as `export type <Name>`. Wins over `scalar`. */
  readonly schema?: JsonSchema;
}
export interface GraphQLErrorDefinition {
  readonly description?: string;
  readonly category?: string;
  readonly retryable?: boolean;
  readonly matchers: readonly {
    readonly code?: string;
    readonly message?: string;
    readonly messageIncludes?: string;
  }[];
}
export interface GraphQLModel {
  readonly version: 1;
  readonly queryType: string;
  readonly mutationType?: string;
  readonly subscriptionType?: string;
  readonly types: Record<string, GraphQLType>;
  readonly errors: Record<string, GraphQLErrorDefinition>;
  readonly globalErrors: readonly string[];
}

export const graphqlTypeString = (ref: TypeRef): string => {
  if (ref.kind === "NON_NULL" || ref.kind === "LIST") {
    if (!ref.ofType) throw new Error(`Incomplete GraphQL ${ref.kind} reference`);
    const inner = graphqlTypeString(ref.ofType);
    return ref.kind === "NON_NULL" ? `${inner}!` : `[${inner}]`;
  }
  if (!ref.name) throw new Error("Unnamed GraphQL type reference");
  return ref.name;
};

/** Retain every schema coordinate, wrapper, default and abstract-type relationship. */
export const convertGraphQLClient = (
  introspection: unknown,
  options: {
    readonly scalars?: Readonly<Record<string, string>>;
    /** Scalar name → JSON Schema of its value, e.g. from a file the spec links to. */
    readonly scalarSchemas?: Readonly<Record<string, JsonSchema>>;
  } = {},
): GraphQLModel => {
  const schema = readIntrospection(introspection);
  const scalars = {
    String: "string",
    ID: "string",
    Int: "number",
    Float: "number",
    Boolean: "boolean",
    ...options.scalars,
  };
  // The converters' shared name rule, for string values (`password`, `token`, `apiKey`).
  const sensitiveMark = (
    name: string,
    type: string,
    parent: string,
  ): { readonly sensitive?: true } => {
    const named = type.replace(/[[\]!]/g, "");
    return (named === "String" || named === "ID") && isSensitiveMemberName(name, { parent })
      ? { sensitive: true }
      : {};
  };
  const argument = (
    value: {
      name: string;
      type: TypeRef;
      description?: string | null;
      defaultValue?: string | null;
    },
    parent: string,
  ): GraphQLArgument => {
    const type = graphqlTypeString(value.type);
    return {
      type,
      ...(value.description ? { description: value.description } : {}),
      ...(value.defaultValue != null ? { defaultValue: value.defaultValue } : {}),
      ...sensitiveMark(value.name, type, parent),
    };
  };
  const types: Record<string, GraphQLType> = {};
  for (const type of [...schema.types].sort((a, b) => a.name.localeCompare(b.name))) {
    if (type.name.startsWith("__")) continue;
    types[type.name] = {
      kind: type.kind,
      ...(type.description ? { description: type.description } : {}),
      ...(type.kind === "SCALAR"
        ? { scalar: scalars[type.name as keyof typeof scalars] ?? "unknown" }
        : {}),
      ...(type.fields
        ? {
            fields: Object.fromEntries(
              [...type.fields]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((field) => [
                  field.name,
                  {
                    type: graphqlTypeString(field.type),
                    args: Object.fromEntries(
                      field.args.map((arg) => [arg.name, argument(arg, field.name)]),
                    ),
                    errors: [],
                    ...sensitiveMark(field.name, graphqlTypeString(field.type), type.name),
                    ...(field.description ? { description: field.description } : {}),
                    ...(field.isDeprecated
                      ? {
                          deprecated:
                            (
                              field as typeof field & {
                                deprecationReason?: string;
                              }
                            ).deprecationReason || true,
                        }
                      : {}),
                  },
                ]),
            ),
          }
        : {}),
      ...(type.inputFields
        ? {
            inputFields: Object.fromEntries(
              type.inputFields.map((field) => [field.name, argument(field, type.name)]),
            ),
          }
        : {}),
      ...(type.enumValues ? { enumValues: type.enumValues.map((value) => value.name) } : {}),
      ...(type.possibleTypes ? { possibleTypes: type.possibleTypes.map((ref) => ref.name!) } : {}),
      ...("interfaces" in type && Array.isArray(type.interfaces)
        ? {
            interfaces: type.interfaces.map((ref: { name: string }) => ref.name),
          }
        : {}),
    };
  }
  for (const [name, value] of Object.entries(options.scalarSchemas ?? {})) {
    const type = types[name];
    if (type?.kind !== "SCALAR") throw new Error(`scalarSchemas: ${name} is not a GraphQL scalar`);
    types[name] = { ...type, schema: value };
  }
  return {
    version: 1,
    queryType: schema.queryType.name,
    ...(schema.mutationType ? { mutationType: schema.mutationType.name } : {}),
    ...(schema.subscriptionType ? { subscriptionType: schema.subscriptionType.name } : {}),
    types,
    errors: {},
    globalErrors: [],
  };
};

/** Reject dangling schema/error references after patches, before generating code. */
export const validateGraphQLModel = (model: GraphQLModel): void => {
  const checkType = (ref: string, coordinate: string) => {
    const name = ref.replace(/[[\]!]/g, "");
    if (!model.types[name]) throw new Error(`${coordinate}: unknown GraphQL type ${name}`);
  };
  const checkError = (error: string, coordinate: string) => {
    if (!model.errors[error]) throw new Error(`${coordinate}: unknown GraphQL error ${error}`);
  };
  const checkInput = (input: GraphQLArgument, coordinate: string) => {
    checkType(input.type, coordinate);
    if (input.sensitive && model.types[peelRef(input.type).name]?.kind !== "SCALAR")
      throw new Error(`${coordinate}: only scalar inputs can be sensitive`);
    if (input.idempotencyToken && !["String", "String!"].includes(input.type))
      throw new Error(`${coordinate}: an idempotency key must be a String`);
  };
  const hasToken = (ref: string): boolean =>
    Object.values(model.types[ref.replace(/[[\]!]/g, "")]?.inputFields ?? {}).some(
      (field) => field.idempotencyToken,
    );
  for (const name of [model.queryType, model.mutationType, model.subscriptionType]) {
    if (name && !model.types[name]) throw new Error(`Unknown GraphQL root ${name}`);
  }
  for (const error of model.globalErrors) checkError(error, "globalErrors");
  for (const [name, type] of Object.entries(model.types)) {
    identifierOrThrow(name, "GraphQL type");
    for (const [fieldName, field] of Object.entries(type.fields ?? {})) {
      identifierOrThrow(fieldName, `${name}: GraphQL field`);
      const coordinate = `${name}.${fieldName}`;
      checkType(field.type, coordinate);
      for (const [argName, arg] of Object.entries(field.args)) {
        identifierOrThrow(argName, `${coordinate}: GraphQL argument`);
        const at = `${coordinate}(${argName})`;
        checkInput(arg, at);
        if (arg.directive && name !== model.queryType && name !== model.mutationType)
          throw new Error(`${at}: only a root field's argument can be sent in a directive`);
        if (arg.idempotencyToken && name !== model.mutationType)
          throw new Error(`${at}: only a mutation's argument can be an idempotency key`);
        if (hasToken(arg.type) && (name !== model.mutationType || arg.type.startsWith("[")))
          throw new Error(`${at}: an input with an idempotency key must be a mutation's argument`);
      }
      for (const error of field.errors) checkError(error, coordinate);
      if (field.sensitive && model.types[peelRef(field.type).name]?.kind !== "SCALAR")
        throw new Error(`${coordinate}: only scalar fields can be sensitive`);
    }
    for (const [fieldName, field] of Object.entries(type.inputFields ?? {})) {
      identifierOrThrow(fieldName, `${name}: GraphQL input field`);
      const at = `${name}.${fieldName}`;
      checkInput(field, at);
      if (field.directive) throw new Error(`${at}: an input field can't be sent in a directive`);
      if (hasToken(field.type))
        throw new Error(`${at}: an input with an idempotency key must be a mutation's argument`);
    }
    for (const member of [...(type.possibleTypes ?? []), ...(type.interfaces ?? [])])
      checkType(member, name);
    if (type.schema !== undefined && type.kind !== "SCALAR")
      throw new Error(`${name}: only scalars can have a schema`);
  }
};

const isRequired = (input: GraphQLArgument): boolean =>
  input.type.endsWith("!") && !input.idempotencyToken;
const literal = (value: unknown): string => JSON.stringify(value);
const union = (values: readonly string[]): string => (values.length ? values.join(" | ") : "never");
const documentation = (description?: string): string =>
  description ? `/** ${description.replaceAll("*/", "* /")} */\n` : "";
const PRIMITIVE_ATOM = `(?:string|number|boolean|bigint|unknown|any|never|void|null|undefined|"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')`;
const PRIMITIVE_SCALAR = new RegExp(`^${PRIMITIVE_ATOM}(?:\\s*\\|\\s*${PRIMITIVE_ATOM})*$`);

export interface GenerateGraphQLClientOptions {
  readonly transportImport: string;
  readonly transportName?: string;
  readonly requirementsType: string;
  readonly requirementsImport: string;
  /** Optional legacy-name aliases, e.g. createProject -> projectCreate. */
  readonly operationAliases?: Readonly<Record<string, string>>;
  /** Export name for the root object (`Railway`, `Eas`, …). Default `"Sdk"`. */
  readonly sdkName?: string;
}

/** `Query` members in `@distilled.cloud/core/graphql` that a GraphQL field can't shadow. */
const reservedQueryMembers = new Set(["pipe", "expr"]);

const peelRef = (ref: string): { name: string; list: boolean; nonNull: boolean } => {
  let text = ref;
  let nonNull = false;
  let list = false;
  if (text.endsWith("!")) {
    nonNull = true;
    text = text.slice(0, -1);
  }
  if (text.startsWith("[") && text.endsWith("]")) {
    list = true;
    text = text.slice(1, -1);
    if (text.endsWith("!")) text = text.slice(0, -1);
  }
  return { name: text, list, nonNull };
};

/**
 * Emit a Query-algebra SDK: TypeMeta + TS types + named roots
 * (`me`, `project`, …). Combinators stay in `@distilled.cloud/core/query`;
 * this file only describes the schema as lazy lenses.
 */
export const generateGraphQLClient = (
  model: GraphQLModel,
  options: GenerateGraphQLClientOptions,
): string => {
  validateGraphQLModel(model);
  const sdkName = options.sdkName ?? "Sdk";
  const skipRoots = new Set(
    [model.queryType, model.mutationType, model.subscriptionType].filter(
      (name): name is string => typeof name === "string",
    ),
  );
  /**
   * Root operation types are not emitted, so a field returning one (GitHub's
   * Relay-compat `Query.relay: Query!`) cannot be selected; it is left out.
   */
  const selectable = ([, field]: [string, GraphQLField]): boolean =>
    !skipRoots.has(peelRef(field.type).name);
  const scalarSchemas = new Map(
    Object.entries(model.types).flatMap(([name, type]) =>
      type.kind === "SCALAR" && type.schema
        ? [[name, jsonSchemaToTs(type.schema, name)] as const]
        : [],
    ),
  );
  const tsNamed = (name: string): string => {
    const type = model.types[name];
    if (!type) return "unknown";
    if (scalarSchemas.has(name)) return name;
    if (type.kind === "SCALAR") return type.scalar ?? "unknown";
    if (type.kind === "ENUM")
      return (type.enumValues ?? []).map((value) => JSON.stringify(value)).join(" | ") || "string";
    return name;
  };
  /** Relay `edges { node }` → node type name, else undefined. */
  const connectionNode = (typeName: string): string | undefined => {
    const type = model.types[typeName];
    const edges = type?.fields?.edges;
    if (!edges) return undefined;
    const edgeRef = peelRef(edges.type);
    if (!edgeRef.list) return undefined;
    const node = model.types[edgeRef.name]?.fields?.node;
    if (!node) return undefined;
    const nodeName = peelRef(node.type).name;
    const kind = model.types[nodeName]?.kind;
    if (kind !== "OBJECT" && kind !== "INTERFACE" && kind !== "UNION") {
      return undefined;
    }
    return nodeName;
  };
  /** Input type: nullable GraphQL inputs (no `!`) accept `null`. */
  const tsArg = (ref: string, sensitive = false): string => {
    const nonNull = ref.endsWith("!");
    const inner = nonNull ? ref.slice(0, -1) : ref;
    const ts =
      inner.startsWith("[") && inner.endsWith("]")
        ? `ReadonlyArray<${tsArg(inner.slice(1, -1), sensitive)}>`
        : sensitive
          ? `Redacted.Redacted<${tsNamed(inner)}>`
          : tsNamed(inner);
    return nonNull ? ts : `${ts} | null`;
  };
  const isPrimitiveScalar = (ts: string): boolean => PRIMITIVE_SCALAR.test(ts.trim());
  const scalarCheck = (ref: string): string | undefined => {
    const name = ref.replace(/[[\]!]/g, "");
    if (["String", "ID", "Int", "Float", "Boolean"].includes(name)) return undefined;
    const type = model.types[name];
    if (type?.kind === "ENUM") return "string";
    if (type?.kind !== "SCALAR" || scalarSchemas.has(name)) return undefined;
    const kinds = new Set<string>();
    for (const atom of (type.scalar ?? "unknown").split("|").map((part) => part.trim())) {
      if (atom === "string" || /^(["']).*\1$/.test(atom)) kinds.add("string");
      else if (atom === "number" || atom === "boolean") kinds.add(atom);
      else return undefined;
    }
    return [...kinds].join("|");
  };
  const isOpaqueScalar = (name: string): boolean => {
    const type = model.types[name];
    if (type?.kind !== "SCALAR") return false;
    return !isPrimitiveScalar(scalarSchemas.get(name) ?? type.scalar ?? "unknown");
  };
  /** Response type: nullable GraphQL types (no `!`) include `null`. */
  const tsOutput = (ref: string, sensitive = false): string => {
    const nonNull = ref.endsWith("!");
    const inner = nonNull ? ref.slice(0, -1) : ref;
    let ts: string;
    if (inner.startsWith("[") && inner.endsWith("]")) {
      ts = `ReadonlyArray<${tsOutput(inner.slice(1, -1), sensitive)}>`;
    } else if (sensitive) {
      ts = `Redacted.Redacted<${tsNamed(inner)}>`;
    } else {
      const node = connectionNode(inner);
      ts = node
        ? `ReadonlyArray<${tsNamed(node)}>`
        : isOpaqueScalar(inner)
          ? `OpaqueScalar<${tsNamed(inner)}>`
          : tsNamed(inner);
    }
    return nonNull ? ts : `${ts} | null`;
  };
  /** `readonly id: string; readonly first?: number | null | undefined` for a field's arguments. */
  const argFieldsOf = (
    field: GraphQLField,
  ): { readonly ts: string; readonly required: boolean } => {
    const entries = Object.entries(field.args);
    const required = entries.filter(([, arg]) => isRequired(arg));
    const optional = entries.filter(([, arg]) => !isRequired(arg));
    return {
      ts: [
        ...required.map(
          ([argName, arg]) => `readonly ${argName}: ${tsArg(arg.type, arg.sensitive)}`,
        ),
        ...optional.map(
          ([argName, arg]) => `readonly ${argName}?: ${tsArg(arg.type, arg.sensitive)} | undefined`,
        ),
      ].join("; "),
      required: required.length > 0,
    };
  };
  /**
   * A non-root object or scalar field with arguments is a call through a
   * Query (`FieldWithArgs`). List and connection fields keep their
   * untyped call signature.
   */
  const takesArgs = (field: GraphQLField): boolean => {
    if (Object.keys(field.args).length === 0) return false;
    const { name, list } = peelRef(field.type);
    return !list && !connectionNode(name);
  };
  /** A field's type in a generated data interface. */
  const tsField = (field: GraphQLField): string => {
    const value = tsOutput(field.type, field.sensitive);
    if (!takesArgs(field)) return value;
    const args = argFieldsOf(field);
    return `FieldWithArgs<${value}, { ${args.ts} }${args.required ? "" : ", false"}>`;
  };
  const isObjectLike = (name: string): boolean => {
    const kind = model.types[name]?.kind;
    return kind === "OBJECT" || kind === "INTERFACE";
  };
  const isComposite = (name: string): boolean =>
    isObjectLike(name) || model.types[name]?.kind === "UNION";
  const fieldMeta = (fieldName: string, field: GraphQLField): string => {
    const { name, list } = peelRef(field.type);
    const argTypes = Object.keys(field.args).length
      ? `{ ${Object.entries(field.args)
          .map(([argName, arg]) => `${argName}: ${JSON.stringify(arg.type)}`)
          .join(", ")} }`
      : undefined;
    const type = JSON.stringify(field.type);
    const objectArgs = (target: string) =>
      `${JSON.stringify(fieldName)}, ${target}, ${argTypes ?? "undefined"}, ${type}`;
    const node = !list ? connectionNode(name) : undefined;
    if (node) return `connectionField(${objectArgs(node)})`;
    if (list && isComposite(name)) return `listField(${objectArgs(name)})`;
    if (isComposite(name)) {
      return `objectField(${objectArgs(name)})`;
    }
    const check = scalarCheck(field.type);
    const options = [
      ...(argTypes ? [`argTypes: ${argTypes}`] : []),
      ...(field.sensitive ? ["sensitive: true"] : []),
      `type: ${type}`,
      ...(check ? [`check: ${JSON.stringify(check)}`] : []),
    ];
    return `scalarField(${JSON.stringify(fieldName)}, { ${options.join(", ")} })`;
  };
  // Errors: one tagged class per declared error, a runtime spec per class,
  // and per-root error unions (field errors ∪ global errors).
  const errorTags = Object.keys(model.errors).sort();
  const globalErrorType = `${sdkName}GlobalError`;
  const reserved = new Set([
    ...Object.keys(model.types),
    sdkName,
    `${sdkName}Error`,
    globalErrorType,
    "S",
    "Category",
    "Redacted",
    "OpaqueScalar",
    "errorFields",
  ]);
  for (const tag of errorTags) {
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(tag))
      throw new Error(`GraphQL error tag ${tag} is not a valid identifier`);
    for (const name of [tag, `${tag}Spec`])
      if (reserved.has(name)) throw new Error(`GraphQL error ${tag} collides with ${name}`);
  }
  const globalErrors = [...model.globalErrors].sort();
  const rootErrors = (field: GraphQLField) => {
    const fieldOnly = [...new Set(field.errors)]
      .filter((tag) => !globalErrors.includes(tag))
      .sort();
    const type = union([...fieldOnly, globalErrorType]);
    const specs = fieldOnly.length
      ? `[${fieldOnly.map((tag) => `${tag}Spec`).join(", ")}, ...globalErrors]`
      : "globalErrors";
    return { type, specs };
  };
  /** The `argOptions` of a root field, or undefined when its arguments need none. */
  const rootArgOptions = (field: GraphQLField): string | undefined => {
    const args = Object.entries(field.args);
    const directiveArgs = args.flatMap(([argName, { directive, type }]) =>
      directive
        ? [
            `${argName}: { directive: ${literal(directive.name)}, arg: ${literal(directive.arg)}, type: ${literal(type)} }`,
          ]
        : [],
    );
    const tokens = args.flatMap(([argName, arg]) =>
      arg.idempotencyToken
        ? [[argName]]
        : Object.entries(model.types[peelRef(arg.type).name]?.inputFields ?? {}).flatMap(
            ([fieldName, input]) => (input.idempotencyToken ? [[argName, fieldName]] : []),
          ),
    );
    const options = [
      ...(directiveArgs.length ? [`directiveArgs: { ${directiveArgs.join(", ")} }`] : []),
      ...(tokens.length ? [`idempotencyTokens: ${literal(tokens)}`] : []),
    ];
    return options.length ? `{ ${options.join(", ")} }` : undefined;
  };
  const rootFn = (kind: "query" | "mutation", fieldName: string, field: GraphQLField): string => {
    const errors = rootErrors(field);
    const { name, list } = peelRef(field.type);
    const node = !list ? connectionNode(name) : undefined;
    const resultTs = tsOutput(field.type, field.sensitive);
    const argEntries = Object.entries(field.args);
    const wireArgs = argEntries.filter(([, arg]) => !arg.directive);
    const argTypes =
      wireArgs.length > 0
        ? `{ ${wireArgs.map(([argName, arg]) => `${argName}: ${JSON.stringify(arg.type)}`).join(", ")} }`
        : undefined;
    const argFields = argFieldsOf(field);
    const sig =
      argEntries.length === 0
        ? ""
        : argFields.required
          ? `args: { ${argFields.ts} }`
          : `args?: { ${argFields.ts} }`;
    const argsExpr = argEntries.length === 0 ? ", undefined" : ", args";
    const argTypesExpr = argTypes ? `, ${argTypes}` : ", undefined";
    const check = scalarCheck(field.type);
    const argOptions = rootArgOptions(field);
    const options = [
      ...(field.sensitive ? ["sensitive: true"] : []),
      `type: ${JSON.stringify(field.type)}`,
      ...(check ? [`check: ${JSON.stringify(check)}`] : []),
      ...(argOptions ? [`argOptions: ${argOptions}`] : []),
    ];
    const rest = `${argsExpr}${argTypesExpr}, ${errors.specs}, { ${options.join(", ")} }`;
    const result = `Query<${resultTs}, ${errors.type}>`;
    const call = (helper: string, target: string) =>
      `${helper}(${JSON.stringify(kind)}, ${JSON.stringify(fieldName)}, ${target}${rest})`;
    const body = node
      ? call("rootConnection", node)
      : isComposite(name)
        ? call(list ? "rootList" : "root", name)
        : call("rootLeaf", String(list));
    return `  ${fieldName}: (${sig}): ${result} =>\n    ${body},`;
  };

  const objects: string[] = [];
  const enums: string[] = [];
  const inputs: string[] = [];
  const unions: string[] = [];
  for (const [name, type] of Object.entries(model.types)) {
    if (name.startsWith("__") || skipRoots.has(name)) continue;
    if (type.kind === "OBJECT" || type.kind === "INTERFACE") objects.push(name);
    else if (type.kind === "ENUM") enums.push(name);
    else if (type.kind === "INPUT_OBJECT") inputs.push(name);
    else if (type.kind === "UNION") unions.push(name);
  }
  objects.sort();
  enums.sort();
  inputs.sort();
  unions.sort();
  // Field tables are module-private, so a taken name gets a suffix rather than an error.
  const taken = new Set([...reserved, ...errorTags.flatMap((tag) => [tag, `${tag}Spec`])]);
  const tables = new Map<string, string>();
  for (const name of objects) {
    let table = `${name}Fields`;
    while (taken.has(table)) table += "_";
    taken.add(table);
    tables.set(name, table);
  }

  const lines: string[] = [
    "// AUTO-GENERATED by scripts/generate.ts. Do not edit.",
    `import * as S from "effect/Schema";`,
    ...(Object.values(model.types).some(
      (type) =>
        Object.values(type.fields ?? {}).some(
          (field) => field.sensitive || Object.values(field.args).some((arg) => arg.sensitive),
        ) || Object.values(type.inputFields ?? {}).some((field) => field.sensitive),
    )
      ? [`import type * as Redacted from "effect/Redacted";`]
      : []),
    `import * as Category from "@distilled.cloud/core/category";`,
    `import {`,
    `  connectionField,`,
    `  errorFields,`,
    `  errorSpec,`,
    `  listField,`,
    `  objectField,`,
    `  root,`,
    `  rootConnection,`,
    `  rootLeaf,`,
    `  rootList,`,
    `  scalarField,`,
    `  type ErrorSpec,`,
    `  type FieldWithArgs,`,
    `  type OpaqueScalar,`,
    `  type Query,`,
    `  type TypeMeta,`,
    `} from "@distilled.cloud/core/graphql";`,
    "",
  ];

  const categories: Record<string, string> = {
    auth: "withAuthError",
    badRequest: "withBadRequestError",
    notFound: "withNotFoundError",
    throttling: "withThrottlingError",
    quota: "withQuotaError",
    server: "withServerError",
    conflict: "withConflictError",
  };
  for (const tag of errorTags) {
    const error = model.errors[tag]!;
    if (error.category && !categories[error.category])
      throw new Error(`GraphQL error ${tag}: unknown category ${error.category}`);
    const pipes = [
      error.category ? `Category.${categories[error.category]}` : undefined,
      error.retryable
        ? `Category.withRetryable(${error.category === "throttling" ? "{ throttling: true }" : ""})`
        : undefined,
    ].filter(Boolean);
    const options = [
      error.retryable ? "retryable: true" : undefined,
      globalErrors.includes(tag) ? "global: true" : undefined,
    ].filter(Boolean);
    lines.push(
      documentation(error.description) +
        `export class ${tag} extends S.TaggedError<${tag}>()(${literal(tag)}, errorFields)${pipes.length ? `.pipe(${pipes.join(", ")})` : ""} {}`,
      `const ${tag}Spec: ErrorSpec<${tag}> = errorSpec(${tag}, ${literal(tag)}, ${JSON.stringify(error.matchers)}${options.length ? `, { ${options.join(", ")} }` : ""});`,
      "",
    );
  }
  lines.push(
    `/** Errors every ${sdkName} root field can return. */`,
    `export type ${globalErrorType} = ${union(globalErrors)};`,
    `const globalErrors: ReadonlyArray<ErrorSpec> = [${globalErrors.map((tag) => `${tag}Spec`).join(", ")}];`,
    "",
    `/** Every typed error the ${sdkName} SDK declares. */`,
    `export type ${sdkName}Error = ${union(errorTags)};`,
    "",
  );

  for (const name of enums) {
    const type = model.types[name]!;
    lines.push(
      documentation(type.description) +
        `export type ${name} = ${union((type.enumValues ?? []).map(literal))};`,
      "",
    );
  }

  for (const [name, ts] of [...scalarSchemas].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(documentation(model.types[name]!.description) + `export type ${name} = ${ts};`, "");
  }

  for (const name of inputs) {
    const type = model.types[name]!;
    const fields = Object.entries(type.inputFields ?? {}).map(
      ([fieldName, field]) =>
        `  readonly ${fieldName}${isRequired(field) ? "" : "?"}: ${tsArg(field.type, field.sensitive)}${isRequired(field) ? "" : " | undefined"};`,
    );
    lines.push(documentation(type.description) + `export interface ${name} {`, ...fields, "}", "");
  }

  for (const name of unions) {
    const type = model.types[name]!;
    lines.push(
      documentation(type.description) +
        `export interface ${name} {\n  readonly __typename: ${union((type.possibleTypes ?? []).map(literal))};\n}`,
      "",
    );
  }

  for (const name of objects) {
    const type = model.types[name]!;
    for (const [fieldName] of Object.entries(type.fields ?? {}).filter(selectable)) {
      if (reservedQueryMembers.has(fieldName))
        throw new Error(
          `${name}.${fieldName}: a Query member has this name; remove the field with a patch`,
        );
    }
    const fields = Object.entries(type.fields ?? {})
      .filter(selectable)
      .map(([fieldName, field]) => `  readonly ${fieldName}: ${tsField(field)};`);
    lines.push(documentation(type.description) + `export interface ${name} {`, ...fields, "}", "");
  }

  for (const name of objects) {
    lines.push(
      `export const ${name}: TypeMeta = { name: ${JSON.stringify(name)}, get fields() { return ${tables.get(name)}; } };`,
    );
  }
  for (const name of unions) {
    lines.push(
      `export const ${name}: TypeMeta = { name: ${JSON.stringify(name)}, fields: { __typename: scalarField("__typename") } };`,
    );
  }
  lines.push("");

  for (const name of objects) {
    const type = model.types[name]!;
    lines.push(`const ${tables.get(name)}: TypeMeta["fields"] = {`);
    for (const [fieldName, field] of Object.entries(type.fields ?? {}).filter(selectable)) {
      lines.push(`  ${fieldName}: ${fieldMeta(fieldName, field)},`);
    }
    lines.push("};", "");
  }

  lines.push(`export const ${sdkName} = {`);
  const queryNames = new Set<string>();
  const queryType = model.types[model.queryType];
  if (queryType?.fields) {
    for (const [fieldName, field] of Object.entries(queryType.fields).filter(selectable)) {
      queryNames.add(fieldName);
      lines.push(rootFn("query", fieldName, field));
    }
  }
  if (model.mutationType) {
    const mutationType = model.types[model.mutationType];
    if (mutationType?.fields) {
      for (const [fieldName, field] of Object.entries(mutationType.fields).filter(selectable)) {
        const exportName = queryNames.has(fieldName) ? `${fieldName}Mutation` : fieldName;
        const line = rootFn("mutation", fieldName, field);
        lines.push(
          exportName === fieldName ? line : line.replace(`  ${fieldName}:`, `  ${exportName}:`),
        );
      }
    }
  }
  lines.push("};", "");
  // Import only the runtime helpers the module uses (a schema with no
  // connection root needs no `rootConnection`).
  const code = lines.join("\n") + "\n";
  const importEnd = code.indexOf('} from "@distilled.cloud/core/graphql";');
  const rest = code.slice(importEnd);
  return (
    code
      .slice(0, importEnd)
      .replace(/^  (?:type )?(\w+),\n/gm, (line, name: string) =>
        new RegExp(`\\b${name}\\b`).test(rest) ? line : "",
      ) + rest
  );
};
