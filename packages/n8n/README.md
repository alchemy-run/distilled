# @distilled.cloud/n8n

Effect-native [n8n Public API](https://docs.n8n.io/api/) SDK, generated from
n8n's own OpenAPI description,
[`n8n-openapi-dfb.pages.dev/v1/openapi.yml`](https://n8n-openapi-dfb.pages.dev/v1/openapi.yml).
n8n's release workflow builds that document from the API's routes and
publishes it, and the [API reference](https://docs.n8n.io/api/api-reference/)
on docs.n8n.io loads it.

Every operation of the spec is here, exported from the package root:
workflows (create, update, publish, archive, transfer, history, tags, test
runs), executions, credentials, data tables and their rows, projects and
folders, tags, variables, users and roles, agents, skills, execution
limits, source control, promotions, packages, security audit, insights and
the instance settings (LDAP, SAML, OIDC, log streaming, OpenTelemetry, rate
limits). The three operations the spec marks deprecated (`activateWorkflow`,
`deactivateWorkflow` and the old `GET /workflows/{id}/{versionId}`) are left
out: use `publishWorkflow`, `unpublishWorkflow` and `getWorkflowVersion`.

## Installation

```bash
npm install @distilled.cloud/n8n effect
```

## Quick start

Publish a workflow by name, then list its failed executions.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as N8n from "@distilled.cloud/n8n";

const program = Effect.gen(function* () {
  // 1. Find the workflow, fetching more pages as the stream needs them.
  const workflows = yield* N8n.getWorkflows
    .items({ name: "Nightly sync" })
    .pipe(Stream.runCollect);
  const workflow = workflows[0];
  if (workflow === undefined) return yield* Effect.logWarning("No workflow named Nightly sync");

  // 2. Publish its current version, so its triggers run.
  const published = yield* N8n.publishWorkflow({ workflowId: workflow.id });
  yield* Effect.log(`Published ${published.name} (${published.activeVersionId})`);

  // 3. List the executions that failed.
  const failed = yield* N8n.getExecutions
    .items({ workflowId: workflow.id, status: "error", limit: 50 })
    .pipe(Stream.runCollect);
  for (const execution of failed) {
    yield* Effect.log(`Execution ${execution.id} failed at ${execution.stoppedAt}`);
  }
});

const Live = Layer.mergeAll(FetchHttpClient.layer, N8n.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`N8N_API_KEY` is sent as the `X-N8N-API-KEY` header. Create the key in your
instance under Settings → n8n API; its scopes decide which operations it
may call.

`N8N_BASE_URL` is the origin of your instance, such as
`https://acme.app.n8n.cloud` or `http://localhost:5678`. It has no default:
every n8n Cloud or self-hosted instance has its own. The SDK adds `/api/v1`.
`N8n.fromApiKey({ apiKey: Redacted.make(key), baseUrl })` builds the same
layer from values. An instance served under a path (`N8N_PATH`) needs its
own `N8n.Credentials` layer whose `baseUrl` includes that path.

## Pagination

Lists that answer `{ data, nextCursor }` are paginated: `.pages(input)`
streams each response and `.items(input)` streams the entries of `data`,
passing `nextCursor` back as `cursor` until it is null. `limit` sets the
page size (default 100, at most 250).

## Packages

`exportPackage` answers the `.n8np` archive (gzip) as a byte stream, with
its `contentType`. `importPackage` and `importPackageSelection` take the
archive as `package` (a `Blob`, `Uint8Array` or `ArrayBuffer`) and send it as
a multipart upload.

## Errors

n8n answers a failed call with `{ message }`. 400, 403, 404, 409 and 422
fail with this package's `BadRequest`, `Forbidden`, `NotFound`, `Conflict`
and `UnprocessableEntity`; 401, 423, 429 and the 5xx fail with core's
`Unauthorized`, `Locked`, `TooManyRequests` and server error classes. Any
other status fails with `UnknownN8nError`.
