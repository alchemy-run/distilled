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

## Sandbox processes

`Process.run` starts a command in a sandbox and `Process.attach` re-attaches to
one. Both are layers: the connection is open for the program you provide them
to, and the process keeps running after it.

```ts
import * as Process from "@distilled.cloud/archil/Process";

const program = Effect.gen(function* () {
  yield* Process.write({ data: "hello\n" });
  yield* Process.closeStdin();
  yield* Process.output().pipe(Stream.runForEach((chunk) => Console.log(chunk.stream, chunk.data)));
  return yield* Process.exit();
}).pipe(Effect.provide(Process.run(sid, "cat")));
```

`Process.exec`, `kill`, `resize`, `uploadFile` and `downloadFile` need no
connection of your own.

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
  yield* Objects.putObject({
    Bucket: diskId,
    Key: "notes.md",
    Body: "hello",
    mode: 0o640,
    uid: 1000,
    gid: 1000,
  });
  yield* Objects.appendObject({ Bucket: diskId, Key: "app.log", Body: "line\n" });
  const { Contents } = yield* S3.listObjectsV2({ Bucket: diskId, Delimiter: "/" });
  return Contents?.map((object) => object.Key);
}).pipe(Effect.provide(Objects.layerS3()));
```

Two things the S3 API does not have are in `Objects`: `appendObject`
(Archil's `PUT ?append=true`), and the owner and mode of a file a write
creates. `Objects.putObject`, `copyObject`, `createMultipartUpload` and
`upload` are the S3 calls of the same name with `mode`, `uid` and `gid`
options; `appendObject` takes them too.

A write to a file that a mounted client is writing fails with
`ObjectConflict`. Archil answers 409 there, and S3 has no error class for
it, so use `Objects.putObject`, `deleteObject`, `copyObject`,
`createMultipartUpload`, `upload` or `appendObject` to get it:

```ts
yield* Objects.putObject({ Bucket: diskId, Key: "notes.md", Body: "hello" }).pipe(
  Effect.catchTag("ObjectConflict", () => Effect.log("a mounted client is writing notes.md")),
);
```
