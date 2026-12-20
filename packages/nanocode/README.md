# @distilled.cloud/nanocode

Effect-native SDK for the HTTP API of a [Nanocode](https://nanocode.xyz) runner: the Worker that
`App.create` from [nanocode-ts](https://github.com/nanocodexyz/nanocode-ts) deploys. Nanocode
publishes no description of that API, so each operation is a Smithy patch in `patches/` that
cites the runner source it was read from.

## Installation

```bash
npm install @distilled.cloud/nanocode effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Nanocode from "@distilled.cloud/nanocode";

const program = Effect.gen(function* () {
  const report = yield* Nanocode.createTurn({
    session: "docs",
    request_id: "summarize-readme",
    prompt: "Summarize the README",
    provider: "claude",
    model: "claude-opus-5-5",
  });
  console.log(report.status, report.ok);

  // Every logged event of the session, then live ones, until interrupted.
  yield* Nanocode.streamEvents
    .stream({ session: "docs", accept: "text/event-stream", live: "1" })
    .pipe(
      Stream.take(10),
      Stream.runForEach((frame) => Effect.log(frame.event, frame.data.seq)),
    );
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Nanocode.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`NANOCODE_URL` is the runner's origin, for example `https://nanocode.example.workers.dev`.
`NANOCODE_TOKEN` is optional and goes out as `Authorization: Bearer`: the token the runner's
`authenticate` hook accepts, or a hand token from `createHandToken`. `Nanocode.fromToken({ baseUrl,
token })` builds the same layer from values. A URL with a path, query or user fails the layer with
`ConfigError` when it is built.

## Turns

Keep `request_id` stable across retries: submitting the same ID again resumes the turn and repeats
no side effect. The SDK never retries a submission. `RunnerLeaseMoved` means another runner took the
session; submit again with the same `request_id`. `SteeringUnavailable` answers a `steer: true` turn
when no turn is running; submit it as a new turn. Other 409s are `Conflict`.

`streamTurn` and `streamEvents` read Server-Sent Events. The runner streams only when asked, so
they take `accept: "text/event-stream"` (and `streamEvents` also `live: "1"`). Resume with `after`
set to the last frame's `id`. A failure during a streamed turn arrives as an `error` event and
fails the stream with `UnknownNanocodeError`, whose `body` holds the runner's `{ status, body,
code? }`.

## Files and hands

`uploadFile` takes bytes; pass the returned `path` to `getFile` or in a turn's `images`. `listFiles`
lists a workspace directory (`list: "1"`), and `getBlob` reads a blob by its digest.
`createHandToken` mints the session's hand token. Attaching a hand is a WebSocket upgrade, which is
not part of this SDK.
