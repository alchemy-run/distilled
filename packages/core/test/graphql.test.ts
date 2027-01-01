import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as S from "effect/Schema";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { describe, expect, test } from "vitest";
import {
  GqlTransport,
  GraphQLFailure,
  GraphQLTransportError,
  UnknownGraphQLError,
  connectionField,
  errorFields,
  errorSpec,
  listField,
  objectField,
  root,
  rootConnection,
  rootLeaf,
  rootList,
  scalarField,
  type CompiledOperation,
  type FieldWithArgs,
  type GraphQLResponse,
  type OpaqueScalar,
  type TypeMeta,
} from "../src/graphql.ts";
import { Query } from "../src/query.ts";
import * as ResponseValidation from "../src/response-validation.ts";
import type { Policy } from "../src/retry.ts";

type UserRow = {
  email: string;
  name: string;
  projects: ReadonlyArray<{ name: string; stars: number }>;
};

const User: TypeMeta = { name: "User", fields: {} };
const Project: TypeMeta = { name: "Project", fields: {} };
Object.assign(User.fields, {
  email: scalarField("email"),
  name: scalarField("name"),
  projects: listField("projects", Project, { first: "Int" }),
});
Object.assign(Project.fields, {
  name: scalarField("name"),
  stars: scalarField("stars"),
});

const Mock = Layer.succeed(GqlTransport, {
  execute: (request) =>
    Effect.sync(() => {
      expect(request.document).toContain("email");
      expect(request.document).toContain("stars");
      expect(request.document).toContain("name");
      return {
        data: {
          me: {
            email: "ada@railway.app",
            projects: [
              { name: "engine", stars: 12 },
              { name: "bombe", stars: 3 },
            ],
          },
        },
      };
    }),
});

