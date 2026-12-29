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

## Image progress streams

`createImage` (pull/import), `imagePush`, `imageBuild` and `imageLoad` return
an Effect `Stream` of `DockerProgressEvent` records, rather than a single
buffered response. Consume the stream to completion to observe the outcome:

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
The stream decodes each JSON line incrementally, with a 16 MiB limit per
line. Cancelling consumption closes the response; it is not a guarantee
that the daemon has rolled back any work.

Docker can return HTTP 200 and then report a failure in a progress record.
The stream fails with `DockerProgressError`: `status` is the actual HTTP
status, `code` is the optional number from `errorDetail`, and `detail` is
the optional daemon message as `Redacted<string>`. Its public message is
constant; malformed records fail with `DockerParseError` without the raw
record. Ordinary HTTP errors remain distinct. Do not blindly retry a build,
pull, import, push or load after it has started.

This change only corrects progress responses. Binary upload contracts are
separate. The shared REST protocol still has its existing redirect behavior:
it may follow a 307/308 with a repeatable request body, or return an unfollowed
redirect as a completed stream. Neither proves the original operation finished.
Reject redirects at the HTTP client when supported, as in the Fetch example
above. Successful completion also requires consuming the whole stream.
