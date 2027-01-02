/**
 * Uploads a file in pieces, without the 4 MiB limit of `uploadFile`, over one two-way call.
 * {@link connect} opens the call, as a layer -- hand-written. The operations on
 * it are generated from boxd's `api.proto`.
 *
 * It needs a gRPC transport that sends while it receives:
 * `@distilled.cloud/core/grpc-transport-node-http2` in Node and Bun,
 * `@distilled.cloud/core/grpc-transport-cloudflare-http2` in a Worker.
 *
 * @example
 * ```ts
 * import * as UploadFileStream from "@distilled.cloud/boxd/UploadFileStream";
 *
 * const program = Effect.gen(function* () {
 *   yield* UploadFileStream.write({ vmId, path: "/tmp/a.txt", totalSize: 5n });
 *   yield* UploadFileStream.write({ data: "aGVsbG8=" }); // base64
 *   return yield* UploadFileStream.finish();
 * }).pipe(Effect.provide(UploadFileStream.connect()));
 * ```
 */

import type * as Layer from "effect/Layer";
import { connection, UploadFileStreamConnection } from "./connections.ts";
import type { BoxdOpContext, BoxdOpError } from "./protocol.ts";

export * from "./services/upload_file_stream.ts";

/** One `UploadFileStream` call. It opens with the layer, and closing the layer's scope cancels it. */
export const connect = (): Layer.Layer<UploadFileStreamConnection, BoxdOpError, BoxdOpContext> =>
  connection(UploadFileStreamConnection, "UploadFileStream");
