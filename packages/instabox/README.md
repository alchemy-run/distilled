# @distilled.cloud/instabox

Effect-native Instabox SDK generated from [the official OpenAPI description](https://api.instabox.sh/v1/openapi.json).

## Installation

```sh
npm install @distilled.cloud/instabox effect
```

## Quick start

### Inspect a sandbox and run a command

Set `INSTABOX_API_KEY` and replace `my-sandbox` with the name or ID of a
sandbox you own. This checks readiness before running a harmless command,
without creating or starting a sandbox explicitly. Execution can wake an
auto-paused sandbox if its state changes, and may consume resources.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Instabox from "@distilled.cloud/instabox";
import * as Machines from "@distilled.cloud/instabox/machines";
import * as Connections from "@distilled.cloud/instabox/connections";

const program = Effect.gen(function* () {
  const machine = yield* Machines.getMachine({ id: "my-sandbox" });
  const command = machine.runtime.ready
    ? yield* Connections.execCommand({
        id: machine.id,
        argv: ["printf", "%s\n", "Hello from Instabox"],
        timeoutSeconds: 10,
      })
    : null;
  return { state: machine.state, resources: machine.spec, command };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Instabox.CredentialsFromEnv);
program.pipe(Effect.provide(Live), Effect.runPromise);
```

`command` contains stdout, stderr and the exit code when the command runs.
A non-zero exit code is a command result, not an HTTP error.
For a non-ready machine, `command` is `null` and no execution is attempted;
the readiness check is not atomic with command submission.

## Common workflows

### Stream a file from a sandbox

Set `INSTABOX_SESSION_ACCESS_TOKEN` to an already obtained session token.
Read an existing file you own and count its raw bytes without buffering
the whole download. Replace the path with your own known small file.
File reads may wake an auto-paused sandbox and transfer data.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Instabox from "@distilled.cloud/instabox";
import * as Machines from "@distilled.cloud/instabox/machines";

const program = Effect.gen(function* () {
  const machine = yield* Machines.getMachine({ id: "my-sandbox" });
  const file = yield* Machines.downloadMachineFile({
    id: machine.id,
    path: "/data/output.txt",
  });
  const bytes = yield* Stream.runFold(file.body, () => 0, (n, chunk) => n + chunk.byteLength);
  return { bytes, eTag: file.eTag, contentLength: file.contentLength };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Instabox.SessionCredentialsFromEnv);
program.pipe(Effect.provide(Live), Effect.runPromise);
```

The binary body is a Stream of bytes. Use a file sink instead of the counter
to save the download; resume controls are exposed as `range` and `ifRange`.

### Observe desktop events

With your own VNC session already open on the sandbox, read up to three
desktop status or stale events. The observer completes after three events,
a server end event or stream EOF; if the observation exceeds 15 seconds, it requests
interruption and returns a typed timeout after cleanup. It does not open a
VNC session or reconnect.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Instabox from "@distilled.cloud/instabox";
import * as Machines from "@distilled.cloud/instabox/machines";

const program = Effect.gen(function* () {
  const machine = yield* Machines.getMachine({ id: "my-sandbox" });
  return yield* Machines.watchMachineDesktop({ id: machine.id }).pipe(
    Stream.take(3),
    Stream.runCollect,
    Effect.timeout("15 seconds"),
  );
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Instabox.CredentialsFromEnv);
program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Authentication

Choose an explicit credential layer:

- `CredentialsFromEnv` reads `INSTABOX_API_KEY` and sends it as `X-API-Key`.
  Or use `Instabox.fromApiKey({ apiKey: Redacted.make(key) })`.
- `fromSessionAccessToken({ accessToken: Redacted.make(token) })` takes an
  already obtained session access token and sends `Authorization: Bearer`.
  `SessionCredentialsFromEnv` reads the SDK's explicit
  `INSTABOX_SESSION_ACCESS_TOKEN` variable. Neither layer falls back to the
  other, logs in, refreshes credentials, or manages browser cookies.
- Public discovery/status modules require only an HTTP client. No
  authentication header is added, even when a credential layer is present.
  Use `fromApiBaseUrl(url)` to set their endpoint without credentials.

Both environment layers read optional `INSTABOX_API_URL`. The default API
origin is `https://api.instabox.sh`; the generated routes already include
`/v1` where required. Credentials and endpoint errors fail at layer setup.
Session-only modules require the distinct `SessionCredentials` service, which
the session layer supplies and the API-key layer does not.

Local synthetic SDK and wire controls ran with Effect 4.2.3 on Node 22.19,
22.24, 26.15.1 and Bun 1.4.4. Node loopback controls also covered native
WebSockets. These are local checks, not live provider certification.
WebSocket capabilities depend on the supplied constructor.

The native Fetch adapter omits ambient cookies for session, public, bootstrap
and desktop-link state calls. Session, bootstrap and desktop-link state REST
calls refuse redirects before following them (`redirect: "error"`).
Supply an HTTP client that does not independently attach credentials or follow
those redirects. Session and credentialless private-operation transport diagnostics omit
raw causes and response headers; HTTP error envelopes are available in a
`Redacted` body with a safe message and native status/retry classification.
Explicitly reveal that body only when needed, as it may carry private data.

## API surface

The SDK covers **193 current API capabilities** from the published 218
operations: 190 HTTP operations and three scoped WebSocket connections.

- 103 HTTP operations admit either API-key or session credentials. Create,
  start, suspend, resize and inspect sandboxes, manage apps, files, and public
  ports (`machines`, `operations`); execute commands and obtain SSH
  connection information (`connections`); manage snapshots and exports
  (`snapshots`, `exports`); manage organizations, identities, secrets,
  sandbox Vault delivery and webhooks (`orgs`, `identities`, `secrets`,
  `vault`, `webhooks`); read usage and metrics, inspect the caller, and
  send feedback (`usage`, `auth`, `support`).
- 72 session-only HTTP operations use `session_auth`, `session_integrations`,
  `session_keys`, `session_oauth`, `session_orca`, `session_orgs`,
  `session_sessions`, `session_support` and `session_vault`. They cover
  personal integration settings, API-key and session management, OAuth apps
  and grants, workspace billing, support tickets, Vault items and issuing
  Orca connection tickets.
- Eight public GETs use `public_auth`, `public_docs`, `public_oauth` and
  `public_orca`: API status/OpenAPI, public Orca keys, OAuth discovery
  metadata, available authentication providers and CLI-provider capability.
- Six explicit credential bootstrap POSTs use `bootstrap_auth`.
- One desktop-link state GET uses `link_machines` and an explicit link token.
- Three native scoped WebSocket connections cover terminal, VNC (including
  an explicit desktop-link mode) and the single-use Orca tunnel.

Permissions and the caller's actual workspace or user scope still apply.
The other current operations (18) are excluded: three OAuth application
token/registration/revocation endpoints, thirteen interactive/browser-cookie
or consent flows and two server callbacks. Seven deprecated operations are
not generated.

- Cursor pages and items are available on the machine, GPU queue, execution history
  and webhook delivery lists. Other lists expose their documented request parameters.
  Use `Machines.listMachines.pages({ limit: 20 })` for pages or
  `Machines.listMachines.items({ limit: 20 })` for individual machines;
  both are Effect streams. Listing machines is scoped to the caller's
  accessible organizations.
- A lifecycle mutation returning an operation has been accepted, not necessarily
  completed. Read it with `@distilled.cloud/instabox/operations` until the
  state is terminal; `updateMachine` can return a machine or an operation.
  Explicit deletion confirmation is a caller-supplied `xConfirmDelete` value.
  On routes with an idempotency key, supply the same `idempotencyKey` for
  an intentional repeat of the same logical request.
- Session support ticket replies use native multipart form data for both
  body-only replies and optional binary attachments, under the repeated
  `files` field (server limits: five files, 5 MB total). The SDK does not
  expose a separate JSON-mode reply. Support responses preserve their
  published JSON object contract without guessing undocumented inner fields;
  ticket listing exposes the documented offset rather than invented cursor pagination.
  Creating a reply is not automatically retried after an ambiguous failure.
- Session device-sign-in checks return current integration settings or
  explicit pending status; no automatic polling. Bearer logout returns no
  content, not the browser WorkOS logout URL. New API keys, freshly issued
  OAuth client secrets, and one-use Orca connection tickets are not replayed
  by default. Legacy Vault export is likewise conservatively single-attempt.
  A caller-provided Retry policy can override these defaults.
- `getMachineApp` returns a preparation-status object or `null` when there
  is no app. The upstream API does not specify the complete object's fields,
  so its properties have type `unknown`. Narrow them before use.
  Use Core's strict response validation to reject malformed or non-object
  preparation responses.
  `openMachineApp` returns a redacted private preview URL.
- `execCommand` returns the JSON result, while `execCommand.stream` emits
  typed stdout, stderr and exit events. An error event fails the stream.
  EOF alone does not prove that the command exited, and the SDK does not reconnect.
  Execution is not retried by default; overriding the retry policy can run it again.
- File and export downloads return binary streams and documented resume headers.
  File uploads accept raw bytes or a stream. Signed upload URLs are redacted;
  their separate token-authenticated transfer is not an API-key call.
  As described in [the sandbox lifecycle](https://instabox.sh/docs/concepts),
  file reads and execution can wake an auto-paused sandbox. Looking up a
  machine does not resume it; deliberately paused or stopped sandboxes need
  the corresponding resume or start operation.
- `watchMachineDesktop` streams the desktop's `status` and `stale` events,
  with the documented event data. It ends on the named `end` event,
  regardless of that event's data, without reconnecting or inventing a
  payload. It requires an open VNC session of the caller's on that machine.
- The SDK exposes authorized OAuth app/grant management and public discovery,
  not an interactive OAuth client, callback server, or automatic login or token
  refresh workflow.

## Explicit credential bootstrap

Import `@distilled.cloud/instabox/bootstrap_auth` for the documented agent
registration, device login, CLI exchange and token renewal primitives. These
calls take their own input credentials, require no SDK API key or session
token, and do not perform browser login, automatic polling, approval, storage
or refresh.
See the provider's [API documentation](https://instabox.sh/docs/api-reference/introduction.md)
for human approval and consent; the SDK deliberately does not manage this workflow.

- `registerAgent` returns the registration information for human approval.
  `pollAgentToken` returns the claimed key and its metadata on HTTP 200.
  After the caller has durably stored the delivered key, an explicit
  `ack: true` poll acknowledges it; a successful HTTP 204 is represented by
  `null`, including a repeat acknowledgement. An unexpected empty or null
  HTTP 200 is not an acknowledgement.
- `startDeviceLogin` and `pollDeviceToken` expose device authorization without
  automating human consent. A pending or slow-down response is a typed
  `InstaboxAuthorizationError`, not a token or successful authorization.
  Its optional `retryAfter` is a native Effect duration derived from the
  server's Retry-After header or documented wait hint. The caller controls
  waiting and whether to poll again; terminal failures are not polls to retry.
- `exchangeCLICode` exchanges a short-lived single-use code with its verifier.
  `refreshTokens` returns a new token pair; the caller must manage and replace
  the previous credentials. A failed or interrupted request can have consumed
  its input. None of these six operations uses the SDK Retry policy, even
  when one is supplied; do not automatically replay an ambiguous exchange.

Credential-bearing outputs (keys, tokens, codes and completed verification
URLs) use `Redacted`, as do capability inputs. Ordinary verification URLs
are distinct from completed verification URLs containing codes. Reveal values
only to exchange, store or intentionally display them. Error diagnostics omit
untrusted raw details; inspect the redacted body explicitly if needed.
The bootstrap operations and desktop-link state deliberately use strict
response validation even when the caller selects lenient mode, rejecting
malformed credentials, unexpected response fields and undocumented link states.

## Terminal and VNC connections

The terminal and VNC WebSocket upgrades are scoped connections, not unary REST
operations. Import them from `@distilled.cloud/instabox/Sessions`.
They require a `Socket.WebSocketConstructor` that supports handshake headers;
for example, the Node `NodeWS` layer from `@effect/platform-node`.
Browser WebSockets cannot send these authentication headers.
Install `@effect/platform-node` alongside the SDK when using NodeWS.
Use a constructor that refuses redirects (NodeWS does by default); the SDK
never puts either credential in the WebSocket URL and does not implement redirect
or reconnection logic.

For Node, import `NodeWS` from `@effect/platform-node/NodeWS` and provide
`NodeWS.layerWebSocketConstructor` alongside `Instabox.CredentialsFromEnv`.
Run `Sessions.openTerminal({ id: "my-sandbox", wake: "0" })` or
`Sessions.openVnc({ id: "my-sandbox" })` inside `Effect.scoped` to keep
the connection lifetime tied to the program.

`openTerminal` pulls raw binary terminal bytes and typed session, exit,
taken and error controls in order; `write` sends binary bytes and `resize`
sends the documented resize control. Omitting `wake` leaves the server's
default, which can wake an auto-paused sandbox. Only explicit `restart: "1"`
replaces the shell. Disconnecting the viewer does not stop the persistent
session.

`openVnc` exposes raw RFB bytes, not a VNC viewer. Neither method starts a
stopped sandbox or opens a second WebSocket automatically. Each connection
has one reader; writes queue frames rather than acknowledging remote delivery.
Explicit close or scope release closes the connection; a failed handshake
releases its own scope, and socket errors omit the raw transport cause.
Flow control follows the supplied Effect WebSocket constructor: NodeWS
pauses reads under backpressure, whereas a constructor that cannot pause may
buffer frames. A VNC peer close such as code 1001 is reported as a typed
socket error.

## Desktop links and Orca

`link_machines.getMachineDesktopLinkState` accepts an explicit redacted
`xDesktopToken` header, without the API key or session credential. It returns
one of the documented states `ok`, `expired`, `revoked` or `invalid`.
`Sessions.openDesktopLinkVnc` uses the link token in the documented WebSocket
subprotocol negotiation, never in the URL or an SDK authorization header.
It opens the same binary VNC route without acquiring ordinary credentials;
the server controls link validity and view-only access.

`Sessions.openOrcaTunnel` takes the redacted endpoint already returned by
`session_orca.createOrcaConnection`. It accepts a secure endpoint on the
configured API origin (plain WebSocket only on an explicitly configured
loopback origin) and uses exactly the issued endpoint. It dials once with
no SDK API-key or bearer header, minting, reconnect or replay. The tunnel
exposes raw text and binary frames, not an Orca RPC or E2EE implementation;
the caller owns the secure protocol and one-use ticket lifecycle.

Both use the same scoped socket lifecycle as terminal and ordinary VNC.
Use a WebSocket constructor that does not attach ambient credentials or
follow redirects. Unlike Fetch, browser WebSocket constructors cannot
explicitly suppress ambient cookies.
