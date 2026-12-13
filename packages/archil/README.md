# @distilled.cloud/archil

Effect-native SDK for [archil](https://www.npmjs.com/package/@distilled.cloud/archil).

## Installation

```bash
npm install @distilled.cloud/archil effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Archil from "@distilled.cloud/archil";

const program = Effect.gen(function* () {
  const result = yield* Archil.listDisks({});
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Archil.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Required: `ARCHIL_API_KEY`. Optional: `ARCHIL_API_BASE_URL`. Sent as `Authorization: Bearer`.

## Disk objects over S3

Every disk is an S3-compatible bucket: the bucket is the disk id, or
`<disk>.<branch>` for a branch. `Objects.layerS3()` points
`@distilled.cloud/s3` at it with the account's API key, and
`Objects.layerS3Keys({ region, accessKeyId, secretAccessKey })` with a disk's
own S3 user keys (`addDiskUser` with `type: "s3"`), which can also presign.

```ts
import * as S3 from "@distilled.cloud/s3";
import * as Objects from "@distilled.cloud/archil/Objects";

const program = Effect.gen(function* () {
  yield* S3.putObject({ Bucket: diskId, Key: "notes.md", Body: "hello" }).pipe(
    Objects.withPosixAttributes({ mode: 0o640, uid: 1000, gid: 1000 }),
  );
  yield* Objects.appendObject({ Bucket: diskId, Key: "app.log", Body: "line\n" });
  const { Contents } = yield* S3.listObjectsV2({ Bucket: diskId, Delimiter: "/" });
  return Contents?.map((object) => object.Key);
}).pipe(Effect.provide(Objects.layerS3()));
```

`appendObject` (Archil's `PUT ?append=true`) and `withPosixAttributes` (the
owner and mode of a file a write creates) are the two things the S3 API does
not have.
