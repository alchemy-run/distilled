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

With no version in `apiBaseUrl`, the daemon uses its own API version. To pin one, add it to the URL: `http://localhost/v1.56`.

## Auth

The local socket needs no credentials. `Docker.CredentialsFromEnv` reads two optional variables:

- `DOCKER_API_KEY`: sent as `Authorization: Bearer`, for a daemon behind a proxy that checks it.
- `DOCKER_API_BASE_URL`: defaults to `http://localhost/v1.56`.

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
Retry policies for repeatable bodies have not changed. Progress events
from image build/import/load are separate from these binary contracts.

## Incremental JSON streams

The Engine's newline-delimited JSON responses are consumed incrementally,
with a 16 MiB limit per record. They produce an Effect `Stream`, not a
buffered response. The normal response-validation policy applies to each
record. The modeled 64-bit event timestamps, statistics counters and progress
counters (`progressDetail.current`, `total`, and `start`) are decoded
as exact `bigint` values instead of rounded JavaScript numbers. Other numerical
members retain their existing types.

### Image and plugin progress

`createImage` (pull/import), `imagePush`, `imageBuild`, `imageLoad`,
`pluginPull`, `pluginPush`, and `pluginUpgrade` return an Effect `Stream`
of `DockerProgressEvent` records, rather than a single buffered response.
Consume the stream to completion to observe the outcome:

```ts
import { Effect, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Docker from "@distilled.cloud/docker";

const pull = Docker.createImage({ fromImage: "alpine:3.22" }).pipe(
  Stream.runForEach((event) => Effect.log(event.status ?? "Docker progress")),
  Effect.provideService(FetchHttpClient.RequestInit, { redirect: "error" }),
);
```

Use the credentials and HTTP client layers from the quick start to run it.
`Stream.runDrain` discards progress; `Stream.runCollect` retains every record.
Cancelling consumption closes the response; it is not a guarantee that the
daemon has rolled back any work.

An empty plugin response (including HTTP 204) produces no progress records.
`createPlugin` remains a non-streaming raw tar upload. Plugin progress events
do not expose the `Docker-Plugin-Name` response header; that header is not
represented in the existing generated contract.

Docker can return HTTP 200 and then report a failure in a progress record.
The stream fails with `DockerProgressError`: `status` is the actual HTTP
status, `code` is the optional number from `errorDetail`, and `detail` is
the optional daemon message as `Redacted<string>`. Its public message is
constant; malformed records fail with `DockerParseError` without the raw
record. Ordinary HTTP errors remain distinct. Do not blindly retry a build,
pull, import, push, load or plugin upgrade after it has started.

The shared REST protocol may follow a 307/308 with a repeatable request
body, or return an unfollowed redirect as a completed stream. Neither
proves the original operation finished. Reject redirects at the HTTP client
when supported, as in the Fetch example above. Successful completion also
requires consuming the whole stream.

### Events and container statistics

`systemEvents` returns a `Stream<EventMessage>`. It requests
`application/x-ndjson` and also decodes newline-delimited JSON sent as
`application/json` by older daemons. JSON text sequences (record separators,
`application/json-seq`) are not supported.

`containerStats` returns a `Stream<ContainerStatsResponse>`. Omitting
`stream` or setting it to `true` leaves the daemon's continuous mode intact.
Setting `stream: false` returns a finite stream; add `one_shot: true`
to ask the daemon for one sample without waiting for a second collection
cycle. Both query flags are passed through without rewriting them.

```ts
const events = Docker.systemEvents({}).pipe(
  Stream.take(10),
  Stream.runForEach((event) => Effect.log(event)),
);
const sample = Docker.containerStats({
  id: "my-container",
  stream: false,
  one_shot: true,
}).pipe(Stream.runHead);
```

`Stream.runHead` returns an Option for the first statistics sample. Event
and statistics objects are not interpreted as progress errors.
Use `Stream.take` for a bounded prefix or `Stream.runForEach` to handle
records as they arrive, and interrupt consumption to close the connection.
No reconnect or automatic SDK retry is performed by these streams.
