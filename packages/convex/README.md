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

Convex publishes separate specifications for the [CLI](https://github.com/convex/convex-backend/tree/main/npm-packages/convex)
and [dashboard](https://github.com/convex/convex-backend/tree/main/npm-packages/dashboard).
These routes can change independently of the public platform API. The SDK
also covers calls in Convex CLI 1.52.0 that the specifications omit, including
preview authorization, snapshot transfers and local deployment management.

`Admin.streamFunctionLogs({ cursor })` reads one batch. If no logs arrive,
Convex waits up to 60 seconds and returns an empty batch with the same cursor.
Allow more than 60 seconds for each request. Always pass `newCursor` as the
next `cursor`, even when `entries` is empty. A filter can exclude every entry
in a batch while the cursor still advances.

To read logs for one request, pass `{ cursor, sessionId, clientRequestCounter }`.
Supplying only one filter or passing `null` fails with `InvalidInput` before the SDK sends a request.
Check `entry.kind === "Completion"` before reading
`entry.usageStats` or `entry.occInfo`. Progress entries have no final counts.

Convex returns text in `entry.logLines` by default. For structured logs,
pass a supported CLI or dashboard version in `convexClient` (the `Convex-Client`
header). When `typeof line !== "string"`, read `line.level`, `line.timestamp`
and `line.messages`.
Convex publishes the [log schemas](https://github.com/convex/convex-backend/blob/main/npm-packages/convex/function-logs-openapi.json)
separately from the dashboard routes.

| Import under `@distilled.cloud/convex` | Use | Credentials |
| --- | --- | --- |
| `unstable/cli` | Select, provision and authorize deployments, manage CLI accounts | Bearer token for management. Public version, sign-in and self-hosted event calls omit it. |
| `unstable/dashboard` | Manage teams, projects, integrations and usage | [Bearer token with access to the operation](#dashboard-access) |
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

`Cli.authorizePreview` distinguishes a missing preview (`PreviewNotFound`)
from a missing project (`ProjectNotFound`). Only the first is a reason to
consider creating a preview with `Cli.claimPreviewDeployment`.

When Convex rejects a configuration change, the error keeps the server's
message and response body. For example, a `BadRequest` with code
`InvalidAuthConfig` can explain which URL is invalid. A message from your
own auth code may include a value it read. Check it before logging it.

### Dashboard access

Convex checks access per operation. A team token that can read projects
can still be denied access to usage data. Here are results from the same
requests on one Convex Cloud team.

| Dashboard operation | Team access token | CLI login token |
| --- | --- | --- |
| `getProjectBySlug`, `getPeriodicBackupConfig` | 200 | 200 |
| `getTeamUsageState` | 400 `UsageAccessDenied` | 200 |
| `getTeamEntitlements`, `getTeamCurrentBillingPeriod` | 403 `ServiceAccountCannotManageTeam` | 200 |
| `getSso`, `listDirectorySyncGroups` | 403 `NotAllowed` | 200 |
| `listAgents` | 403 `WorkOSSessionRequired` | 403 `WorkOSSessionRequired` |

Check the Convex code in the error body as well as the HTTP status.
For example, `getTeamUsageState` reported an access denial as `BadRequest`.

### Dashboard pagination

For projects and audit logs, use the stable management API.
`Management.listProjects.items({ teamId })` streams projects.
`Management.listAuditLogEvents.items({ teamId, from, to })` streams audit
events for a time range in milliseconds since the Unix epoch.

Use `.pages(...)` to stream whole pages or call either operation directly
to read one page. `Dashboard.listDirectorySyncGroups` and
`Dashboard.listStagedDirectoryMembers` support the same helpers.

### Retries

The SDK normally retries transient failures. Some CLI, dashboard and admin calls
make one attempt by default because repeating them can have side effects.

- `Cli.claimPreviewDeployment` can replace a preview. The CLI module also
  avoids repeating local registrations and self-hosted events. Device sign-in
  and token polling make one attempt so the caller controls the interval.
- `Admin.startImportUpload`, `Admin.finishImportUpload` and `Admin.requestZipExport`
  can create another upload, import or export.
- The CLI and dashboard both send WorkOS invitations and provision WorkOS teams
  and project environments once per call.
- The dashboard sends one request for team and project creation, backup requests
  and restores, subscription creation and plan changes, and payment setup.
  The same applies to verification emails, one-use codes, agent claims,
  OAuth app registration, secret rotation and sign-in or portal links.

Other writes, including `Management.createTeam` and `Deployment.requestBackup`,
still use the standard retry policy. An explicit policy such as
`Convex.Retry.transient` replaces the defaults, including the single attempt.
To keep a call from retrying even under a broader policy, apply
`.pipe(Convex.Retry.none)` directly to the call. After a lost reply, check
what Convex changed before repeating the request.

### Device login and Vercel deployments

The SDK exposes individual requests. The application handles browser
interaction, polling, credential storage and cancellation.

Use the public OAuth client ID registered with the issuer for your device
flow. The [Convex CLI login code](https://unpkg.com/convex@1.52.0/src/cli/lib/login.ts)
shows its default public `clientId` and how to override it. Use the same
ID for both requests.

1. `Cli.getOpenIdConfiguration({})` reads [Convex's issuer metadata](https://auth.convex.dev/.well-known/openid-configuration).
2. `Cli.startDeviceAuthorization({ clientId, scope: "openid" })` starts a
   device login. Show the verification URL and user code to the person
   signing in. Keep the device code private.
3. `Cli.exchangeDeviceCode({ clientId, deviceCode, grantType: "urn:ietf:params:oauth:grant-type:device_code" })`
   makes one attempt. On `AuthorizationPending`, wait for the polling interval.
   If Convex sends a `BadRequest` with `error` set to `slow_down` in its body,
   [add five seconds](https://www.rfc-editor.org/rfc/rfc8628.html#section-3.5)
   to this and all later intervals. Back off after a connection timeout.
   Stop on other OAuth errors.
4. To create a personal access token for a named device, provide
   `Convex.fromToken(result.accessToken)` to
   `Management.createPersonalAccessToken({ name }).pipe(Convex.Retry.none)`
   after approval. This last call uses the management API, which otherwise
   retries transient failures. Convex deprecated `Dashboard.authorizeDevice`
   in favor of this operation.

For Vercel deployments, obtain a resource token from Vercel first.
`Cli.exchangeVercelToken` takes the full redacted `Bearer <resource token>`
header as `authorization` and returns a redacted Convex deploy key in
`token`. This exchange and `reportSelfHostedEvent` use the configured
management URL without the trailing `/v1`. Neither forwards your Convex
token. Device login and version checks use their own fixed hosts.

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
