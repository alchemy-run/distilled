# @distilled.cloud/nanocode

Use Effect to call a Nanocode 1.0 runner. The runner owns execution and storage. This package speaks the HTTP protocol exposed by the Nanocode Cloudflare app.

## Installation

```sh
pnpm add @distilled.cloud/nanocode effect
```

## Quick start

Set `NANOCODE_URL` to the runner origin and `NANOCODE_TOKEN` to the caller's bearer token. Read an existing turn by the same session and request IDs used to submit it.

```ts
import * as Nanocode from "@distilled.cloud/nanocode";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Nanocode.Credentials.fromConfig({
    baseUrl: process.env.NANOCODE_URL!,
    token: Redacted.make(process.env.NANOCODE_TOKEN!),
  }),
);

const program = Nanocode.getTurn({ session: "one/two", requestId: "first" });
const report = await program.pipe(Effect.provide(Live), Effect.runPromise);
console.log(report.status);
```

## Auth and retries

Provide a separate credentials layer for each principal. To refresh credentials on each call, provide an Effect as the `Credentials` service. Keep the token redacted. A runner that authenticates through a private binding can omit the token.

Use `createTurn` with a body containing `request_id`, `prompt`, `provider` and `model`. Keep the request ID stable for retries. The SDK never retries a submission on its own. Use `getTurn` for the persisted report and `cancelTurn` to request cancellation. `getSession` reads session metrics and `warmSession` prepares the selected model.

A `RunnerLeaseMoved` failure allows a retry with the same request ID. A `SteeringUnavailable` failure means that no turn can take the message. You can submit it as a new turn. Other HTTP 409 responses remain `Conflict` errors.

## Streaming and files

`listEvents` reads a log page. `streamEvents` and `streamTurn` yield Effect streams of server-sent events. Resume with `after` set to the last persisted sequence. Live deltas do not advance it. A queued JSON response to a streaming submission produces one `report` frame. An SSE error fails the stream with the same typed service error as HTTP.

`uploadFile` accepts bytes. Pass the resulting path to `getFile` or include it in a turn's `images`. Use `listFiles` to browse the workspace and `getBlob` to read a digest.

`listHands` reads attached hands. `createHand` rotates the hand token. Use it as the credential for `attachHand`, supplying a host callback that performs the WebSocket upgrade and owns the socket. Nanocode's runtime handles the hand protocol.
