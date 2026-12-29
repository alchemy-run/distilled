# @distilled.cloud/docker

Effect-native SDK for [docker](https://www.npmjs.com/package/@distilled.cloud/docker).

## Installation

```bash
npm install @distilled.cloud/docker effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Docker from "@distilled.cloud/docker";

const program = Effect.gen(function* () {
  const result = yield* Docker.containerList({});
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Docker.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Required: `DOCKER_API_KEY`. Optional: `DOCKER_API_BASE_URL`. Sent as `Authorization: Bearer`.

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
