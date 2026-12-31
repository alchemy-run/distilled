import { stripTypeScriptTypes } from "node:module";
import { describe, expect, test } from "vitest";
import {
  convertGraphQLClient,
  generateGraphQLClient,
  graphqlTypeString,
  validateGraphQLModel,
} from "../../src/codegen/graphql-client.ts";
import { applyOperation } from "../../src/json-patch.ts";

const named = (name: string, kind = "OBJECT") => ({ kind, name });
const required = (ofType: object) => ({ kind: "NON_NULL", ofType });
const field = (name: string, type: object, args: object[] = []) => ({
  name,
  type,
  args,
});

const fixture = {
  queryType: { name: "Query" },
  mutationType: { name: "Mutation" },
  types: [
    { kind: "SCALAR", name: "String" },
    { kind: "SCALAR", name: "Int" },
    {
      kind: "OBJECT",
      name: "Query",
      fields: [
        field("project", required(named("Project")), [
          { name: "id", type: required(named("String", "SCALAR")) },
        ]),
        field("me", required(named("User"))),
        field("projects", required(named("ProjectConnection")), [
          {
            name: "first",
            type: named("Int", "SCALAR"),
          },
        ]),
      ],
    },
    {
      kind: "OBJECT",
      name: "Mutation",
      fields: [
        field("projectCreate", named("Project"), [
          { name: "name", type: required(named("String", "SCALAR")) },
        ]),
      ],
    },
    {
      kind: "OBJECT",
      name: "Project",
      fields: [
        field("id", required(named("String", "SCALAR"))),
        field("name", required(named("String", "SCALAR"))),
      ],
    },
    {
      kind: "OBJECT",
      name: "User",
      fields: [
        field("email", required(named("String", "SCALAR"))),
        field("name", named("String", "SCALAR")),
        field("projects", required(named("ProjectConnection")), [
          { name: "first", type: named("Int", "SCALAR") },
        ]),
      ],
    },
    {
      kind: "OBJECT",
      name: "ProjectConnection",
      fields: [
        field("edges", required({ kind: "LIST", ofType: named("ProjectEdge") })),
        field("pageInfo", required(named("PageInfo"))),
      ],
    },
    {
      kind: "OBJECT",
      name: "ProjectEdge",
      fields: [
        field("cursor", required(named("String", "SCALAR"))),
        field("node", required(named("Project"))),
      ],
    },
    {
      kind: "OBJECT",
      name: "PageInfo",
      fields: [
        field("endCursor", named("String", "SCALAR")),
        field("hasNextPage", required(named("Boolean", "SCALAR"))),
      ],
    },
    { kind: "SCALAR", name: "Boolean" },
    { kind: "UNION", name: "SearchResult", possibleTypes: [named("Project"), named("User")] },
  ],
};

const options = {
  transportImport: "./transport.ts",
  requirementsImport: "./transport.ts",
  requirementsType: "Requirements",
  sdkName: "Railway",
};

