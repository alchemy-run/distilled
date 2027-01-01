# @distilled.cloud/instabox

Effect-native Instabox SDK generated from [the official OpenAPI description](https://api.instabox.sh/v1/openapi.json).

## Installation

```sh
npm install @distilled.cloud/instabox effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Instabox from "@distilled.cloud/instabox";
import * as Machines from "@distilled.cloud/instabox/machines";

const program = Effect.gen(function* () {
  const machine = yield* Machines.getMachine({ id: "my-sandbox" });
  return machine.state;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Instabox.CredentialsFromEnv);
program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Authentication

`INSTABOX_API_KEY` is required and sent in the `X-API-Key` header. The optional
`INSTABOX_API_URL` overrides the default origin, `https://api.instabox.sh`.
The generated routes include `/v1`. Supply a redacted key directly with
`Instabox.fromApiKey({ apiKey: Redacted.make(key) })`, or use
`CredentialsFromEnv`. Credentials and endpoint errors fail at layer setup.

## API surface

The SDK covers the 102 supported HTTP operations admitting an independent API-key
credential, grouped by the API's tags (`machines`, `connections`, `operations`,
`snapshots`, `exports`, `orgs`, `secrets`, `vault`, `identities`,
`webhooks`, `usage`, `auth`, and `support`). Permissions and the actual
key's workspace or user scope still apply.

- Cursor pages and items are available on the machine, GPU queue, execution history
  and webhook delivery lists. Other lists expose their documented request parameters.
- A lifecycle mutation returning an operation has been accepted, not necessarily
  completed. Read it with `@distilled.cloud/instabox/operations` until the
  state is terminal; `updateMachine` can return a machine or an operation.
  Explicit deletion confirmation is a caller-supplied `xConfirmDelete` value.
  On routes with an idempotency key, supply the same `idempotencyKey` for
  an intentional repeat of the same logical request.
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
- Cookie, OAuth, browser and operator-only routes are outside this SDK. Two
  HTTP 101 upgrades (terminal and VNC) and the desktop-watch event stream are
  not exposed as ordinary REST operations. The published desktop-watch schema
  does not specify the terminal event's data.
