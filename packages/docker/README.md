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
`effect/Stream`. Log frames are still in Docker's wire format.
`archiveContainer` and the metadata-only `containerArchiveInfo` (HEAD)
also expose the original optional `xDockerContainerPathStat`
base64-encoded header.

Streaming uploads are one-shot: core does not replay them on a retry or
a body-preserving redirect. The existing REST status handling can return
a successful empty result when such a redirect is not followed; a
non-replayed redirect does not establish that the upload completed.
Retry policies for repeatable bodies have not changed.

## Streams

Docker sends one JSON object per line for these operations, and each returns a `Stream` of them:

- `createImage`, `imageBuild`, `imageLoad`, `imagePush`, `pluginPull`, `pluginPush` and `pluginUpgrade` stream `DockerProgressEvent`.
- `systemEvents` streams `EventMessage`.
- `containerStats` streams `ContainerStatsResponse`. With `stream: false` it ends after one.

Docker answers HTTP 200 before the work is done. When a build, load, pull or push then fails, the stream fails with `DockerProgressError`, and its `message` is Docker's reason. Run the stream to its end to know the outcome:

```ts
const pull = Docker.createImage({ fromImage: "alpine", tag: "3.22" }).pipe(
  Stream.runForEach((event) => Effect.log(event.status)),
  Effect.catchTag("DockerProgressError", (error) => Effect.logError(error.message)),
);
```

## Exec and attach

`Docker.execContainer` creates an exec. `Session.exec` starts it and connects to it, like `docker exec -i`:

```ts
import * as Session from "@distilled.cloud/docker/Session";

const run = Effect.gen(function* () {
  yield* Session.write({ data: "hello\n" });
  yield* Session.closeStdin();
  yield* Session.output().pipe(Stream.runForEach((o) => Console.log(o.stream, o.data)));
}).pipe(Effect.provide(Session.exec({ id: execId })));

const exitCode = run.pipe(
  Effect.andThen(Docker.execInspect({ id: execId })),
  Effect.map((exec) => exec.ExitCode),
);
```

`Session.attach({ id, stdin: true, stdout: true, stderr: true })` connects to a container's main process. Both need an HTTP client that can upgrade a connection, like the Node one above; `fetch` can't.