describe("GraphQL Query SDK generator", () => {
  test("emits TypeMeta, interfaces, and named roots on the SDK object", () => {
    const model = convertGraphQLClient(fixture);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain("export interface Project");
    expect(output).toContain("export interface User");
    expect(output).toContain(
      'export const Project: TypeMeta = { name: "Project", get fields() { return ProjectFields; } };',
    );
    expect(output).toContain("export const Railway = {");
    expect(output).toContain(
      'root("query", "me", User, undefined, undefined, globalErrors, { type: "User!" })',
    );
    expect(output).toContain('root("query", "project", Project');
    expect(output).toContain('rootConnection("query", "projects", Project');
    expect(output).toContain("Query<ReadonlyArray<Project>, RailwayGlobalError>");
    expect(output).toContain(
      'connectionField("projects", Project, { first: "Int" }, "ProjectConnection!")',
    );
    expect(output).toContain('root("mutation", "projectCreate", Project');
    // Nullable GraphQL types include null; non-null ones do not.
    expect(output).toContain("readonly name: string | null;");
    expect(output).toContain("readonly email: string;");
    expect(output).toContain("Query<Project | null, RailwayGlobalError>");
    expect(output).toContain("args?: { readonly first?: number | null | undefined }");
    expect(output).toContain('from "@distilled.cloud/core/graphql"');
    expect(() => stripTypeScriptTypes(output)).not.toThrow();
  });

  test("leaves out fields that return a root operation type", () => {
    // GitHub's Relay-compat `Query.relay: Query!`: root types are not
    // emitted, so the field has nothing to select.
    const withRelay = {
      ...fixture,
      types: fixture.types.map((type) =>
        type.name === "Query"
          ? { ...type, fields: [...type.fields!, field("relay", required(named("Query")))] }
          : type.name === "Project"
            ? { ...type, fields: [...type.fields!, field("query", required(named("Query")))] }
            : type,
      ),
    };
    const output = generateGraphQLClient(convertGraphQLClient(withRelay), options);
    expect(output).not.toContain('"relay"');
    expect(output).not.toContain("readonly query: Query");
    expect(output).not.toMatch(/\bquery: \w+Field\("query"/);
    expect(output).toContain('root("query", "me", User');
  });

  test("declares every field table without top-level statements", () => {
    const output = generateGraphQLClient(convertGraphQLClient(fixture), options);
    const statements = output.split("\n").filter((line) => /^[\w$.]+\(/.test(line));
    expect(statements).toEqual([]);
    expect(output).toContain('const ProjectFields: TypeMeta["fields"] = {');
    expect(output).toContain(
      'export const SearchResult: TypeMeta = { name: "SearchResult", fields: { __typename: scalarField("__typename") } };',
    );
  });

  test("names field tables apart from types and imports", () => {
    const output = generateGraphQLClient(
      convertGraphQLClient({
        ...fixture,
        types: [
          ...fixture.types,
          {
            kind: "OBJECT",
            name: "ProjectFields",
            fields: [field("id", required(named("String", "SCALAR")))],
          },
          {
            kind: "OBJECT",
            name: "error",
            fields: [field("message", required(named("String", "SCALAR")))],
          },
        ],
      }),
      options,
    );
    const declared = [...output.matchAll(/^(?:export )?(?:const|class) (\w+)/gm)].map(
      ([, name]) => name,
    );
    expect(declared.filter((name, index) => declared.indexOf(name) !== index)).toEqual([]);
    expect(declared).not.toContain("errorFields");
    expect(output).toContain("get fields() { return ProjectFields_; }");
    expect(output).toContain("get fields() { return ProjectFieldsFields; }");
    expect(output).toContain("get fields() { return errorFields_; }");
    expect(() => stripTypeScriptTypes(output)).not.toThrow();
  });

  test("keeps schema types named FieldMeta or Record apart from imports and generics", () => {
    const output = generateGraphQLClient(
      convertGraphQLClient({
        ...fixture,
        types: [
          ...fixture.types,
          ...["FieldMeta", "Record"].map((name) => ({
            kind: "OBJECT",
            name,
            fields: [field("id", required(named("String", "SCALAR")))],
          })),
        ],
      }),
      options,
    );
    const imported = output
      .match(/^import \{([^}]*)\} from "@distilled.cloud\/core\/graphql";/m)![1]!
      .split(",")
      .map((name) => name.replace("type ", "").trim());
    const declared = [...output.matchAll(/^(?:export )?(?:const|class|interface) (\w+)/gm)].map(
      ([, name]) => name!,
    );
    expect(declared).toContain("FieldMeta");
    expect(declared).toContain("Record");
    expect(declared.filter((name) => imported.includes(name))).toEqual([]);
    expect(declared.filter((name) => new RegExp(`(?<![\\w.])${name}<`).test(output))).toEqual([]);
  });

  test("emits error classes and scopes them to roots", () => {
    const model = convertGraphQLClient(fixture);
    for (const operation of [
      {
        op: "add" as const,
        path: "/errors/RailwayNotFound",
        value: {
          description: "Missing.",
          category: "notFound",
          matchers: [{ code: "NOT_FOUND" }],
        },
      },
      {
        op: "add" as const,
        path: "/errors/RailwayRateLimited",
        value: {
          category: "throttling",
          retryable: true,
          matchers: [{ code: "RATE_LIMITED" }],
        },
      },
      {
        op: "add" as const,
        path: "/globalErrors/-",
        value: "RailwayRateLimited",
      },
      {
        op: "add" as const,
        path: "/types/Query/fields/project/errors/-",
        value: "RailwayNotFound",
      },
    ])
      applyOperation(model, operation);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain(
      'export class RailwayNotFound extends S.TaggedError<RailwayNotFound>()("RailwayNotFound", errorFields).pipe(Category.withNotFoundError) {}',
    );
    expect(output).toContain(
      "Category.withThrottlingError, Category.withRetryable({ throttling: true })",
    );
    expect(output).toContain(
      'errorSpec(RailwayRateLimited, "RailwayRateLimited", [{"code":"RATE_LIMITED"}], { retryable: true, global: true })',
    );
    expect(output).toContain("export type RailwayGlobalError = RailwayRateLimited;");
    expect(output).toContain("Query<Project, RailwayNotFound | RailwayGlobalError>");
    expect(output).toContain("[RailwayNotFoundSpec, ...globalErrors]");
    expect(output).toContain("Query<User, RailwayGlobalError>");
    expect(() => stripTypeScriptTypes(output)).not.toThrow();
  });

  test("rejects an error tag that collides with an import", () => {
    const model = convertGraphQLClient(fixture);
    applyOperation(model, { op: "add", path: "/errors/Category", value: { matchers: [] } });
    expect(() => generateGraphQLClient(model, options)).toThrow(
      "GraphQL error Category collides with Category",
    );
  });

  test("rejects a field named like a Query member", () => {
    const model = convertGraphQLClient(fixture);
    applyOperation(model, {
      op: "add",
      path: "/types/Project/fields/pipe",
      value: { type: "String", args: {}, errors: [] },
    });
    expect(() => generateGraphQLClient(model, options)).toThrow(
      "Project.pipe: a Query member has this name",
    );
  });

  test("emits the runtime check of enum and custom scalar fields", () => {
    const model = convertGraphQLClient(
      {
        ...fixture,
        types: [
          ...fixture.types.filter((type) => type.name !== "Project"),
          { kind: "ENUM", name: "Status", enumValues: [{ name: "ACTIVE" }] },
          { kind: "SCALAR", name: "Duration" },
          { kind: "SCALAR", name: "JSON" },
          {
            kind: "OBJECT",
            name: "Project",
            fields: [
              field("id", required(named("String", "SCALAR"))),
              field("status", named("Status", "ENUM")),
              field("timeout", named("Duration", "SCALAR")),
              field("config", named("JSON", "SCALAR")),
            ],
          },
        ],
      },
      { scalars: { Duration: "string | number" } },
    );
    const output = generateGraphQLClient(model, options);
    expect(output).toContain('status: scalarField("status", { type: "Status", check: "string" }),');
    expect(output).toContain(
      'timeout: scalarField("timeout", { type: "Duration", check: "string|number" }),',
    );
    expect(output).toContain('config: scalarField("config", { type: "JSON" }),');
  });

  test("types a field marked sensitive as Redacted", () => {
    const model = convertGraphQLClient(fixture);
    for (const operation of [
      { op: "add" as const, path: "/types/User/fields/email/sensitive", value: true },
      {
        op: "add" as const,
        path: "/types/Mutation/fields/tokenCreate",
        value: { type: "String!", args: {}, errors: [], sensitive: true },
      },
    ])
      applyOperation(model, operation);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain('import type * as Redacted from "effect/Redacted";');
    expect(output).toContain("readonly email: Redacted.Redacted<string>;");
    expect(output).toContain('email: scalarField("email", { sensitive: true, type: "String!" }),');
    expect(output).toContain("readonly name: string | null;");
    expect(output).toContain(
      'tokenCreate: (): Query<Redacted.Redacted<string>, RailwayGlobalError> =>\n    rootLeaf("mutation", "tokenCreate", false, undefined, undefined, globalErrors, { sensitive: true, type: "String!" }),',
    );
    expect(() => stripTypeScriptTypes(output)).not.toThrow();
  });

  test("nested object and scalar fields with arguments are typed calls", () => {
    const model = convertGraphQLClient(fixture);
    for (const operation of [
      {
        op: "add" as const,
        path: "/types/User/fields/project",
        value: { type: "Project", args: { id: { type: "String!" } }, errors: [] },
      },
      {
        op: "add" as const,
        path: "/types/User/fields/avatarUrl",
        value: { type: "String!", args: { size: { type: "Int" } }, errors: [] },
      },
    ])
      applyOperation(model, operation);
    validateGraphQLModel(model);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain("  type FieldWithArgs,");
    expect(output).toContain(
      "readonly project: FieldWithArgs<Project | null, { readonly id: string }>;",
    );
    expect(output).toContain(
      "readonly avatarUrl: FieldWithArgs<string, { readonly size?: number | null | undefined }, false>;",
    );
    expect(output).toContain(
      'project: objectField("project", Project, { id: "String!" }, "Project"),',
    );
    expect(output).toContain(
      'avatarUrl: scalarField("avatarUrl", { argTypes: { size: "Int" }, type: "String!" }),',
    );
    // List and connection fields keep their untyped call.
    expect(output).toContain("readonly projects: ReadonlyArray<Project>;");
    expect(() => stripTypeScriptTypes(output)).not.toThrow();
  });

  test("a sensitive JSON scalar is typed Redacted of its scalar type", () => {
    const model = convertGraphQLClient(fixture);
    for (const operation of [
      { op: "add" as const, path: "/types/JSON", value: { kind: "SCALAR", scalar: "unknown" } },
      {
        op: "add" as const,
        path: "/types/User/fields/environment",
        value: { type: "JSON", args: {}, errors: [], sensitive: true },
      },
    ])
      applyOperation(model, operation);
    validateGraphQLModel(model);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain("readonly environment: Redacted.Redacted<unknown> | null;");
    expect(output).toContain(
      'environment: scalarField("environment", { sensitive: true, type: "JSON" }),',
    );
  });

  test("wraps object-typed scalar outputs in OpaqueScalar while keeping sensitive and primitive scalars clean", () => {
    const model = convertGraphQLClient(fixture);
    applyOperation(model, {
      op: "add",
      path: "/types/ConfigMap",
      value: { kind: "SCALAR", scalar: "Readonly<Record<string, string>>" },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/ModeLiteral",
      value: { kind: "SCALAR", scalar: '"fast" | "safe"' },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/AnyPayload",
      value: { kind: "SCALAR", scalar: "any" },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/Project/fields/config",
      value: { type: "ConfigMap", args: {}, errors: [] },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/Project/fields/secrets",
      value: { type: "ConfigMap!", args: {}, errors: [], sensitive: true },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/Project/fields/mode",
      value: { type: "ModeLiteral!", args: {}, errors: [] },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/Project/fields/rawAny",
      value: { type: "AnyPayload!", args: {}, errors: [] },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/Query/fields/project/args/patch",
      value: { type: "ConfigMap" },
    });
    validateGraphQLModel(model);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain("type OpaqueScalar,");
    expect(output).toContain(
      "readonly config: OpaqueScalar<Readonly<Record<string, string>>> | null;",
    );
    expect(output).toContain(
      "readonly secrets: Redacted.Redacted<Readonly<Record<string, string>>>;",
    );
    expect(output).not.toContain("OpaqueScalar<Redacted.Redacted<");
    expect(output).toContain('readonly mode: "fast" | "safe";');
    expect(output).toContain("readonly rawAny: any;");
    expect(output).toContain(
      "readonly patch?: Readonly<Record<string, string>> | null | undefined",
    );
  });

  test("types a scalar from a JSON Schema given to convert or added by a patch", () => {
    const withScalars = {
      ...fixture,
      types: [
        ...fixture.types,
        { kind: "SCALAR", name: "Config", description: "Service config." },
        { kind: "SCALAR", name: "Labels" },
        {
          kind: "OBJECT",
          name: "Service",
          fields: [field("config", named("Config", "SCALAR")), field("labels", named("Labels"))],
        },
      ],
    };
    const model = convertGraphQLClient(withScalars, {
      scalarSchemas: {
        Config: { type: "object", properties: { replicas: { type: "integer" } } },
      },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/Labels/schema",
      value: { type: "object", additionalProperties: { type: "string" } },
    });
    applyOperation(model, {
      op: "add",
      path: "/types/Query/fields/project/args/config",
      value: { type: "Config!" },
    });
    const output = generateGraphQLClient(model, options);
    expect(output).toContain(
      "/** Service config. */\nexport type Config = {\n  readonly replicas?: number | undefined;\n};",
    );
    expect(output).toContain("export type Labels = {\n  readonly [key: string]: string;\n};");
    expect(output).toContain("readonly config: OpaqueScalar<Config> | null;");
    expect(output).toContain("readonly labels: OpaqueScalar<Labels> | null;");
    expect(output).toContain("readonly config: Config }");
    expect(() => stripTypeScriptTypes(output)).not.toThrow();

    expect(() =>
      convertGraphQLClient(fixture, { scalarSchemas: { Project: { type: "object" } } }),
    ).toThrow("scalarSchemas: Project is not a GraphQL scalar");
    applyOperation(model, { op: "add", path: "/types/Project/schema", value: { type: "object" } });
    expect(() => validateGraphQLModel(model)).toThrow("Project: only scalars can have a schema");
  });

  test("imports only the runtime helpers the module uses", () => {
    const output = generateGraphQLClient(convertGraphQLClient(fixture), options);
    expect(output).not.toContain("rootLeaf,");
    expect(output).not.toContain("type FieldWithArgs,");
    expect(output).not.toContain("type OpaqueScalar,");
    expect(output).toContain("rootConnection,");
  });

  test("leaves the Redacted import out when no field is sensitive", () => {
    const output = generateGraphQLClient(convertGraphQLClient(fixture), options);
    expect(output).not.toContain("Redacted");
  });

  test("the shared name rule marks string output fields", () => {
    const model = convertGraphQLClient({
      ...fixture,
      types: [
        ...fixture.types,
        {
          kind: "OBJECT",
          name: "ApiSecret",
          fields: [
            field("clientSecret", named("String", "SCALAR")),
            field("token", required(named("Int", "SCALAR"))),
            field("password", named("User", "OBJECT")),
            field("nextToken", named("String", "SCALAR")),
            field("value", required(named("String", "SCALAR"))),
          ],
        },
      ],
    });
    validateGraphQLModel(model);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain("readonly clientSecret: Redacted.Redacted<string> | null;");
    expect(output).toContain(
      'clientSecret: scalarField("clientSecret", { sensitive: true, type: "String" }),',
    );
    expect(output).toContain("readonly value: Redacted.Redacted<string>;");
    expect(output).toContain("readonly token: number;");
    expect(output).toContain("readonly password: User | null;");
    expect(output).toContain("readonly nextToken: string | null;");
  });

  test("rejects a sensitive mark on a field that is not a scalar", () => {
    const model = convertGraphQLClient(fixture);
    applyOperation(model, { op: "add", path: "/types/Query/fields/me/sensitive", value: true });
    expect(() => validateGraphQLModel(model)).toThrow(
      "Query.me: only scalar fields can be sensitive",
    );
  });

  test("types a sensitive argument or input field as Redacted", () => {
    const model = convertGraphQLClient({
      ...fixture,
      types: [
        ...fixture.types,
        {
          kind: "INPUT_OBJECT",
          name: "LoginInput",
          inputFields: [
            { name: "password", type: required(named("String", "SCALAR")) },
            { name: "email", type: required(named("String", "SCALAR")) },
          ],
        },
      ],
    });
    // The shared name rule marks `password`; a patch can mark any scalar input.
    expect(model.types.LoginInput?.inputFields?.password?.sensitive).toBe(true);
    expect(model.types.LoginInput?.inputFields?.email?.sensitive).toBeUndefined();
    applyOperation(model, {
      op: "add",
      path: "/types/Query/fields/project/args/id/sensitive",
      value: true,
    });
    validateGraphQLModel(model);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain('import type * as Redacted from "effect/Redacted";');
    expect(output).toContain("readonly password: Redacted.Redacted<string>;");
    expect(output).toContain("readonly email: string;");
    expect(output).toContain("args: { readonly id: Redacted.Redacted<string> }");
    expect(() => stripTypeScriptTypes(output)).not.toThrow();
  });

  test("rejects a sensitive mark on an input that is not a scalar", () => {
    const input = convertGraphQLClient(fixture);
    applyOperation(input, {
      op: "add",
      path: "/types/ProjectInput",
      value: {
        kind: "INPUT_OBJECT",
        inputFields: { owner: { type: "User!", sensitive: true } },
      },
    });
    expect(() => validateGraphQLModel(input)).toThrow(
      "ProjectInput.owner: only scalar inputs can be sensitive",
    );
  });

  test("unknown coordinates fail validateGraphQLModel", () => {
    const model = convertGraphQLClient(fixture);
    applyOperation(model, {
      op: "add",
      path: "/types/Project/fields/id/errors/-",
      value: "MissingError",
    });
    expect(() => validateGraphQLModel(model)).toThrow(
      "Project.id: unknown GraphQL error MissingError",
    );
    expect(() => graphqlTypeString({ kind: "NON_NULL" })).toThrow("Incomplete GraphQL NON_NULL");
  });

  test("emits union roots by __typename and optional idempotency keys", () => {
    const withUnionAndDirective = {
      ...fixture,
      types: fixture.types.map((type) =>
        type.name === "Query"
          ? {
              ...type,
              fields: [...type.fields!, field("search", named("SearchResult", "UNION"))],
            }
          : type,
      ),
    };
    const model = convertGraphQLClient(withUnionAndDirective);
    applyOperation(model, {
      op: "add",
      path: "/types/Mutation/fields/projectCreate/args/idempotencyKey",
      value: {
        type: "String!",
        directive: { name: "idempotent", arg: "key" },
        idempotencyToken: true,
      },
    });
    validateGraphQLModel(model);
    const output = generateGraphQLClient(model, options);
    expect(output).toContain(
      'export interface SearchResult {\n  readonly __typename: "Project" | "User";\n}',
    );
    expect(output).toContain('root("query", "search", SearchResult');
    expect(output).not.toContain('rootLeaf("query", "search"');
    expect(output).toContain("readonly idempotencyKey?: string | undefined");
    expect(output).toContain(
      'argOptions: { directiveArgs: { idempotencyKey: { directive: "idempotent", arg: "key", type: "String!" } }, idempotencyTokens: [["idempotencyKey"]] }',
    );
    expect(() => stripTypeScriptTypes(output)).not.toThrow();
  });
});
