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

To opt into API version negotiation, supply your maximum supported version
and an unversioned base URL (which can include a proxy prefix):

```ts
const HttpLive = NodeHttpClient.layerNodeHttpOptions({
  socketPath: "/var/run/docker.sock",
});
const Live = Docker.fromNegotiatedApiKey({
  apiBaseUrl: "http://localhost",
  maxApiVersion: "1.57",
}).pipe(Layer.provideMerge(HttpLive));
```

Building the layer makes one unversioned `GET /version`, then uses the
lower of the configured maximum and the daemon's reported `ApiVersion`.
The daemon must also report `MinAPIVersion`; a version below it or an
invalid report fails the layer. Choosing a version does not guarantee that
every generated operation or field is supported by that daemon.
An optional bearer key requires HTTPS with negotiated credentials.
`fromApiKey` and `CredentialsFromEnv` keep their existing behavior.

The discovery call disables SDK retries, rejects non-2xx responses before
core follows redirects, and supplies Fetch with `redirect: "error"` and no
ambient default headers. A supplied HTTP client must not follow redirects,
retry or change the request's destination internally; the layer does not
replace or configure the client's transport, and it does not change the
redirect or retry policy of subsequent operations.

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
