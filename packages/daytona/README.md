# @distilled.cloud/daytona

Effect-native SDK for [Daytona](https://www.daytona.io): the v0 API at the package root, and the v2 API under `@distilled.cloud/daytona/v2` (see [Daytona v2](#daytona-v2)).

## Installation

```bash
npm install @distilled.cloud/daytona effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Daytona from "@distilled.cloud/daytona";
import * as Sandbox from "@distilled.cloud/daytona/sandbox";

const program = Effect.gen(function* () {
  const result = yield* Sandbox.createSandbox({});
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Daytona.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Required: `DAYTONA_API_KEY`, `DAYTONA_ORGANIZATION_ID`, `DAYTONA_SANDBOX_ID`. Optional: `DAYTONA_ANALYTICS_URL`, `DAYTONA_API_URL`, `DAYTONA_TOOLBOX_URL`. Sent as `Authorization: Bearer`.

## Daytona v2

Effect-native [Daytona](https://www.daytona.io) v2 SDK, generated from Daytona's own API contract in [`daytona/clients/contract`](https://github.com/daytona/clients/tree/main/contract): the v2 API (`api-openapi.json`) and the in-sandbox toolbox API (`toolbox-openapi.json`), both OpenAPI 3.1.0, plus the router and proxy error catalogs and the sandbox events protocol. Daytona's official SDKs are generated from the same files.

That is 298 REST operations across 33 services (sandboxes, snapshots, images, volumes, organizations, projects, billing, ... and, inside a sandbox, processes, files, git, computer use, ...), with typed inputs, outputs and errors. Hand-written modules cover what REST can't carry: server-sent events (process logs, directory watches), the process attach WebSocket, the sandbox events WebSocket, multipart bulk file transfer, and the 12 `v2.*` webhook event schemas with Svix signature checks.


### Quick start

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Daytona from "@distilled.cloud/daytona/v2";
import * as Processes from "@distilled.cloud/daytona/v2/processes";
import * as Sandboxes from "@distilled.cloud/daytona/v2/sandboxes";

const program = Effect.gen(function* () {
  // Waits up to 60 s for the sandbox to reach `running`.
  const sandbox = yield* Sandboxes.createSandbox({ wait_seconds: 60 });

  // Toolbox services act on the sandbox the credentials name, through its
  // toolbox URL, with the one-time sandbox access token the create returned
  // (null on a replay: the outer credentials' token is sent then).
  const token = sandbox.access_token;
  const process = yield* Processes.createProcess({
    shellCommand: "echo hello from $(hostname)",
    waitMs: 10_000,
    logs: "text",
  }).pipe(
    Effect.provide(
      Daytona.withSandbox({
        sandboxId: sandbox.id,
        toolboxProxyUrl: sandbox.toolbox_proxy_url,
        ...(token ? { sandboxToken: Redacted.isRedacted(token) ? token : Redacted.make(token) } : {}),
      }),
    ),
  );

  yield* Sandboxes.deleteSandbox({ sandbox_id: sandbox.id });
  return process;
});

const Live = Daytona.CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Each service is its own subpath (`@distilled.cloud/daytona/v2/sandboxes`, `.../snapshots`, `.../files`, `.../git`, ...). `@distilled.cloud/daytona/v2` holds the shared runtime: credentials, errors, retry and the hand-written `Toolbox`, `Pty`, `Events` and `Webhooks` modules.

### Auth

`CredentialsFromEnv` reads these once, when the layer is built, through the current `ConfigProvider` (values are trimmed; blank counts as unset):

| Variable | Behavior |
|---|---|
| `DAYTONA_API_KEY` | A project or organization API key (or any bearer the API takes), sent as `Authorization: Bearer` |
| `DAYTONA_JWT_TOKEN` + `DAYTONA_PROJECT_ID` | A signed-in user's token, exchanged at `POST {apiBaseUrl}/auth/token` for a platform token scoped to the project, cached until shortly before it expires |
| `DAYTONA_V2_API_URL` | API root. Default `https://api.daytona.com` |
| `DAYTONA_TOOLBOX_URL` | Toolbox root; the sandbox id is appended, or substituted for a `{sandboxId}` placeholder. Default `{apiBaseUrl}/toolbox` |
| `DAYTONA_SANDBOX_ID` | The sandbox the toolbox services act on, unless a call passes its own `sandboxId` |
| `DAYTONA_REGION` | Default `x-daytona-region` of the operations that take one; the call's own `region`, then its `region_id`, wins (`local` sends none) |

No credential, both credentials, a JWT without a project, or a malformed URL, sandbox id or region fails the layer with `ConfigError`. Every toolbox operation takes an optional `sandboxId`, which wins over the layer's (`Files.listFiles({ path: "/home", sandboxId })`); a toolbox call with neither fails with `ConfigError`.

The explicit layers:

- `Daytona.fromApiKey({ apiKey: Redacted.make("..."), apiBaseUrl?, toolboxBaseUrl?, sandboxId?, region? })` (alias `credentials`).
- `Daytona.fromJwt({ jwtToken, projectId, ... })`: needs an `HttpClient`. Concurrent calls share one exchange; a failed exchange fails the call with `TokenRequestFailed`.
- `Daytona.withSandbox({ sandboxId, toolboxProxyUrl?, sandboxToken? })`: scopes the credentials below it to one sandbox, with its `toolbox_proxy_url` and a sandbox access token if given.
- `Daytona.withSandboxToken({ sandboxId, toolboxProxyUrl?, operations?, ports?, ttlSeconds? })`: like `withSandbox`, and mints a sandbox access token (`Sandboxes.mintSandboxAccessToken`) with the outer credentials on first use, reusing it until 60 s before it expires. The token cache belongs to the layer value and is keyed by the outer credentials and API endpoint, so repeated `Effect.provide` calls with the same credentials share one mint while distinct tenants never share tokens. A failed mint fails the call with `TokenRequestFailed`; a deployment that does not mint them (405/501) keeps the outer token.

```ts
const files = Files.listFiles({ path: "/home/daytona" }).pipe(
  Effect.provide(Daytona.withSandboxToken({ sandboxId: sandbox.id, operations: ["toolbox:fs"] })),
);
```

### Streams, sockets and bulk transfer

These need the same credentials, scoped to a sandbox. `Pty.connect` and `Events.connect` are layers: the WebSocket is open for the program you provide them to. They also need a `Socket.WebSocketConstructor` (`Socket.layerWebSocketConstructorGlobal` on any runtime with a global `WebSocket`).

```ts
import * as Stream from "effect/Stream";
import * as Daytona from "@distilled.cloud/daytona/v2";

const { Toolbox, Pty, Events } = Daytona;

// Follow a process's logs as SSE until `eof`; resume with `lastEventId`.
yield* Toolbox.streamProcessLogs({ id: process.id }).pipe(
  Stream.runForEach((e) => (e.event === "log" ? Console.log(e.data.data) : Effect.void)),
);

// Watch a directory: `start`, then `fs` and `overflow` events.
const changes = Toolbox.watchFiles({ path: "/home/daytona", recursive: true });

// Attach to a PTY process: raw bytes both ways, plus resize. Under
// `withSandboxToken` the sandbox access token goes as `?daytona_token=`, which
// any WebSocket can send; an API key or platform token never goes in the URL
// (`auth: "header"` sends it as `Authorization`, on Node or Bun only).
yield* Effect.gen(function* () {
  yield* Pty.write({ data: "ls\n" });
  yield* Pty.resize({ cols: 120, rows: 40 });
  yield* Pty.output().pipe(Stream.runForEach((bytes) => Console.log(bytes)));
}).pipe(
  Effect.provide(Pty.connect({ id: process.id })),
  Effect.provide(
    Daytona.withSandboxToken({
      sandboxId: sandbox.id,
      toolboxProxyUrl: sandbox.toolbox_proxy_url,
    }),
  ),
);

// Bulk transfer: per-file results, partial failures kept.
yield* Toolbox.uploadFiles({ files: [{ path: "/tmp/a.txt", content: "hello" }] });
const results = yield* Toolbox.downloadFiles({ paths: ["/tmp/a.txt", "/tmp/missing"] });
// [{ path: "/tmp/a.txt", data: Uint8Array }, { path: "/tmp/missing", error, code: "FILE_NOT_FOUND" }]

// Sandbox state events over one WebSocket, stale versions dropped, pings answered.
yield* Events.sandboxEvents().pipe(
  Stream.mapEffect(Effect.fromResult), // or handle a malformed frame and go on
  Stream.takeUntil((f) => f.type === "event" && f.status === "running"),
  Stream.runDrain,
  Effect.provide(Events.connect({ initialSubscriptions: [{ id: sandbox.id }] })),
);
```

The REST services leave out the routes REST can't carry: `GET /processes/{id}/attach` (WebSocket `101`), `GET /files/watch` (SSE), `POST /files/bulk-upload` and `POST /files/bulk-download` (multipart), and `Processes.getProcessLogs` reads JSON pages only (no `follow`). Use `Toolbox` and `Pty` above for those.

Failures are typed: `ToolboxStreamError` (with the HTTP `status` and envelope `code`), `ToolboxSocketError` (with the `closeCode`; `1008` is an invalid or expired attach cursor), `BulkTransferFailed`, and `SandboxEventsError` (with the protocol's close codes, such as `4401`: mint a new ticket).

### Webhooks

`Webhooks.constructEvent` checks the Svix signature (`svix-id`, `svix-timestamp`, `svix-signature`, five-minute tolerance) and decodes the payload as one of the 12 `v2.*` events. An event type newer than this SDK is `Option.none()`, so the receiver can still answer 2xx. It compares signatures with core's `TimingSafeEqual` service; provide `node:crypto`'s with `@distilled.cloud/core/timing-safe-equal-node`.

```ts
const event = yield* Daytona.Webhooks.constructEvent({
  payload: yield* request.text,
  headers: request.headers,
  secret: signingSecret, // whsec_...
});
if (Option.isSome(event) && event.value.type === "v2.sandbox.status_changed") {
  event.value.sandbox.status;
}

// once, where you run the program:
program.pipe(Effect.provide(TimingSafeEqualNode.layer));
```

### Pagination

Lists take `limit` and an opaque `cursor` and answer `next_cursor`. Each list operation also streams every page or every item:

```ts
const sandboxes = yield* Sandboxes.searchSandboxes.items({ limit: 100 }).pipe(Stream.runCollect);
```

### Errors

Every Daytona failure carries `{ code, message, source, trace_id? }`. An operation fails with its own typed errors (from the contract's `x-daytona-error-codes`, matched by status and `code`), the service errors any call can return (`DaytonaServiceErrors`: the regional router's and the sandbox proxy's codes such as `SandboxWaking` or `RegionMismatch`, the 501 plane-routing codes, and a class per HTTP status), or `UnknownDaytonaError`. A 2xx answer that does not match its schema is a `DaytonaParseError`. Throttling and transient errors (`SandboxWaking`, `PlacementUnavailable`, 429, 5xx) are retried by default; see `Daytona.Retry` to change that.

### Spec source

The contract is mirrored as JSON in `specs/spec-mirror-daytona/specs/v2`; corrections live in `patches/v2/`. Run `pnpm generate daytona` from the repository root to regenerate.
