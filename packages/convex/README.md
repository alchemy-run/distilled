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

`Deployment.updateEnvironmentVariables` uses the [same Convex handler as the CLI](https://github.com/convex/convex-backend/blob/26984c6a3edad03fda0d181642f0eb25b1107ed2/crates/local_backend/src/environment_variables.rs#L242-L263).
Set `value: null` to delete a variable. For more control, use
`Deployment.patchEnvironmentVariables` with `secret: true` on a change
or `dryRun: true` on the request.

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

These modules follow Convex’s [CLI](https://github.com/convex/convex-backend/tree/main/npm-packages/convex)
and [dashboard](https://github.com/convex/convex-backend/tree/main/npm-packages/dashboard).
They can change independently of the public platform API.

| Import under `@distilled.cloud/convex` | Use | Credentials |
| --- | --- | --- |
| `unstable/cli` | Preview authorization, deployment setup and login | Management token, omitted for public calls |
| `unstable/dashboard` | Teams, projects, integrations and usage | [Token with access to the operation](#dashboard-access) |
| `unstable/admin` | Indexes, logs, imports, exports and diagnostics | Deployment URL and key. Diagnostics only need the URL. |

Use a management token to authorize an existing preview, then its deployment
key to read indexes. Supply an HTTP client as in the quick start.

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

If `Cli.authorizePreview` fails with `PreviewNotFound`, you can create the
preview with `Cli.claimPreviewDeployment`. For `ProjectNotFound`, check the
project selection first.

### Dashboard access

Convex checks each operation separately. A team token may list projects
but get `UsageAccessDenied` from `Dashboard.getTeamUsageState` (HTTP 400).
Use `Effect.catchTag` to handle that case. Some operations, such as
`Dashboard.listAgents`, can return `WorkOSSessionRequired` even with a CLI login.

Errors retain the original message and body. Check them before logging,
since your auth code may include sensitive values in an error message.

### Dashboard pagination

Use `Management.listProjects.items({ teamId })` or
`Management.listAuditLogEvents.items({ teamId, from, to })` to stream results.
Times are in milliseconds since the Unix epoch. Use `.pages()` for whole pages.
`Dashboard.listDirectorySyncGroups` and `Dashboard.listStagedDirectoryMembers`
also support both helpers.

### Function logs

`Admin.streamFunctionLogs({ cursor })` waits up to 60 seconds for one batch.
Allow a longer timeout. Pass `newCursor` to the next call even if `entries` is
empty. A filter can exclude every entry while the cursor advances.
To filter by request, supply both `sessionId` and `clientRequestCounter`.
With only one of them, Convex returns every log.

`entry.logLines` contains text by default. Set `convexClient` to a supported
CLI or dashboard version for [structured logs](https://github.com/convex/convex-backend/blob/main/npm-packages/convex/function-logs-openapi.json).
When a line is an object, read `level`, `timestamp` and `messages`. Check
`entry.kind === "Completion"` before reading `usageStats` or `occInfo`.

### Retries

Most calls retry transient failures. These make one attempt by default.

- CLI preview claims, local registrations, self-hosted events, device
  sign-in and token polling.
- Admin uploads (start and finish) and export requests.
- WorkOS invitations and provisioning in both the CLI and dashboard.
- Dashboard team and project creation, backups and restores, subscriptions,
  plan changes, payment setup, verification emails, one-use codes, agent
  claims, OAuth app registration, secret rotation and sign-in or portal links.

`Management.createTeam` and `Deployment.requestBackup` still use standard
retries. An explicit policy such as `Convex.Retry.transient` overrides these
defaults. Apply `.pipe(Convex.Retry.none)` directly to a call to prevent retries.
After a lost reply, check what Convex changed before repeating a write.

### Device login and Vercel deployments

Your app handles the browser, polling, cancellation and credential storage.
Use the same public OAuth client ID for both device requests. The
[Convex CLI](https://unpkg.com/convex@1.52.0/src/cli/lib/login.ts) shows its
default and how to override it.

1. Read issuer metadata with `Cli.getOpenIdConfiguration({})`.
2. Call `Cli.startDeviceAuthorization({ clientId, scope: "openid" })`.
   Show the verification URL and user code. Keep the device code private.
3. `Cli.exchangeDeviceCode({ clientId, deviceCode, grantType: "urn:ietf:params:oauth:grant-type:device_code" })`
   polls once. Wait the specified interval after `AuthorizationPending`.
   For a `BadRequest` with `error: "slow_down"` in its body,
   [add five seconds](https://www.rfc-editor.org/rfc/rfc8628.html#section-3.5)
   to this and all later intervals. Back off after a connection timeout.
   Stop on other OAuth errors.
4. After approval, provide `Convex.fromToken(result.accessToken)` to
   `Management.createPersonalAccessToken({ name }).pipe(Convex.Retry.none)`
   to create a token for a named device. This replaces the deprecated
   `Dashboard.authorizeDevice`.

For Vercel, pass the full redacted `Bearer <resource token>` header as
`authorization` to `Cli.exchangeVercelToken`. It returns a redacted deployment
key in `token`. This exchange and `reportSelfHostedEvent` use the management
URL without the trailing `/v1` and omit your Convex token. Device login and
version checks use fixed hosts.

## Live queries over WebSocket

Use `@distilled.cloud/convex/unstable/sync` to follow a query as its result
changes. One `connect()` layer opens one session. This example watches a
public query named `todos:list` and stops after two results. Replace the
URL with your deployment URL.

```ts
import { Effect, Stream } from "effect";
import * as Socket from "effect/socket/Socket";
import * as Sync from "@distilled.cloud/convex/unstable/sync";

const watch = Effect.gen(function* () {
  yield* Sync.modifyQuerySet({
    modifications: [{ type: "Add", queryId: 0, udfPath: "todos:list", args: [{}] }],
  });

  yield* Sync.transitions().pipe(
    Stream.mapEffect(Effect.fromResult),
    Stream.flatMap((change) => Stream.fromIterable(change.modifications)),
    Stream.filter((result) => result.queryId === 0),
    Stream.take(2),
    Stream.runForEach((result) => Effect.log(result.type)),
  );
}).pipe(
  Effect.provide(Sync.connect({ url: "https://happy-otter-123.convex.cloud" })),
  Effect.provide(Socket.layerWebSocketConstructorGlobal),
);

await Effect.runPromise(watch);
```

Each item is an Effect `Result`. With strict validation, a malformed update
produces a failed result and the stream continues. The example stops on
the first such failure because later updates may depend on the missed one.
A query that throws produces a normal `QueryFailed` update.

Keep one `Sync.transitions()` stream running for the session. A single
transition can confirm a login and deliver query results. Stopping after
the login confirmation and starting a new stream on the same session can
lose queued updates. To stop just one subscription, send
`{ type: "Remove", queryId: 0 }` in `modifications`.

The session sends concurrent subscription and login changes in sequence.
If one change depends on another, await the first before starting the next.
Arguments and results use Convex's JSON encoding. Use `mutation` and
`action` for calls with one reply. Check `success` before using `result`.

A mutation's reply can arrive before its changes reach the stream. If a
successful reply includes `ts`, the stream has caught up once
`endVersion.ts` reaches or exceeds that timestamp. Both fields encode a
little-endian unsigned 64-bit integer in base64. Decode them to `bigint`
before comparing them. String comparison can give the wrong order.

Pass the URL directly as above, or use `Sync.connect()` with a
`Convex.fromDeployment` layer. Either way, the session starts anonymously.
Before adding a system query, call
`yield* Sync.authenticate({ tokenType: "Admin", value: adminKey })` with a
redacted deployment key. Only an admin can pass `impersonating`. For a
user, pass `{ tokenType: "User", value: jwt }` with a redacted JWT. Call
`Sync.authenticate` again with a fresh JWT before it expires. After expiry,
the next query update, mutation or action can end the session. The SDK
reports `AuthError` if it receives Convex's error message. If the socket
closes first, you may only see `Closed`.

Sign out with `yield* Sync.authenticate({ tokenType: "None" })`.

`Sync.authenticate` returns when it sends the request. Convex confirms
the change when `endVersion.identity` advances. An `AuthError` includes
Convex's message and, when available, the identity version in
`baseVersion`. If present, `authUpdateAttempted` tells you whether the
error occurred during a login attempt.

The session buffers up to 1,024 transitions even before the first read.
Start reading early if you need live updates. If the queue overflows, the
stream fails with `reason: "Overflow"`. Mutations and actions still work.

The SDK limits each incoming message and each reassembled transition to
100 MiB by default. A transition can have at most 65,536 parts. Exceeding
either limit ends the session and fails pending calls with
`reason: "InvalidMessage"`. A pending mutation may already have committed.
To change the byte limit, add `@distilled.cloud/core` to your dependencies
and provide `MaxMessageBytes` when opening the session.

```ts
import * as Sync from "@distilled.cloud/convex/unstable/sync";
import * as MaxMessageBytes from "@distilled.cloud/core/max-message-bytes";
import { Layer } from "effect";

const session = Sync.connect({ url: "https://happy-otter-123.convex.cloud" }).pipe(
  Layer.provide(MaxMessageBytes.of(150 * 1024 * 1024)),
);
```

The scope closes the socket. A disconnect or 60 seconds without a message
(including pings) fails pending calls. Check `SyncError.reason` for
`Timeout`, `Closed`, `OpenFailed`, `AuthError` or `FatalError`. For authentication and fatal
errors, `message` carries Convex's explanation. A peer close includes the
code in `closeCode` and the reason, if supplied, in `message`. Treat text
from the peer as application data when logging.

To resume a read, open a new session, authenticate and subscribe again.
A missing write reply leaves the outcome unknown. The SDK never replays
mutations or actions.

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