describe("Query.fn", () => {
  test("builds one document from a returned plan and maps/filters after fetch", async () => {
    const program = Query.fn(() => {
      const me = root<UserRow>("query", "me", User);
      return {
        email: me.email,
        projects: me.projects({ first: 5 }).pipe(
          Query.filter((project: Query<{ stars: number; name: string }>) =>
            project.stars.pipe(Query.map((stars: number) => stars > 5)),
          ),
          Query.map((project: Query<{ stars: number; name: string }>) => ({
            name: project.name,
            stars: project.stars,
          })),
        ),
      };
    })();
    const result = await Effect.runPromise(program.pipe(Effect.provide(Mock)));
    expect(result).toEqual({
      email: "ada@railway.app",
      projects: [{ name: "engine", stars: 12 }],
    });
  });

  test("Relay connections map as a list of nodes, one POST", async () => {
    const Workspace: TypeMeta = { name: "Workspace", fields: {} };
    Object.assign(Workspace.fields, { name: scalarField("name") });
    const layer = Layer.succeed(GqlTransport, {
      execute: (request) =>
        Effect.sync(() => {
          expect(request.document).toContain("edges");
          expect(request.document).toContain("node");
          expect(request.document).toContain("name");
          expect(request.document).not.toContain("pageInfo");
          return {
            data: {
              projects: {
                edges: [{ node: { name: "engine" } }, { node: { name: "bombe" } }],
              },
            },
          };
        }),
    });
    const program = Query.fn(() => {
      const page = rootConnection<{ name: string }>(
        "query",
        "projects",
        Workspace,
        { first: 20 },
        { first: "Int" },
      );
      return page.pipe(Query.map((project) => project.name));
    })();
    const names = await Effect.runPromise(program.pipe(Effect.provide(layer)));
    expect(names).toEqual(["engine", "bombe"]);
  });

  test("nested connection fields unwrap edges.node", async () => {
    const Service: TypeMeta = { name: "Service", fields: {} };
    Object.assign(Service.fields, { name: scalarField("name") });
    const Project: TypeMeta = { name: "Project", fields: {} };
    Object.assign(Project.fields, {
      name: scalarField("name"),
      services: connectionField("services", Service, { first: "Int" }),
    });
    const layer = Layer.succeed(GqlTransport, {
      execute: (request) =>
        Effect.sync(() => {
          expect(request.document).toMatch(/services[\s\S]*edges[\s\S]*node/);
          return {
            data: {
              project: {
                name: "engine",
                services: {
                  edges: [{ node: { name: "web" } }, { node: { name: "db" } }],
                },
              },
            },
          };
        }),
    });
    const program = Query.fn(() => {
      const project = root<{
        name: string;
        services: ReadonlyArray<{ name: string }>;
      }>("query", "project", Project, { id: "p1" }, { id: "String!" });
      return {
        name: project.name,
        services: project
          .services({ first: 20 })
          .pipe(Query.map((service: Query<{ name: string }>) => service.name)),
      };
    })();
    const result = await Effect.runPromise(program.pipe(Effect.provide(layer)));
    expect(result).toEqual({ name: "engine", services: ["web", "db"] });
  });
  test("object and scalar fields with arguments bind them as variables", async () => {
    type Account = {
      name: string;
      avatarUrl: FieldWithArgs<string, { readonly size?: number | null | undefined }, false>;
    };
    type AccountQuery = {
      byId: FieldWithArgs<Account, { readonly accountId: string }>;
      agreed: FieldWithArgs<boolean | null, { readonly providerName: string }>;
    };
    const Account: TypeMeta = { name: "Account", fields: {} };
    Object.assign(Account.fields, {
      name: scalarField("name"),
      avatarUrl: scalarField("avatarUrl", { argTypes: { size: "Int" } }),
    });
    const AccountQuery: TypeMeta = { name: "AccountQuery", fields: {} };
    Object.assign(AccountQuery.fields, {
      byId: objectField("byId", Account, { accountId: "String!" }),
      agreed: scalarField("agreed", { argTypes: { providerName: "String!" } }),
    });
    let sent: { document: string; variables: Record<string, unknown> } | undefined;
    const layer = Layer.succeed(GqlTransport, {
      execute: (request) =>
        Effect.sync(() => {
          sent = { document: request.document, variables: request.variables };
          return {
            data: {
              account: {
                byId: { name: "acme", avatarUrl: "https://a/64", avatarUrl_0: "https://a" },
                agreed: true,
              },
            },
          };
        }),
    });
    const program = Query.fn(() => {
      const account = root<AccountQuery>("query", "account", AccountQuery);
      const byId = account.byId({ accountId: "a1" });
      return {
        name: byId.name,
        small: byId.avatarUrl({ size: 64 }),
        avatar: byId.avatarUrl,
        agreed: account.agreed({ providerName: "tigris" }),
      };
    })();
    const result = await Effect.runPromise(program.pipe(Effect.provide(layer)));
    expect(result).toEqual({
      name: "acme",
      small: "https://a/64",
      avatar: "https://a",
      agreed: true,
    });
    expect(sent!.document).toMatch(/byId\(accountId: \$v\d+\)/);
    expect(sent!.document).toMatch(/avatarUrl\(size: \$v\d+\)/);
    expect(sent!.document).toMatch(/agreed\(providerName: \$v\d+\)/);
    expect(Object.values(sent!.variables).sort()).toEqual([64, "a1", "tigris"].sort());
  });

  test("Query.map on an object selects its fields and keeps null", async () => {
    const Deployment: TypeMeta = { name: "Deployment", fields: {} };
    Object.assign(Deployment.fields, {
      id: scalarField("id"),
      status: scalarField("status"),
    });
    const Service: TypeMeta = { name: "Service", fields: {} };
    Object.assign(Service.fields, {
      name: scalarField("name"),
      latestDeployment: objectField("latestDeployment", Deployment),
    });
    const documents: string[] = [];
    const respond = (latestDeployment: unknown) =>
      Layer.succeed(GqlTransport, {
        execute: (request) =>
          Effect.sync(() => {
            documents.push(request.document);
            return {
              data: { service: { name: "web", latestDeployment } },
            };
          }),
      });
    const program = Query.fn(() => {
      const service = root<{
        name: string;
        latestDeployment: { id: string; status: string } | null;
      }>("query", "service", Service);
      return {
        name: service.name,
        deployment: service.latestDeployment.pipe(
          Query.map((deployment) => ({
            id: deployment.id,
            status: deployment.status,
          })),
        ),
      };
    })();
    expect(
      await Effect.runPromise(
        program.pipe(Effect.provide(respond({ id: "d1", status: "SUCCESS" }))),
      ),
    ).toEqual({ name: "web", deployment: { id: "d1", status: "SUCCESS" } });
    expect(documents[0]).toMatch(/latestDeployment \{\s+id\s+status/);
    expect(await Effect.runPromise(program.pipe(Effect.provide(respond(null))))).toEqual({
      name: "web",
      deployment: null,
    });
  });
});

describe("sensitive fields", () => {
  type Secret = Redacted.Redacted<string>;
  type CredentialsRow = { accessKeyId: string; secretAccessKey: Secret };
  const Credentials: TypeMeta = { name: "Credentials", fields: {} };
  Object.assign(Credentials.fields, {
    accessKeyId: scalarField("accessKeyId"),
    secretAccessKey: scalarField("secretAccessKey", { sensitive: true }),
  });
  class NotFound extends S.TaggedError<NotFound>()("NotFound", errorFields) {}
  class Forbidden extends S.TaggedError<Forbidden>()("Forbidden", errorFields) {}
  const errors = [
    errorSpec(NotFound, "NotFound", [{ code: "NOT_FOUND" }]),
    errorSpec(Forbidden, "Forbidden", [{ code: "FORBIDDEN" }]),
  ];
  const credentials = () => rootList<CredentialsRow>("query", "credentials", Credentials);
  const respond = (response: GraphQLResponse) =>
    Layer.succeed(GqlTransport, { execute: () => Effect.succeed(response) });
  const rows = [{ accessKeyId: "AKID", secretAccessKey: "secret-value" }];

  test("a marked field decodes as Redacted and other fields stay plain", async () => {
    const program = Query.fn(() => ({
      rows: credentials().pipe(
        Query.map((row) => ({
          accessKeyId: row.accessKeyId,
          secretAccessKey: row.secretAccessKey,
        })),
      ),
    }))();
    const result = await Effect.runPromise(
      program.pipe(Effect.provide(respond({ data: { credentials: rows } }))),
    );
    const [row] = result.rows;
    expect(row!.accessKeyId).toBe("AKID");
    expect(Redacted.isRedacted(row!.secretAccessKey)).toBe(true);
    expect(Redacted.value(row!.secretAccessKey)).toBe("secret-value");
    expect(JSON.stringify(result)).not.toContain("secret-value");
  });

  test("rows returned whole keep a marked field as Redacted", async () => {
    const program = Query.fn(() => ({
      filtered: credentials().pipe(
        Query.filter((row) =>
          row.secretAccessKey.pipe(Query.map((secret) => Redacted.isRedacted(secret))),
        ),
      ),
      whole: credentials().pipe(Query.map((row) => ({ id: row.accessKeyId, row }))),
    }))();
    const result = await Effect.runPromise(
      program.pipe(Effect.provide(respond({ data: { credentials: rows } }))),
    );
    expect(result.filtered).toHaveLength(1);
    expect(Redacted.isRedacted(result.filtered[0]!.secretAccessKey)).toBe(true);
    expect(Redacted.isRedacted(result.whole[0]!.row.secretAccessKey)).toBe(true);
    expect(JSON.stringify(result)).not.toContain("secret-value");
  });

  test("a marked field under a nested object, an alias and a connection decodes as Redacted", async () => {
    type BucketRow = { name: string; credentials: CredentialsRow };
    const Bucket: TypeMeta = { name: "Bucket", fields: {} };
    Object.assign(Bucket.fields, {
      name: scalarField("name"),
      credentials: objectField("credentials", Credentials),
    });
    const node = (name: string, secret: string) => ({
      name,
      credentials: { accessKeyId: `${name}-key`, secretAccessKey: secret },
    });
    const requests: Array<Record<string, unknown>> = [];
    const layer = Layer.succeed(GqlTransport, {
      execute: (request) =>
        Effect.sync(() => {
          requests.push(request.variables);
          if (!request.document.includes("buckets")) {
            return {
              data: { bucket: node("one", "secret-one"), bucket_0: node("two", "secret-two") },
            };
          }
          const first = requests.length === 2;
          return {
            data: {
              buckets: {
                edges: [{ node: first ? node("a", "secret-a") : node("b", "secret-b") }],
                pageInfo: { hasNextPage: first, endCursor: first ? "c1" : null },
              },
            },
          };
        }),
    });
    const bucket = (token: string) =>
      root<BucketRow>(
        "query",
        "bucket",
        Bucket,
        { token: Redacted.make(token) },
        { token: "String!" },
      );
    const secrets = await Effect.runPromise(
      Query.fn(() => ({
        one: bucket("t-one").pipe(
          Query.map((row) => ({ name: row.name, secret: row.credentials.secretAccessKey })),
        ),
        two: bucket("t-two").credentials.secretAccessKey,
      }))().pipe(Effect.provide(layer)),
    );
    expect(requests[0]).toEqual({ v0: "t-one", v1: "t-two" });
    expect(secrets.one.name).toBe("one");
    expect(Redacted.value(secrets.one.secret)).toBe("secret-one");
    expect(Redacted.value(secrets.two)).toBe("secret-two");
    const items = await Effect.runPromise(
      Stream.runCollect(
        Query.items(
          rootConnection<BucketRow>(
            "query",
            "buckets",
            Bucket,
            { first: 1 },
            { first: "Int", after: "String" },
          ).pipe(Query.map((row) => row.credentials.secretAccessKey)),
        ),
      ).pipe(Effect.provide(layer)),
    );
    expect(requests).toHaveLength(3);
    expect(Array.from(items, (secret) => Redacted.value(secret))).toEqual(["secret-a", "secret-b"]);
  });

  test("a marked JSON scalar decodes whole as Redacted", async () => {
    type AddOnRow = { name: string; environment: Redacted.Redacted<unknown> | null };
    const AddOn: TypeMeta = { name: "AddOn", fields: {} };
    Object.assign(AddOn.fields, {
      name: scalarField("name"),
      environment: scalarField("environment", { sensitive: true }),
    });
    const environment = { AWS_SECRET_ACCESS_KEY: "secret-value" };
    const program = Query.fn(() => {
      const addOn = root<AddOnRow>("query", "addOn", AddOn);
      return { name: addOn.name, environment: addOn.environment };
    })();
    const result = await Effect.runPromise(
      program.pipe(Effect.provide(respond({ data: { addOn: { name: "bucket", environment } } }))),
    );
    expect(Redacted.isRedacted(result.environment)).toBe(true);
    expect(Redacted.value(result.environment!)).toEqual(environment);
    expect(JSON.stringify(result)).not.toContain("secret-value");
  });

  test("a marked leaf root decodes each string as Redacted and keeps null", async () => {
    const token = (list: boolean) =>
      Query.fn(() =>
        rootLeaf<Secret | ReadonlyArray<Secret> | null>(
          "mutation",
          "tokenCreate",
          list,
          undefined,
          undefined,
          [],
          { sensitive: true },
        ),
      )();
    const one = await Effect.runPromise(
      token(false).pipe(Effect.provide(respond({ data: { tokenCreate: "token-value" } }))),
    );
    expect(Redacted.value(one as Redacted.Redacted<string>)).toBe("token-value");
    const many = await Effect.runPromise(
      token(true).pipe(Effect.provide(respond({ data: { tokenCreate: ["a-code", "b-code"] } }))),
    );
    expect((many as ReadonlyArray<Secret>).map((code) => Redacted.isRedacted(code))).toEqual([
      true,
      true,
    ]);
    const none = await Effect.runPromise(
      token(false).pipe(Effect.provide(respond({ data: { tokenCreate: null } }))),
    );
    expect(none).toBeNull();
  });

  test("a failure keeps the response data with marked fields as Redacted", async () => {
    const response: GraphQLResponse = {
      data: { credentials: rows },
      errors: [
        { message: "missing", path: ["credentials", 1], extensions: { code: "NOT_FOUND" } },
        { message: "denied", path: ["credentials", 2], extensions: { code: "FORBIDDEN" } },
      ],
    };
    const failure = await Effect.runPromise(
      Query.fn(() =>
        rootList<CredentialsRow>("query", "credentials", Credentials, {}, {}, errors).pipe(
          Query.map((row) => row.secretAccessKey),
        ),
      )().pipe(Effect.flip, Effect.provide(respond(response))),
    );
    expect(failure).toBeInstanceOf(GraphQLFailure);
    const data = (failure as GraphQLFailure).data as { credentials: Array<CredentialsRow> };
    expect(data.credentials[0]!.accessKeyId).toBe("AKID");
    expect(Redacted.isRedacted(data.credentials[0]!.secretAccessKey)).toBe(true);
    expect(JSON.stringify(data)).not.toContain("secret-value");
  });
});

describe("Redacted arguments", () => {
  test("a Redacted value in a request argument is sent as its plain value", async () => {
    let variables: Record<string, unknown> = {};
    const layer = Layer.succeed(GqlTransport, {
      execute: (request) =>
        Effect.sync(() => {
          variables = request.variables;
          return { data: { a: true, b: true } };
        }),
    });
    const upsert = (secret: Redacted.Redacted<string>) =>
      rootLeaf<boolean>(
        "mutation",
        "variableCollectionUpsert",
        false,
        { input: { variables: { S3_SECRET: secret } } },
        { input: "VariableCollectionUpsertInput!" },
      );
    await Effect.runPromise(
      Query.fn(() => ({
        a: upsert(Redacted.make("first-secret")),
        b: upsert(Redacted.make("second-secret")),
      }))().pipe(Effect.provide(layer)),
    );
    expect(Object.values(variables)).toEqual([
      { variables: { S3_SECRET: "first-secret" } },
      { variables: { S3_SECRET: "second-secret" } },
    ]);
  });
});

describe("malformed responses fail with typed errors", () => {
  class NotFound extends S.TaggedError<NotFound>()("NotFound", errorFields) {}
  const errors = [errorSpec(NotFound, "NotFound", [{ code: "NOT_FOUND" }])];
  // A mutation, so a transport failure is not retried.
  const ping = (response: unknown) =>
    Effect.runPromise(
      Query.fn(() => rootLeaf<boolean>("mutation", "ping", false, {}, {}, errors))().pipe(
        Effect.flip,
        Effect.provide(
          Layer.succeed(GqlTransport, {
            execute: () => Effect.succeed(response as GraphQLResponse),
          }),
        ),
      ),
    );

  test.each([{}, { data: null }, { data: null, errors: [] }])(
    "%j without errors is a GraphQLTransportError",
    async (response) => {
      expect(await ping(response)).toBeInstanceOf(GraphQLTransportError);
    },
  );

  test.each([
    [null, "malformed GraphQL error entry (null)"],
    [42, "malformed GraphQL error entry (number)"],
    ["boom", "boom"],
  ])("an errors entry %j is an UnknownGraphQLError", async (entry, message) => {
    const error = await ping({ data: null, errors: [entry] });
    expect(error).toBeInstanceOf(UnknownGraphQLError);
    expect((error as UnknownGraphQLError).message).toBe(message);
  });

  test("a path with a non-string, non-number element is left out; its root still classifies", async () => {
    const error = await ping({
      data: null,
      errors: [{ message: "gone", path: ["ping", null], extensions: { code: "NOT_FOUND" } }],
    });
    expect(error).toBeInstanceOf(NotFound);
    expect((error as { path?: unknown }).path).toBeUndefined();
  });

  test.each([[[{ line: "1", column: 2 }]], [[null]], ["1:2"]])(
    "malformed locations %j are left out",
    async (locations) => {
      const error = await ping({ data: null, errors: [{ message: "bad", locations }] });
      expect(error).toBeInstanceOf(UnknownGraphQLError);
      expect((error as UnknownGraphQLError).locations).toBeUndefined();
    },
  );

  test("well-formed path and locations are kept", async () => {
    const error = await ping({
      data: null,
      errors: [{ message: "bad", path: ["ping", 0], locations: [{ line: 1, column: 2 }] }],
    });
    expect(error).toBeInstanceOf(UnknownGraphQLError);
    expect((error as UnknownGraphQLError).path).toEqual(["ping", 0]);
    expect((error as UnknownGraphQLError).locations).toEqual([{ line: 1, column: 2 }]);
  });
});

describe("queries retry under the SDK's retry policy", () => {
  class RateLimited extends S.TaggedError<RateLimited>()("RateLimited", errorFields) {}
  const errors = [
    errorSpec(RateLimited, "RateLimited", [{ code: "RATE_LIMITED" }], {
      retryable: true,
      global: true,
    }),
  ];
  class TestRetry extends Context.Service<TestRetry, Policy>()("TestRetry") {}
  const limited = (retryAfter?: string): GraphQLResponse => ({
    data: null,
    errors: [{ message: "slow down", extensions: { code: "RATE_LIMITED" } }],
    status: 429,
    ...(retryAfter === undefined ? {} : { headers: { "retry-after": retryAfter } }),
  });
  const run = (
    responses: ReadonlyArray<GraphQLResponse>,
    options: { kind?: "query" | "mutation"; policy?: Policy } = {},
  ) => {
    const times: number[] = [];
    const transport = Layer.succeed(GqlTransport, {
      execute: () =>
        Effect.clockWith((clock) => {
          times.push(clock.currentTimeMillisUnsafe());
          return Effect.succeed(responses[Math.min(times.length - 1, responses.length - 1)]!);
        }),
      retry: TestRetry,
    });
    const layer =
      options.policy === undefined
        ? transport
        : Layer.merge(transport, Layer.succeed(TestRetry, options.policy));
    const program = Query.fn(() =>
      rootLeaf<boolean>(options.kind ?? "query", "ping", false, {}, {}, errors),
    )();
    return Effect.runPromise(
      Effect.gen(function* () {
        const fiber = yield* Effect.forkChild(Effect.result(program));
        yield* TestClock.adjust(Duration.hours(1));
        return { result: yield* Fiber.join(fiber), times };
      }).pipe(Effect.provide(Layer.mergeAll(layer, TestClock.layer()))),
    );
  };

  test("the default policy makes 3 attempts", async () => {
    const { result, times } = await run([limited()]);
    expect(result._tag).toBe("Failure");
    expect(times).toHaveLength(3);
  });

  test("a retry waits at least the server's Retry-After", async () => {
    const { result, times } = await run([limited("5"), { data: { ping: true } }]);
    expect(result).toMatchObject({ _tag: "Success", success: true });
    expect(times[1]! - times[0]!).toBeGreaterThanOrEqual(5_000);
  });

  test("a policy under the transport's retry tag replaces the default", async () => {
    const { times } = await run([limited()], { policy: { while: () => false } });
    expect(times).toHaveLength(1);
  });

  test("mutations are never retried", async () => {
    const { times } = await run([limited()], { kind: "mutation" });
    expect(times).toHaveLength(1);
  });
});

test("the GraphQL client does not load the REST or HTTP protocol modules", () => {
  const source = readFileSync(join(import.meta.dirname, "..", "src", "graphql.ts"), "utf8");
  expect(source).not.toMatch(/from "\.\/protocol-(rest|http)\.ts"/);
});

test("OpaqueScalar fields select as scalars and pass plain values to Query.map and Query.flatMap", async () => {
  interface SettingsPayload {
    readonly entries?: Readonly<Record<string, { readonly label: string }>>;
  }
  interface ResourceRow {
    readonly settings: OpaqueScalar<SettingsPayload>;
    readonly snapshots: ReadonlyArray<OpaqueScalar<SettingsPayload>>;
    readonly credentials: Redacted.Redacted<Readonly<Record<string, string>>>;
  }
  const Resource: TypeMeta = {
    name: "Resource",
    fields: {
      settings: scalarField("settings"),
      snapshots: scalarField("snapshots"),
      credentials: scalarField("credentials", { sensitive: true }),
    },
  };
  let document = "";
  const layer = Layer.succeed(GqlTransport, {
    execute: (request) =>
      Effect.sync(() => {
        document = request.document;
        return {
          data: {
            resource: {
              settings: { entries: { alpha: { label: "alpha" }, beta: { label: "beta" } } },
              snapshots: [
                { entries: { one: { label: "one" } } },
                { entries: { two: { label: "two" }, three: { label: "three" } } },
              ],
              credentials: { API_KEY: "secret-token" },
            },
            rootSnapshots: [{ entries: { root: { label: "root" } } }],
          },
        };
      }),
  });
  const result = await Effect.runPromise(
    Query.fn(() => {
      const resource = root<ResourceRow>("query", "resource", Resource);
      const rootSnapshots = rootLeaf<ReadonlyArray<OpaqueScalar<SettingsPayload>>>(
        "query",
        "rootSnapshots",
        true,
      );
      return {
        settings: resource.settings,
        entryNames: resource.settings.pipe(Query.map((s) => Object.keys(s.entries ?? {}))),
        firstEntry: resource.settings.pipe(
          Query.flatMap((s) => Effect.succeed(s.entries?.alpha?.label ?? "")),
        ),
        snapshotCounts: resource.snapshots.pipe(
          Query.map((snaps) => snaps.map((s) => Object.keys(s.entries ?? {}).length)),
        ),
        rootSnapshotKeys: rootSnapshots.pipe(
          Query.map((snaps) => snaps.flatMap((s) => Object.keys(s.entries ?? {}))),
        ),
        credentials: resource.credentials,
      };
    })().pipe(Effect.provide(layer)),
  );
  expect(document).toContain("settings");
  expect(document).toContain("snapshots");
  expect(document).toContain("credentials");
  expect(document).not.toContain("entries");
  expect(result.settings).toEqual({
    entries: { alpha: { label: "alpha" }, beta: { label: "beta" } },
  });
  expect(result.entryNames).toEqual(["alpha", "beta"]);
  expect(result.firstEntry).toBe("alpha");
  expect(result.snapshotCounts).toEqual([1, 2]);
  expect(result.rootSnapshotKeys).toEqual(["root"]);
  expect(Redacted.isRedacted(result.credentials)).toBe(true);
  expect(Redacted.value(result.credentials)).toEqual({ API_KEY: "secret-token" });
});

test("primitive and nested scalar lists pass plain arrays to Query.map", async () => {
  interface BundleRow {
    readonly tags: ReadonlyArray<string>;
    readonly optionalTags: ReadonlyArray<string> | null;
    readonly matrix: ReadonlyArray<ReadonlyArray<string>>;
  }
  const Bundle: TypeMeta = {
    name: "Bundle",
    fields: {
      tags: scalarField("tags"),
      optionalTags: scalarField("optionalTags"),
      matrix: scalarField("matrix"),
    },
  };
  const layer = Layer.succeed(GqlTransport, {
    execute: () =>
      Effect.succeed({
        data: {
          writableScopes: ["repo", "read:org"],
          nullableScopes: null,
          nestedScopes: [["a", "b"], ["c"]],
          bundle: {
            tags: ["prod", "edge"],
            optionalTags: null,
            matrix: [["x"], ["y", "z"]],
          },
        },
      }),
  });
  const result = await Effect.runPromise(
    Query.fn(() => {
      const writableScopes = rootLeaf<ReadonlyArray<string>>("query", "writableScopes", true);
      const nullableScopes = rootLeaf<ReadonlyArray<string> | null>(
        "query",
        "nullableScopes",
        true,
      );
      const nestedScopes = rootLeaf<ReadonlyArray<ReadonlyArray<string>>>(
        "query",
        "nestedScopes",
        true,
      );
      const bundle = root<BundleRow>("query", "bundle", Bundle);
      return {
        upperScopes: writableScopes.pipe(Query.map((scopes) => scopes.map((s) => s.toUpperCase()))),
        nullableCount: nullableScopes.pipe(Query.map((scopes) => scopes?.length ?? -1)),
        flatNested: nestedScopes.pipe(Query.map((rows) => rows.flat())),
        joinedTags: bundle.tags.pipe(Query.map((tags) => tags.join(","))),
        optionalCount: bundle.optionalTags.pipe(Query.map((tags) => tags?.length ?? -1)),
        matrixSize: bundle.matrix.pipe(Query.map((rows) => rows.flat().length)),
      };
    })().pipe(Effect.provide(layer)),
  );
  expect(result).toEqual({
    upperScopes: ["REPO", "READ:ORG"],
    nullableCount: -1,
    flatNested: ["a", "b", "c"],
    joinedTags: "prod,edge",
    optionalCount: -1,
    matrixSize: 3,
  });
});

test("chaining Query.map, Query.filter, Query.pages, and Query.items after object and OpaqueScalar projections", async () => {
  type EnvConfig = { readonly entries: Readonly<Record<string, { readonly enabled: boolean }>> };
  type EnvRow = {
    readonly id: string;
    readonly name: string;
    readonly config: OpaqueScalar<EnvConfig>;
  };
  const Env: TypeMeta = {
    name: "Env",
    fields: { id: scalarField("id"), name: scalarField("name"), config: scalarField("config") },
  };
  const e1 = {
    id: "e1",
    name: "production",
    config: { entries: { api: { enabled: true }, web: { enabled: true } } },
  };
  const e2 = { id: "e2", name: "staging", config: { entries: { worker: { enabled: false } } } };
  const e3 = { id: "e3", name: "preview", config: { entries: { preview: { enabled: true } } } };
  const documents: Array<string> = [];
  const layer = Layer.succeed(GqlTransport, {
    execute: (request) =>
      Effect.sync(() => {
        documents.push(request.document);
        if (request.document.includes("environments")) {
          const after = Object.values(request.variables).find(
            (v): v is string => typeof v === "string",
          );
          return {
            data: {
              environments:
                after === "c1"
                  ? {
                      edges: [{ node: e2 }, { node: e3 }],
                      pageInfo: { hasNextPage: false, endCursor: null },
                    }
                  : { edges: [{ node: e1 }], pageInfo: { hasNextPage: true, endCursor: "c1" } },
            },
          };
        }
        return { data: { env: e1, missingEnv: null, envList: [e1, e2] } };
      }),
  });

  const singleAndList = await Effect.runPromise(
    Query.fn(() => {
      const env = root<EnvRow | null>("query", "env", Env);
      const missingEnv = root<EnvRow | null>("query", "missingEnv", Env);
      const envList = rootList<EnvRow>("query", "envList", Env);
      return {
        singleSummary: env.pipe(
          Query.map((item) => ({ id: item.id, config: item.config })),
          Query.map((x) => (x ? `${x.id}:${Object.keys(x.config.entries).length}` : "")),
        ),
        missingSummary: missingEnv.pipe(
          Query.map((item) => ({ id: item.id, config: item.config })),
          Query.map((x) => (x ? x.id : "none")),
        ),
        singleConfigKeys: env.pipe(
          Query.map((x) => x.config),
          Query.map((cfg) => Object.keys(cfg?.entries ?? {})),
        ),
        missingConfigKeys: missingEnv.pipe(
          Query.map((x) => x.config),
          Query.map((cfg) => Object.keys(cfg?.entries ?? {})),
        ),
        listMappedIds: envList.pipe(
          Query.map((item) => ({ id: item.id, config: item.config })),
          Query.filter((i) => i.pipe(Query.map((x) => Object.keys(x.config.entries).length > 1))),
          Query.map((items) => items.map((x) => x.id)),
        ),
        configCounts: envList.pipe(
          Query.map((item) => item.config),
          Query.filter((c) =>
            c.pipe(Query.map((x) => Object.values(x.entries).some((s) => s.enabled))),
          ),
          Query.map((cfgs) => cfgs.map((c) => Object.keys(c.entries).length)),
        ),
      };
    })().pipe(Effect.provide(layer)),
  );
  expect(documents[0]).not.toContain("entries");
  expect(documents[0]).not.toContain("name");
  expect(singleAndList).toEqual({
    singleSummary: "e1:2",
    missingSummary: "none",
    singleConfigKeys: ["api", "web"],
    missingConfigKeys: [],
    listMappedIds: ["e1"],
    configCounts: [2],
  });

  const conn = rootConnection<EnvRow>(
    "query",
    "environments",
    Env,
    { first: 2 },
    { first: "Int", after: "String" },
  );
  const doubleMapped = conn.pipe(
    Query.map((e) => ({ id: e.id, name: e.name, config: e.config })),
    Query.map((items) => items.filter((i) => i.id !== "e2")),
  );
  const filteredDoubleMapped = doubleMapped.pipe(
    Query.filter((item) => item.pipe(Query.map((i) => i.name === "production"))),
  );
  const [doubleItems, doublePages, filteredItems, configs] = await Effect.runPromise(
    Effect.all([
      Stream.runCollect(Query.items(doubleMapped)),
      Stream.runCollect(Query.pages(doubleMapped)),
      Stream.runCollect(Query.items(filteredDoubleMapped)),
      Stream.runCollect(Query.items(conn.pipe(Query.map((e) => e.config)))),
    ]).pipe(Effect.provide(layer)),
  );
  expect(Array.from(doubleItems)).toEqual([e1, e3]);
  expect(Array.from(doublePages)).toEqual([[e1], [e3]]);
  expect(Array.from(filteredItems)).toEqual([e1]);
  expect(Array.from(configs)).toEqual([e1.config, e2.config, e3.config]);
});

test("Query.filter works on scalar-list fields, mapped scalar arrays, and Query.of lists while rejecting object queries", async () => {
  type ServiceRow = {
    readonly id: string;
    readonly tags: ReadonlyArray<string>;
    readonly configs: ReadonlyArray<
      OpaqueScalar<{ readonly enabled: boolean; readonly region: string }>
    >;
  };
  const Service: TypeMeta = {
    name: "Service",
    fields: { id: scalarField("id"), tags: scalarField("tags"), configs: scalarField("configs") },
  };
  let document = "";
  let calls = 0;
  const layer = Layer.succeed(GqlTransport, {
    execute: (request) =>
      Effect.sync(() => {
        calls++;
        document = request.document;
        return {
          data: {
            count: 2,
            service: {
              id: "svc-1",
              tags: ["prod", "edge", "preview"],
              configs: [
                { enabled: true, region: "us-west" },
                { enabled: false, region: "eu-west" },
                { enabled: true, region: "ap-south" },
              ],
            },
          },
        };
      }),
  });

  const result = await Effect.runPromise(
    Query.fn(() => {
      const row = root<ServiceRow>("query", "service", Service);
      const count = rootLeaf<number>("query", "count", false);
      return {
        filteredTags: row.tags.pipe(
          Query.filter((t) => t.pipe(Query.map((v) => v.startsWith("p")))),
        ),
        filteredConfigs: row.configs.pipe(Query.filter((c) => c.pipe(Query.map((v) => v.enabled)))),
        filteredSingleMappedTags: row.pipe(
          Query.map((r) => r.tags),
          Query.filter((t) => t.pipe(Query.map((v) => v.length > 4))),
        ),
        mappedArrayFiltered: count.pipe(
          Query.map((n) => [{ n }, { n: 0 }]),
          Query.filter((item) => item.pipe(Query.map((v) => v.n > 0))),
        ),
      };
    })().pipe(Effect.provide(layer)),
  );
  expect(document).toContain("tags");
  expect(document).toContain("configs");
  expect(document).not.toContain("enabled");
  expect(result).toEqual({
    filteredTags: ["prod", "preview"],
    filteredConfigs: [
      { enabled: true, region: "us-west" },
      { enabled: true, region: "ap-south" },
    ],
    filteredSingleMappedTags: ["preview"],
    mappedArrayFiltered: [{ n: 2 }],
  });

  const row = root<ServiceRow>("query", "service", Service);
  const notAList = await Effect.runPromise(
    Effect.flip(
      Query.fn(() =>
        (Query.filter as unknown as (source: unknown, pred: unknown) => Query<unknown>)(
          row,
          (item: unknown) => item,
        ),
      )().pipe(Effect.provide(layer)),
    ),
  );
  expect(notAList).toMatchObject({ _tag: "GqlError", message: "expected a list Query" });

  const callsBeforeLiteral = calls;
  expect(
    await Effect.runPromise(
      Query.fn(() =>
        Query.of(["a", "b"]).pipe(Query.filter((s) => s.pipe(Query.map((v) => v === "a")))),
      )().pipe(Effect.provide(layer)),
    ),
  ).toEqual(["a"]);
  expect(calls).toBe(callsBeforeLiteral);
  expect(
    await Effect.runPromise(
      Effect.flip(
        Query.fn(() =>
          Query.of(["a", "b"]).pipe(Query.filter(() => rootLeaf<boolean>("query", "flag", false))),
        )().pipe(Effect.provide(layer)),
      ),
    ),
  ).toMatchObject({ _tag: "GqlError", message: "root inside list item" });
});

describe("caller callbacks and response shape", () => {
  type Item = { readonly name: string; readonly stars: number };
  type Owner = {
    readonly login: string;
    readonly items: ReadonlyArray<Item> | null;
    readonly settings: OpaqueScalar<Record<string, string>>;
  };
  const ItemType: TypeMeta = { name: "Item", fields: {} };
  const OwnerType: TypeMeta = { name: "Owner", fields: {} };
  Object.assign(ItemType.fields, {
    name: scalarField("name", { type: "String!", check: "string" }),
    stars: scalarField("stars", { type: "Int", check: "number" }),
  });
  Object.assign(OwnerType.fields, {
    login: scalarField("login", { type: "String!", check: "string" }),
    items: listField("items", ItemType, { first: "Int" }, "[Item!]"),
    settings: scalarField("settings", { type: "JSON!" }),
    toString: scalarField("toString", { type: "String" }),
  });
  const owner = () =>
    root<Owner>("query", "owner", OwnerType, undefined, undefined, [], { type: "Owner!" });
  const respond = (data: unknown) =>
    Layer.succeed(GqlTransport, { execute: () => Effect.succeed({ data }) });
  const failure = <A, E>(effect: Effect.Effect<A, E, GqlTransport>, data: unknown) =>
    Effect.runPromise(Effect.flip(effect.pipe(Effect.provide(respond(data)))));
  const good = { owner: { login: "ada", items: [{ name: "a", stars: 1 }] } };

  test("a callback that throws fails with QueryCallbackError, never synchronously", async () => {
    const boom = (): never => {
      throw new Error("boom");
    };
    const listMap = Query.fn(() => owner().items.pipe(Query.map(boom)));
    expect(() => listMap()).not.toThrow();
    expect(await failure(listMap(), good)).toMatchObject({ _tag: "QueryCallbackError" });
    const scalarMap = Query.fn(() => owner().login.pipe(Query.map(boom)));
    expect(await failure(scalarMap(), good)).toMatchObject({ _tag: "QueryCallbackError" });
    const flatMap = Query.fn(() => owner().login.pipe(Query.flatMap(boom)));
    expect(await failure(flatMap(), good)).toMatchObject({ _tag: "QueryCallbackError" });
    const filter = Query.fn(() => owner().items.pipe(Query.filter(boom)));
    expect(await failure(filter(), good)).toMatchObject({ _tag: "QueryCallbackError" });
    const builder = Query.fn(boom);
    expect(await failure(builder(), good)).toMatchObject({
      _tag: "QueryCallbackError",
      message: "a Query callback threw: boom",
    });
  });

  test("a null list stays null through Query.map and Query.filter", async () => {
    const program = Query.fn(() => ({
      mapped: owner().items.pipe(Query.map((item) => item.name)),
      filtered: owner().items.pipe(
        Query.filter((item) => item.stars.pipe(Query.map((stars) => stars > 0))),
      ),
    }));
    const result = await Effect.runPromise(
      program().pipe(Effect.provide(respond({ owner: { items: null } }))),
    );
    expect(result).toEqual({ mapped: null, filtered: null });
  });

  test("a response without the selected shape fails with GraphQLParseError", async () => {
    const program = Query.fn(() => owner().items.pipe(Query.map((item) => item.name)));
    expect(await failure(program(), { owner: { items: "garbage" } })).toMatchObject({
      _tag: "GraphQLParseError",
      path: "owner.items",
    });
    expect(await failure(program(), { owner: 7 })).toMatchObject({
      _tag: "GraphQLParseError",
      path: "owner",
    });
    expect(await failure(program(), { owner: {} })).toMatchObject({
      _tag: "GraphQLParseError",
      path: "owner.items",
    });
  });

  test("scalar types and non-null fields are checked only when responses are validated", async () => {
    const program = Query.fn(() => ({
      login: owner().login,
      items: owner().items.pipe(Query.map((item) => ({ name: item.name, stars: item.stars }))),
    }));
    const wrong = { owner: { login: 42, items: [{ name: null, stars: "many" }] } };
    expect(await Effect.runPromise(program().pipe(Effect.provide(respond(wrong))))).toEqual({
      login: 42,
      items: [{ name: null, stars: "many" }],
    });
    const validated = (data: unknown) =>
      Effect.runPromise(
        Effect.flip(
          program().pipe(Effect.provide(respond(data)), Effect.provide(ResponseValidation.strict)),
        ),
      );
    expect(await validated(wrong)).toMatchObject({
      _tag: "GraphQLParseError",
      path: "owner.login",
      message: "owner.login: expected string, got number",
    });
    expect(
      await validated({ owner: { login: "ada", items: [{ name: null, stars: 1 }] } }),
    ).toMatchObject({ _tag: "GraphQLParseError", path: "owner.items.0.name" });
  });

  test("an argument the field does not declare fails with GqlError", async () => {
    const program = Query.fn(() =>
      (owner().items as unknown as (args: object) => Query<ReadonlyArray<Item>>)({ frist: 5 }),
    );
    expect(await failure(program(), good)).toMatchObject({
      _tag: "GqlError",
      message: 'items takes no argument "frist"',
    });
  });

  test("a field named like an Object method reads the field", async () => {
    const program = Query.fn(() => (owner() as unknown as { toString: Query<string> }).toString);
    const result = await Effect.runPromise(
      program().pipe(Effect.provide(respond({ owner: { toString: "field" } }))),
    );
    expect(result).toBe("field");
  });
});

describe("idempotency keys and pagination safety", () => {
  const ItemMeta: TypeMeta = {
    name: "Item",
    fields: { id: scalarField("id") },
  };
  const OrderMeta: TypeMeta = {
    name: "Order",
    fields: {
      id: scalarField("id"),
      lines: connectionField("lines", ItemMeta, {
        first: "Int",
        after: "String",
        last: "Int",
        before: "String",
      }),
    },
  };
  const CreateOrderPayloadMeta: TypeMeta = {
    name: "CreateOrderPayload",
    fields: {
      order: objectField("order", OrderMeta),
    },
  };

  test("sends an idempotency key in a directive or an input, and fills a missing one per run", async () => {
    const seen: CompiledOperation[] = [];
    const transport = Layer.succeed(GqlTransport, {
      execute: (req) => {
        seen.push(req);
        return Effect.succeed({ data: { adjust: { order: { id: "o1" } } } });
      },
    });
    const adjust = (args?: { readonly qty?: number; readonly idempotencyKey?: string }) =>
      root<{ order: { id: string } }>(
        "mutation",
        "adjust",
        CreateOrderPayloadMeta,
        args,
        { qty: "Int" },
        [],
        {
          argOptions: {
            directiveArgs: {
              idempotencyKey: { directive: "idempotent", arg: "key", type: "String!" },
            },
            idempotencyTokens: [["idempotencyKey"]],
          },
        },
      );
    const run = <A, E>(effect: Effect.Effect<A, E, GqlTransport>) =>
      Effect.runPromise(effect.pipe(Effect.provide(transport)));

    await run(Query.fn(() => adjust({ qty: 1, idempotencyKey: "k-1" }).order.id)());
    expect(seen[0]!.document).toContain("adjust(qty: $v0) @idempotent(key: $v1)");
    expect(seen[0]!.variables).toEqual({ v0: 1, v1: "k-1" });

    const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
    const call = Query.fn(() => {
      const payload = adjust();
      return { a: payload.order.id, b: payload.order.id };
    })();
    await run(call);
    await run(call);
    const [, first, second] = seen;
    expect(first!.document).toContain("adjust @idempotent(key: $v0)");
    expect(first!.variables).toEqual({ v0: expect.stringMatching(uuid) });
    expect(second!.variables.v0).toMatch(uuid);
    expect(second!.variables.v0).not.toBe(first!.variables.v0);

    const charge = (input: { readonly amount: number; readonly idempotencyKey?: string }) =>
      root<{ order: { id: string } }>(
        "mutation",
        "adjust",
        CreateOrderPayloadMeta,
        { input },
        { input: "ChargeInput!" },
        [],
        { argOptions: { idempotencyTokens: [["input", "idempotencyKey"]] } },
      );
    const input = { amount: 5 };
    await run(Query.fn(() => charge(input).order.id)());
    expect(seen[3]!.variables).toEqual({
      v0: { amount: 5, idempotencyKey: expect.stringMatching(uuid) },
    });
    expect(input).toEqual({ amount: 5 });
    await run(Query.fn(() => charge({ amount: 5, idempotencyKey: "k-2" }).order.id)());
    expect(seen[4]!.variables).toEqual({ v0: { amount: 5, idempotencyKey: "k-2" } });
  });

  test("Query.pages rejects mutation-rooted selections and backward pagination before sending any request", async () => {
    let calls = 0;
    const transport = Layer.succeed(GqlTransport, {
      execute: () => {
        calls++;
        return Effect.succeed({ data: {} });
      },
    });
    const createOrder = () =>
      root<{ order: { id: string; lines: ReadonlyArray<{ id: string }> } }>(
        "mutation",
        "createOrder",
        CreateOrderPayloadMeta,
      );
    const mutErr = await Effect.runPromise(
      Effect.flip(
        Stream.runCollect(
          Query.items(
            createOrder()
              .order.lines({ first: 1 })
              .pipe(Query.map((line) => line.id)),
          ),
        ).pipe(Effect.provide(transport)),
      ),
    );
    expect(mutErr).toMatchObject({ _tag: "GqlError" });
    expect(calls).toBe(0);

    const items = (args?: { first?: number; after?: string; last?: number; before?: string }) =>
      rootConnection<{ id: string }>("query", "items", ItemMeta, args, {
        first: "Int",
        after: "String",
        last: "Int",
        before: "String",
      });
    const backErr = await Effect.runPromise(
      Effect.flip(
        Stream.runCollect(Query.pages(items({ last: 5 }).pipe(Query.map((item) => item.id)))).pipe(
          Effect.provide(transport),
        ),
      ),
    );
    expect(backErr).toMatchObject({ _tag: "GqlError" });
    expect(calls).toBe(0);
  });

  test("Query.pages fails on malformed pageInfo and repeated initial cursor", async () => {
    const items = (args?: { first?: number; after?: string }) =>
      rootConnection<{ id: string }>("query", "items", ItemMeta, args, {
        first: "Int",
        after: "String",
      });

    for (const badPageInfo of [null, { hasNextPage: "true", endCursor: "c1" }, {}]) {
      const transport = Layer.succeed(GqlTransport, {
        execute: () =>
          Effect.succeed({
            data: { items: { edges: [{ node: { id: "1" } }], pageInfo: badPageInfo } },
          }),
      });
      const err = await Effect.runPromise(
        Effect.flip(
          Stream.runCollect(Query.pages(items({ first: 1 }).pipe(Query.map((i) => i.id)))).pipe(
            Effect.provide(transport),
          ),
        ),
      );
      expect(err).toMatchObject({ _tag: "GraphQLPaginationError" });
    }

    // Starting cursor is seeded in `seen`, so returning it after page 2 fails instead of looping.
    let step = 0;
    const loopTransport = Layer.succeed(GqlTransport, {
      execute: () => {
        step++;
        return Effect.succeed({
          data: {
            items: {
              edges: [{ node: { id: String(step) } }],
              pageInfo: { hasNextPage: true, endCursor: step === 1 ? "c2" : "c0" },
            },
          },
        });
      },
    });
    const loopErr = await Effect.runPromise(
      Effect.flip(
        Stream.runCollect(
          Query.pages(items({ first: 1, after: "c0" }).pipe(Query.map((i) => i.id))),
        ).pipe(Effect.provide(loopTransport)),
      ),
    );
    expect(loopErr).toMatchObject({ _tag: "GraphQLPaginationError", cursor: "c0" });
  });
});
