# @distilled.cloud/convex

Effect-native SDK for [Convex](https://www.convex.dev), generated from Convex’s
[platform, CLI and dashboard specifications](https://github.com/convex/convex-backend/tree/main/npm-packages).

## Installation

```bash
npm install @distilled.cloud/convex effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Convex from "@distilled.cloud/convex";
import * as Management from "@distilled.cloud/convex/management";

const program = Effect.gen(function* () {
  const { id, deploymentUrl } = yield* Management.createProject({
    teamId: 12345,
    projectName: "my-app",
    deploymentType: "prod",
  });
  return { id, deploymentUrl };
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Convex.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Services

| Service | API | Lives at | Auth |
| --- | --- | --- | --- |
| `@distilled.cloud/convex/management` | Management | `https://api.convex.dev/v1` | `Authorization: Bearer <team token>` |
| `@distilled.cloud/convex/deployment` | Deployment | `<deployment url>/api/v1` | `Authorization: Convex <token>` |
| `@distilled.cloud/convex/functions` | Public HTTP | `<deployment url>/api` | Explicit per call, anonymous by default |

`deployment` and `functions` run against one deployment, so give them its URL
with `fromDeployment`:

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Redacted from "effect/Redacted";
import * as Convex from "@distilled.cloud/convex";
import * as Deployment from "@distilled.cloud/convex/deployment";
import * as Functions from "@distilled.cloud/convex/functions";

const program = Effect.gen(function* () {
  yield* Deployment.updateEnvironmentVariables({
    changes: [{ name: "API_URL", value: "https://example.com" }],
  });
  return yield* Functions.query({
    path: "messages:list",
    args: {},
    format: "json",
  });
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Convex.fromDeployment({
    url: "https://happy-otter-123.convex.cloud",
    token: Redacted.make(process.env.CONVEX_ACCESS_TOKEN!),
  }),
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

A function that throws still answers 200, so check `status` on the result.

## Authenticated function calls

The functions client never forwards the token from `fromDeployment`. Pass
the complete `authorization` header as a `Redacted` string on the call. Use
`Bearer <user JWT>` for a signed-in user. Use `Convex <admin key>` only in a
trusted process, such as a deployment tool.

`runFunction` requires admin authorization and accepts a component mount
path. `runFunctionByPath` calls a root function through its URL path.

```ts
import * as Redacted from "effect/Redacted";
import * as Functions from "@distilled.cloud/convex/functions";

const read = (key: Redacted.Redacted<string>) =>
  Functions.runFunction({
    authorization: Redacted.make(`Convex ${Redacted.value(key)}`),
    componentPath: "counter",
    path: "test:read",
    args: { n: 41 },
    format: "convex_encoded_json",
  });
```

For the CLI's inline queries, `runTestFunction` in
`@distilled.cloud/convex/unstable/functions` takes a bundled query module,
`args`, `format` and a redacted `adminKey` in the body. It needs
`deployment:functions:runTestQuery`. To query a component, pass its
`componentId`. The CLI resolves that ID through a WebSocket subscription to
`_system/frontend/components:list`. To read the same list over HTTP, call
`query` with admin authorization, `path: "_system/frontend/components:list"`
and `args: [{}]`. Match the component's mount path to its ID in the result.
Check `status` even on HTTP 200.

## CLI and dashboard APIs

Convex publishes separate specifications for the [CLI](https://github.com/convex/convex-backend/tree/main/npm-packages/convex)
and [dashboard](https://github.com/convex/convex-backend/tree/main/npm-packages/dashboard).
These routes can change independently of the public platform API. The SDK
also covers calls in Convex CLI 1.52.0 that the specifications omit, including
preview authorization, snapshot transfers and local deployment management.

| Import under `@distilled.cloud/convex` | Use | Credentials |
| --- | --- | --- |
| `unstable/cli` | Select, provision and authorize deployments, manage CLI accounts | Bearer token for management. Public version, sign-in and self-hosted event calls omit it. |
| `unstable/dashboard` | Manage teams, projects, integrations and usage | Bearer token |
| `unstable/admin` | Deployment indexes, logs, imports, exports and diagnostics | Deployment URL and key. Diagnostics only need the URL. |

For an existing preview, authorize the branch by name. Use the returned
deployment URL and key to read its indexes. Supply an HTTP client as in the
quick start.

```ts
import { Effect, Redacted } from "effect";
import * as Convex from "@distilled.cloud/convex";
import * as Cli from "@distilled.cloud/convex/unstable/cli";
import * as Admin from "@distilled.cloud/convex/unstable/admin";

const previewIndexes = (token: Redacted.Redacted<string>) =>
  Effect.gen(function* () {
    const { url, adminKey } = yield* Cli.authorizePreview({
      previewName: "pr-42",
      projectSelection: {
        kind: "teamAndProjectSlugs",
        teamSlug: "my-team",
        projectSlug: "my-project",
      },
    }).pipe(Effect.provide(Convex.fromToken(token)));

    return yield* Admin.getIndexes({}).pipe(
      Effect.provide(Convex.fromDeployment({ url, token: adminKey })),
    );
  });
```

`Cli.claimPreviewDeployment` can create a preview. Check the outcome before
repeating a create request after a lost reply. Use `Convex.Retry.none` to
disable automatic retries. Your application chooses the project and handles
sign-in and credential storage.

### Device login and Vercel deployments

The SDK exposes individual requests. The application handles browser
interaction, polling, credential storage and cancellation.

1. `Cli.getOpenIdConfiguration({})` reads [Convex's issuer metadata](https://auth.convex.dev/.well-known/openid-configuration).
2. `Cli.startDeviceAuthorization({ clientId, scope: "openid" })` starts a
   device login. Show the verification URL and user code to the person
   signing in. Keep the device code private.
3. `Cli.exchangeDeviceCode({ clientId, deviceCode, grantType: "urn:ietf:params:oauth:grant-type:device_code" })`
   checks once. An `AuthorizationPending` error means the user has yet to
   approve the login. Follow the [device grant polling rules](https://www.rfc-editor.org/rfc/rfc8628.html#section-3.5)
   for timing, expiry and other errors. Disable automatic retries with
   `Convex.Retry.none` when controlling the polling loop.
4. To create a personal access token for a named device, provide
   `Convex.fromToken(result.accessToken)` to
   `Management.createPersonalAccessToken({ name })` after approval.

For Vercel deployments, obtain a resource token from Vercel first.
`Cli.exchangeVercelToken` takes the full redacted `Bearer <resource token>`
header as `authorization` and returns a redacted Convex deploy key in
`token`. It ignores any ambient Convex credentials.

### Reading CLI system queries over HTTP

The CLI uses subscriptions for live updates. For a single read, use the
admin-authorized `Functions.query` example above with one argument object
inside the `args` array. These are the system queries used by CLI 1.52.0.
Start a page with `paginationOpts = { cursor: null, numItems: 50 }` and
pass `continueCursor` as the next cursor until `isDone`.

| Function path | Argument object |
| --- | --- |
| `_system/cli/convexUrl:cloudUrl` | `{}` |
| `_system/cli/modules:paginatedApiSpec` | `{ paginationOpts }` |
| `_system/cli/tables` | `{ paginationOpts }` |
| `_system/cli/tableData` | `{ table, order: "desc", paginationOpts }` |
| `_system/cli/tableSize:default` | `{ tableName }` |
| `_system/cli/queryTable` | `{ tableName }` |
| `_system/cli/queryEnvironmentVariables` | `{}` |
| `_system/cli/queryEnvironmentVariables:get` | `{ name }` |
| `_system/cli/queryImport:list` | `{}` |
| `_system/cli/queryImport` | `{ importId }` |
| `_system/cli/exports:getLatest` | `{}` |
| `_system/frontend/components:list` | `{}` |
| `_system/frontend/getSchemas` | `{}` |

Treat query results as sensitive, especially environment variables. The
generic function response cannot tell which fields contain secrets.

### Live queries over WebSocket

Use `@distilled.cloud/convex/unstable/sync` to follow a query as its result
changes. One `connect()` layer opens one session. This example watches a
public query named `todos:list` and stops after two results.

```ts
import { Effect, Stream } from "effect";
import * as Socket from "effect/socket/Socket";
import * as Convex from "@distilled.cloud/convex";
import * as Sync from "@distilled.cloud/convex/unstable/sync";

const watch = Effect.gen(function* () {
  yield* Sync.modifyQuerySet({
    modifications: [{ type: "Add", queryId: 0, udfPath: "todos:list", args: [{}] }],
  });

  yield* Sync.transitions().pipe(
    Stream.flatMap((change) => Stream.fromIterable(change.modifications)),
    Stream.filter((result) => result.queryId === 0),
    Stream.take(2),
    Stream.runForEach((result) => Effect.log(result.type)),
  );
}).pipe(
  Effect.provide(Sync.connect()),
  Effect.provide(Convex.fromDeployment({ url: "https://happy-otter-123.convex.cloud" })),
  Effect.provide(Socket.layerWebSocketConstructorGlobal),
);
```

Use one reader for the session. Each transition groups query updates,
failures and removals by query ID. Send `{ type: "Remove", queryId: 0 }`
in `modifications` to stop one subscription while keeping the others.
Arguments and results use Convex's JSON encoding. Use `mutation` and
`action` for calls with one reply. Check `success` before using `result`.
A mutation's reply can arrive before its changes reach the stream.

The session starts anonymously, even when the deployment layer holds a token.
Before adding a system query, call
`yield* Sync.authenticate({ tokenType: "Admin", value: adminKey })` with a
redacted deployment key. Use `"User"` with a redacted JWT or `"None"` to
sign out. Authentication takes effect on the server asynchronously.

The scope closes the socket. A dropped connection fails the session.
To resume a read, open a new session, authenticate and subscribe again.
The SDK never replays a mutation or action after a disconnect. A missing
reply leaves its outcome unknown.

## Code push

`@distilled.cloud/convex/unstable/functions` has the routes `npx convex deploy`
pushes code with. Convex does not document them, so they can change. They take
bundled modules: this SDK does not bundle. The key travels in the body as
`adminKey` (a deploy key or an admin key), so the credentials need only the
deployment's URL. A deploy key needs the action `deployment:deploy`.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as Redacted from "effect/Redacted";
import * as Convex from "@distilled.cloud/convex";
import * as Push from "@distilled.cloud/convex/unstable/functions";

const push = (
  adminKey: Redacted.Redacted<string>,
  modules: Omit<Push.StartPushRequest, "adminKey" | "forCodegen">,
) =>
  Effect.gen(function* () {
    const started = yield* Push.startPush({ ...modules, adminKey });
    const wait = Push.waitForSchema({ adminKey, schemaChange: started.schemaChange });
    let schema = yield* wait;
    while (schema.type === "inProgress") schema = yield* wait;
    if (schema.type !== "complete") return yield* Effect.fail(schema);
    return yield* Push.finishPush({
      adminKey,
      startPush: started,
      dryRun: modules.dryRun ?? false,
    });
  });

// No token: the key is in the body.
const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Convex.fromDeployment({ url: "https://happy-otter-123.convex.cloud" }),
);

const run = (adminKey: Redacted.Redacted<string>, modules: Parameters<typeof push>[1]) =>
  push(adminKey, modules).pipe(Effect.provide(Live), Effect.runPromise);
```

Pass `started` and `started.schemaChange` on as they are: the deployment reads
keys that the types do not list. The CLI compresses the body of `start_push`,
of the two evaluate calls and of `finish_push`. This client sends plain JSON.

`started.environmentVariables` holds one opaque `Redacted` string for each
environment variable of the deployment: its value on an older backend, its
commit time stamp on a newer one. The strings of an auth provider in
`started.appAuth` and the entries of `authDiff` in the `finishPush` answer are
`Redacted` too, because a provider can hold a value that `auth.config.ts` read
from the environment. The other members are plain. The CLI scrubs environment
variable values from the whole answer before it prints it, and this client
does not: do not log `started.analysis` and `started.app`.

The module also has the CLI's checks before a push. They take the `startPush`
request and commit nothing. `evaluatePush` uploads the packages and analyzes
the modules as `startPush` does, and answers with the schema change without
saving it. `evaluateSchema` evaluates only the schema modules, uploads
nothing, and answers with the tables and indexes the push would have to
validate and backfill. `getConfigHashes` lists the hashes of the deployed
modules, so a push can name the unchanged ones in `unchangedModuleHashes`.

The typed errors are the ones that were observed, not a full list: the backend
has more codes, such as `ConcurrentPush`, `MissingEnvironmentVariables` and
`InitFailed`. When another push or a variable change comes between `startPush`
and `finishPush`, `waitForSchema` answers `raceDetected` or `finishPush` fails
with `SchemaAlreadyOverwritten` or `RaceDetected`. Nothing was committed, so
start the push again. For the key, Convex cloud
answered `MalformedAccessToken` to a wrong key on `wait_for_schema` and
`get_config_hashes`, and `OperationNotPermitted` to a key without
`deployment:deploy` on `start_push`, `evaluate_push`, `get_config_hashes` and
`report_push_completed`. The local backend answered `BadAdminKey` to a wrong
key on all seven routes.

## Auth

`CredentialsFromEnv` reads `CONVEX_ACCESS_TOKEN`, a team access token, and
optionally `CONVEX_API_BASE_URL`. `fromToken` takes one directly. On the
Deployment API, `token` can also be a deploy key or a self-hosted admin key.
