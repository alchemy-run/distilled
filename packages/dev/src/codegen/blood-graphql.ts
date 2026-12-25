/**
 * A GraphQL schema as the Smithy model `blood.ts` compiles (dev-time only).
 *
 * Each root field is an operation whose input is its arguments. Its output is
 * a type the caller declares: a GraphQL selection is the struct it decodes
 * into (`distilled.graphql.Selection`), so object types are not generated.
 *
 * An optional member of an `…Update…` input is a `std.FieldPatch`, as
 * leaving it out and sending `null` differ there. Elsewhere it is an `Option`.
 */

import type { BloodGraphQL, BloodServiceError } from "./blood.ts";
import { ERROR_CATEGORIES_TRAIT } from "./generator.ts";
import type {
  GraphQLArgument,
  GraphQLErrorDefinition,
  GraphQLField,
  GraphQLModel,
} from "./graphql-client.ts";
import { upperFirst } from "./naming.ts";
import { isSensitiveMemberName } from "./openapi.ts";
import {
  ATTRIBUTES_TRAIT,
  OPERATION_TRAIT,
  SERVICE_TRAIT,
  type GraphQLClientModelLike,
} from "./telemetry.ts";

const NS = "distilled.graphql";

const matchersOf = (e: GraphQLErrorDefinition) =>
  e.matchers.map((m) => ({
    ...(m.code !== undefined ? { codeName: m.code } : {}),
    ...(m.message !== undefined
      ? { message: m.message }
      : m.messageIncludes !== undefined
        ? { message: { includes: m.messageIncludes } }
        : {}),
    // A whole message says more than a part of one, which says more than a code.
    rank: (m.code ? 1 : 0) + (m.message ? 4 : 0) + (m.messageIncludes ? 2 : 0),
  }));

const categoriesOf = (e: GraphQLErrorDefinition): string[] => [
  ...(e.category ? [`${upperFirst(e.category)}Error`] : []),
  ...(e.retryable ? ["RetryableError"] : []),
];

/** The errors every field can return. */
export const graphqlErrors = (model: GraphQLModel): BloodServiceError[] => [
  ...model.globalErrors.map((name) => {
    const e = model.errors[name];
    return {
      name,
      matchers: matchersOf(e),
      categories: categoriesOf(e),
      throttling: e.category === "throttling",
      transient: e.retryable === true,
    };
  }),
  // The two `distilled.read_graphql` finds by itself, by the numbers it gives them.
  ...["GraphQLTransportError", "GraphQLFailure"].map((name, i) => ({
    name,
    id: 900 + i,
    matchers: [],
    categories: [],
    transient: false,
    throttling: false,
  })),
];

const SCALARS: Record<string, string> = {
  string: "smithy.api#String",
  boolean: "smithy.api#Boolean",
  number: "smithy.api#Double",
};

/** `[Team!]!` without its wrappers. */
const named = (type: string): string => type.replace(/[[\]!]/g, "");

