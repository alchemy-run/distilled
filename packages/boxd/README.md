# @distilled.cloud/boxd

Effect-native [boxd](https://boxd.sh) SDK, generated from boxd's public gRPC
API, [`proto/api.proto`](https://github.com/boxd-sh/sdk/blob/main/proto/api.proto)
in [boxd-sh/sdk](https://github.com/boxd-sh/sdk): machines, snapshots,
checkpoints, disks, files, ports, proxies, env vars and secrets, orgs, teams,
API keys and billing.

## Installation

```bash
npm install @distilled.cloud/boxd effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Boxd from "@distilled.cloud/boxd";

const program = Effect.gen(function* () {
  const { vmId } = yield* Boxd.createVm({ name: "my-machine" });
  const machine = yield* Boxd.getVm({ vmId });
  yield* Boxd.destroyVm({ vmId });
  return machine.status;
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Boxd.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`BOXD_API_KEY` (or `BOXD_TOKEN`) is sent as `authorization: Bearer`.
`BOXD_BASE_URL` (or its deprecated alias `BOXD_API_URL`) sets another
endpoint; the default is `https://boxd.sh:9443`. These are the official
SDKs' variables. In code:

```ts
import * as Redacted from "effect/Redacted";

Boxd.credentials({ token: Redacted.make("bxd_..."), apiBaseUrl: "https://boxd.sh:9443" });
```

## Wire

Each operation is the gRPC method `POST /boxd.api.v1.BoxdApi/<Method>`. The
SDK sends it as gRPC-Web (`application/grpc-web+proto`), which boxd answers
over HTTP/1.1, so plain `fetch` works in Node, Bun, Cloudflare Workers and
browsers. A non-OK gRPC status becomes a typed error: `NOT_FOUND` is
`NotFound`, `UNAUTHENTICATED` is `Unauthorized`, `UNAVAILABLE` is
`ServiceUnavailable` (retried), and so on.

Server-streaming RPCs (`StreamLogs`, `DownloadFileStream`, `FsRead`,
`FsList`, `AgentEvents`) return a stream that emits each message as it
arrives. Collect a finite one with `Stream.runCollect`:

```ts
import * as Stream from "effect/Stream";

Boxd.streamLogs({ vmId }).pipe(Stream.runForEach(Effect.log));
const files = yield* Stream.runCollect(Boxd.fsList({ vmId, path: "/" }));
```

## Run a command

`Exec` is a two-way call: you send stdin while you read the output. The call is
a layer, and what you do on it is an ordinary operation.

```ts
import * as Exec from "@distilled.cloud/boxd/Exec";
import * as NodeHttp2 from "@distilled.cloud/core/grpc-transport-node-http2";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

const wordCount = Effect.gen(function* () {
  yield* Exec.write({ vmId, command: "wc -w" });
  yield* Exec.write({ stdin: true, data: btoa("hello from distilled") });
  yield* Exec.end(); // the command reads the end of its stdin
  return yield* Exec.output().pipe(Stream.runCollect); // the last message has `exitCode`
}).pipe(Effect.provide(Exec.connect()), Effect.provide(NodeHttp2.layer));
```

Each item of `output()` is a `Result`: a message, or the `BoxdParseError` of one
that could not be read. Closing the layer's scope before the command exits kills the command. To resize
a terminal (`tty: true`), write `{ windowChange: true, cols, rows }`.

`UploadFileStream`, `FsWrite` and `DesktopTunnel` work the same way. The two
uploads have `finish()`, which returns the server's response, in place of
`end()` and `output()`.

These calls need HTTP/2. In a Worker, provide the layer of
`@distilled.cloud/core/grpc-transport-cloudflare-http2` in place of `NodeHttp2`.
Every other operation works over plain `fetch`.

Not in this SDK yet:

- Region routing. A call goes to the base URL. To use a machine in another
  region, set `BOXD_BASE_URL` to that region's endpoint
  (`https://<region>.boxd.sh:9443`).
- In-machine credentials from the boxd metadata service.
