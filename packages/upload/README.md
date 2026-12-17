# @distilled.cloud/upload

Effect-native helpers for uploading a body of any size in parts. The
distilled SDKs that upload in parts share them: `@distilled.cloud/s3`'s
`upload` uses them today. Each SDK keeps its own protocol (S3 sends parts in
parallel as `UploadPart` calls); this package only reads and cuts the body.

- `sizeOf(body)`: the body's size in bytes, when it is known before it is
  read (a string, bytes or a `Blob`).
- `streamOf(body, onError)`: the body as one `Stream` of bytes, read once.
- `chunksOf(stream, size)`: the stream cut into chunks of exactly `size`
  bytes (the last can be smaller), each with its index and offset, and
  `last` on the final one. Each chunk's bytes are copied once, so memory
  stays about two chunks.

```ts
import { chunksOf, streamOf } from "@distilled.cloud/upload";
import * as Stream from "effect/Stream";

const chunks = chunksOf(streamOf(file, (cause) => new ReadFailed({ cause })), 8 * 1024 * 1024);
yield* Stream.runForEach(chunks, (chunk) => sendChunk(chunk.offset, chunk.bytes, chunk.last));
```

Its only dependency is `effect`.