/** `uri` is the path the schema is served at. */
export const graphqlToSmithy = (model: GraphQLModel, uri: string): any => {
  const shapes: Record<string, any> = {};
  const operations: Array<{ target: string }> = [];

  /** The operations' names. */
  const roots = new Set(
    [model.queryType, model.mutationType].flatMap((root) =>
      Object.keys((root && model.types[root]?.fields) || {}).map((f) => f.toLowerCase()),
    ),
  );
  const telemetry = (model as GraphQLClientModelLike).telemetry;
  /** The shape of an input type, made on first use. */
  const shapeOf = (type: string): string => {
    const bare = type.replace(/!$/, "");
    if (bare.startsWith("[")) {
      const item = bare.slice(1, -1);
      const id = `${NS}#${bare.replace(/[[\]]/g, "").replaceAll("!", "")}${bare.split("[").length > 2 ? "Lists" : "List"}`;
      shapes[id] ??= { type: "list", member: { target: shapeOf(item) } };
      return id;
    }
    const def = model.types[bare];
    if (bare === "Int") return "smithy.api#Integer";
    if (def?.kind === "ENUM") {
      const id = `${NS}#${bare}`;
      shapes[id] ??= {
        type: "enum",
        members: Object.fromEntries(
          (def.enumValues ?? []).map((v) => [
            v,
            { target: "smithy.api#Unit", traits: { "smithy.api#enumValue": v } },
          ]),
        ),
      };
      return id;
    }
    if (def?.kind === "INPUT_OBJECT") {
      // An operation can have the name of its own input.
      const id = `${NS}#${bare}${roots.has(bare.toLowerCase()) ? "Input" : ""}`;
      if (!shapes[id]) {
        const shape = { type: "structure", members: {} as Record<string, unknown> };
        shapes[id] = shape;
        shape.members = membersOf(def.inputFields ?? {}, /Update/.test(bare));
      }
      return id;
    }
    return SCALARS[def?.scalar ?? ""] ?? "smithy.api#Document";
  };

  const membersOf = (
    args: Record<string, GraphQLArgument>,
    clearable: boolean,
  ): Record<string, unknown> =>
    Object.fromEntries(
      Object.entries(args).map(([name, arg]) => [
        name,
        {
          target: shapeOf(arg.type),
          traits: {
            ...(arg.description ? { "smithy.api#documentation": arg.description } : {}),
            ...(arg.type.endsWith("!") && arg.defaultValue === undefined
              ? { "smithy.api#required": {} }
              : clearable && !arg.type.endsWith("!")
                ? { [`${NS}#nullable`]: {} }
                : {}),
            ...(arg.sensitive ? { "smithy.api#sensitive": {} } : {}),
          },
        },
      ]),
    );

  /** The Blood type a root field decodes into, and whether the caller names it. */
  const resultOf = (type: string): Pick<BloodGraphQL, "result" | "generic" | "pages"> => {
    const nullable = !type.endsWith("!");
    const bare = type.replace(/!$/, "");
    const wrap = (inner: string): string => (nullable ? `Option<${inner}>` : inner);
    if (bare.startsWith("[")) {
      const item = resultOf(bare.slice(1, -1));
      return { ...item, result: wrap(`Vec<${item.result}>`), pages: false };
    }
    const def = model.types[bare];
    const fields = def?.fields;
    if (fields?.pageInfo && (fields.nodes || fields.edges)) {
      const kind = fields.nodes ? "Connection" : "Edges";
      return { result: wrap(`distilled.graphql.${kind}<T>`), generic: true, pages: !nullable };
    }
    if (fields || def?.kind === "UNION") return { result: wrap("T"), generic: true, pages: false };
    const scalar =
      bare === "Int"
        ? "i64"
        : def?.kind === "ENUM" || def?.scalar === "string"
          ? "str"
          : ({ boolean: "bool", number: "f64" }[def?.scalar ?? ""] ?? "std.json.Value");
    return { result: wrap(scalar), generic: false, pages: false };
  };

  /**
   * The fields a selection of `type` can reach that hold a secret: the ones the schema's patches
   * mark, and text with the name of one.
   */
  const reached = new Map<string, readonly string[]>();
  const secretsOf = (type: string): readonly string[] => {
    const known = reached.get(named(type));
    if (known) return known;
    const names = new Set<string>();
    const seen = new Set<string>();
    const visit = (id: string): void => {
      if (seen.has(id)) return;
      seen.add(id);
      const def = model.types[id];
      for (const [name, field] of Object.entries(def?.fields ?? {})) {
        if (isSecret(name, field, id)) names.add(name);
        else visit(named(field.type));
      }
      for (const one of def?.possibleTypes ?? []) visit(one);
    };
    visit(named(type));
    const found = [...names].sort();
    reached.set(named(type), found);
    return found;
  };
  const isSecret = (name: string, field: GraphQLField, parent: string): boolean =>
    field.sensitive === true ||
    (/^(String|ID)$/.test(named(field.type)) && isSensitiveMemberName(name, { parent }));

  const taken = new Set<string>();
  for (const [root, mutation] of [
    [model.queryType, false],
    [model.mutationType, true],
  ] as const) {
    for (const [field, def] of Object.entries((root && model.types[root]?.fields) || {})) {
      let name = upperFirst(field);
      if (taken.has(name.toLowerCase())) name += "Mutation";
      taken.add(name.toLowerCase());
      const args = Object.entries(def.args);
      const declared = args.map(([arg, a]) => `$${arg}: ${a.type}`).join(", ");
      const passed = args.map(([arg]) => `${arg}: $${arg}`).join(", ");
      const input = `${NS}#${name}Args`;
      shapes[input] = { type: "structure", members: membersOf(def.args, false) };
      const rules = telemetry?.fields?.[`${mutation ? "mutation" : "query"}.${field}`] ?? {};
      for (const [arg, rule] of Object.entries(rules)) {
        const member: any = shapes[input].members[arg];
        if (member) member.traits[ATTRIBUTES_TRAIT] = rule;
      }
      const own = def.errors.filter((e) => !model.globalErrors.includes(e));
      for (const e of own) {
        shapes[`${NS}#${e}`] ??= {
          type: "structure",
          members: {},
          traits: {
            "smithy.api#error": "client",
            [`${NS}#errorMatchers`]: matchersOf(model.errors[e]),
            [ERROR_CATEGORIES_TRAIT]: categoriesOf(model.errors[e]),
          },
        };
      }
      const graphql: BloodGraphQL = {
        head: `${mutation ? "mutation" : "query"} ${name}${declared ? `(${declared})` : ""}`,
        root: `${field}${passed ? `(${passed})` : ""}`,
        name,
        field,
        mutation,
        ...resultOf(def.type),
        secrets: isSecret(field, def, root!)
          ? [...new Set([field, ...secretsOf(def.type)])]
          : secretsOf(def.type),
      };
      shapes[`${NS}#${name}`] = {
        type: "operation",
        input: { target: input },
        output: { target: "smithy.api#Unit" },
        errors: own.map((e) => ({ target: `${NS}#${e}` })),
        traits: {
          "smithy.api#http": { method: "POST", uri, code: 200 },
          "smithy.api#documentation": [
            def.description ?? "",
            graphql.generic ? `Selects \`T\` from \`${named(def.type)}\`.` : "",
          ]
            .filter(Boolean)
            .join(" "),
          [`${NS}#graphql`]: graphql,
          ...(telemetry
            ? {
                [OPERATION_TRAIT]: {
                  name: `${telemetry.prefix}.${field}`,
                  method: `${telemetry.prefix}/${field}`,
                  attributes: {
                    "graphql.operation.type": mutation ? "mutation" : "query",
                    "graphql.operation.name": field,
                  },
                },
              }
            : {}),
        },
      };
      operations.push({ target: `${NS}#${name}` });
    }
  }
  shapes[`${NS}#Service`] = { type: "service", version: "1", operations, traits: {} };
  return { smithy: "2.0", metadata: telemetry ? { [SERVICE_TRAIT]: telemetry } : {}, shapes };
};
