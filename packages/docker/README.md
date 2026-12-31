# @distilled.cloud/docker

Effect-native SDK for [docker](https://www.npmjs.com/package/@distilled.cloud/docker).

## Installation

```bash
npm install @distilled.cloud/docker effect @effect/platform-node
```

## Quick start

Docker listens on a Unix socket, so give the SDK an HTTP client that connects to it:

```ts
import * as Docker from "@distilled.cloud/docker";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import { Effect, Layer } from "effect";

const program = Effect.gen(function* () {
  const containers = yield* Docker.listContainer({ all: true });
  return containers;
});

const Live = Layer.mergeAll(
  NodeHttpClient.layerNodeHttpOptions({ socketPath: "/var/run/docker.sock" }),
  Docker.fromApiKey({ apiBaseUrl: "http://localhost" }),
);

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

With no version in `apiBaseUrl`, the daemon uses its own API version. To pin one, add it to the URL: `http://localhost/v1.57`.

## Auth

The local socket needs no credentials. `Docker.CredentialsFromEnv` reads two optional variables:

- `DOCKER_API_KEY`: sent as `Authorization: Bearer`, for a daemon behind a proxy that checks it.
- `DOCKER_API_BASE_URL`: defaults to `http://localhost/v1.57`.

## Binary bodies

`putContainerArchive`, `imageBuild`, `imageLoad`, and `createPlugin` accept
raw tar bodies (byte arrays, ArrayBuffers, Blobs or Effect byte streams).
For `createImage` with `fromSrc: "-"`, supply the raw image content as
`body`. Omit `body` for a registry pull or URL import; the existing REST
encoding of an omitted optional body (an empty JSON object) is unchanged.

Archive, container export, image export and log operations return a
`body` byte stream and an optional `contentType` header, rather than
decoding the bytes as text. The caller consumes the stream using
`effect/Stream`. For multiplexed output from a non-TTY container, use the
same bounded stdcopy decoder as the session API:

```ts
import * as StdCopy from "@distilled.cloud/docker/StdCopy";
import { Effect, Stream } from "effect";

const firstFrame = Effect.gen(function* () {
  const { body } = yield* Docker.containerLogs({
    id: "container-id",
    stdout: true,
    stderr: true,
    follow: true,
  });
  return yield* StdCopy.decode(body).pipe(Stream.runHead);
}).pipe(Effect.provide(Live));
```

Use `Docker` and `Live` from the quick start. The result is the first
frame (if present), with its `channel` and `bytes`; consume the whole
stream with `Stream.runForEach` for continuous logs. The decoder also
accepts multiplexed service and task logs. Do not pass raw TTY output to
it: consume that byte stream directly. Frames are capped at 16 MiB;
malformed, truncated or daemon-error frames fail with `StdCopyError`.
Downstream interruption or early termination stops reads and releases
the source according to its own scope.

`archiveContainer` and the metadata-only `containerArchiveInfo` (HEAD)
also expose the original optional `xDockerContainerPathStat`
base64-encoded header.

Streaming uploads are one-shot: core does not replay them on a retry or
a body-preserving redirect. The existing REST status handling can return
a successful empty result when such a redirect is not followed; a
non-replayed redirect does not establish that the upload completed.
Retry policies for repeatable bodies have not changed. Progress events
from image build/import/load are separate from these binary contracts.

## Live exec and attach

A live connection is a layer, with operations for output, stdin and its
half-close. Start an existing exec ID (created with the generated
`execContainer` operation), or use `Session.attach` with a running container
ID or name.

```ts
import * as Session from "@distilled.cloud/docker/Session";
import { Effect, Stream } from "effect";

const run = Effect.gen(function* () {
  yield* Session.write({ data: "hello\n" });
  yield* Session.closeStdin();
  return yield* Session.output().pipe(Stream.runCollect);
}).pipe(Effect.provide(Session.exec({ id: execId, Tty: false })));

const program = Effect.gen(function* () {
  const output = yield* run;
  const exitCode = yield* Session.inspectExit({ id: execId });
  return { output, exitCode };
}).pipe(Effect.provide(Live));
```

Use `Live` from the quick start and an exec configured for stdin, stdout
and stderr. The TTY setting must match the existing exec or container:
`Session.attach({ id, tty: false, stdin: true, stdout: true, stderr: true })`.
TTY output is raw bytes; non-TTY output separates Docker's multiplexed
channels, with a 16 MiB limit per frame. Read output once; consume it
concurrently with stdin for a process that writes while it reads.

The layer sends one generated request and requires a TCP HTTP 101 upgrade.
Use an upgrade-capable native Effect HTTP client, such as
`NodeHttpClient.layerNodeHttpOptions` above. Fetch (including Bun's native
Fetch transport) cannot upgrade; HTTP 200 legacy hijacking is not supported.
The supplied client must not redirect or retry session requests itself.
Closing stdin leaves the read side open. Closing the layer releases the
connection, not necessarily the remote process. EOF does not imply exit
code zero: inspect the exact exec ID; if it is still running, arrange a
bounded inspection policy yourself.

### WebSocket attachment

For the Engine's WebSocket attach endpoint, use the separate
`@distilled.cloud/docker/WebSocketAttach` layer. It uses the generated
request and the native Effect WebSocket constructor. Unlike `Session`,
the WebSocket transports raw frames without stdcopy channel multiplexing
and has no stdin half-close. `close()` closes the whole connection.

```ts
import * as Docker from "@distilled.cloud/docker";
import * as WebSocketAttach from "@distilled.cloud/docker/WebSocketAttach";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import * as NodeWS from "@effect/platform-node/NodeWS";
import { Effect, Layer } from "effect";

// An existing, trusted TCP endpoint, not a Unix-domain socket.
const WebSocketLive = Layer.mergeAll(
  Docker.fromApiKey({ apiBaseUrl: "http://127.0.0.1:2375/v1.57" }),
  NodeHttpClient.layerNodeHttp,
  NodeWS.layerWebSocketConstructor,
);

const read = WebSocketAttach.read().pipe(
  Effect.provide(WebSocketAttach.attach({ id: "container-id", stdout: true, logs: true })),
  Effect.provide(WebSocketLive),
);
```

Read successive batches from one consumer within the same attachment
scope; `write({ data })` sends a binary or text frame. Reads are serialized.
After an explicit close or an observed socket failure, further writes fail
rather than silently discarding data. A successful write does not acknowledge
delivery by the daemon. The layer releases the socket without stopping the
container. There is no automatic reconnect; reads retain the peer's close
code when available and deliver any buffered prefix before failing.

The WebSocket constructor controls its own routing and TLS; HTTP-client
Unix sockets, SSH forwarding and TLS/mTLS options are not inherited.
Use an HTTPS endpoint (converted to WSS) and a header-capable constructor
for bearer credentials. The global Effect constructor rejects custom
handshake headers; use it only without such credentials. The supplied
constructor must honor headers and not follow redirects.
The core WebSocket buffering semantics apply: prefer the pausable NodeWS
constructor for continuous output. Non-pausable global WebSocket clients
can buffer incoming frames without a fixed limit.
