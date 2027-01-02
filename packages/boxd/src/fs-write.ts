/**
 * Replaces a file's contents from a stream, over one two-way call.
 * {@link connect} opens the call, as a layer -- hand-written. The operations on
 * it are generated from boxd's `api.proto`.
 *
 * It needs a gRPC transport that sends while it receives:
 * `@distilled.cloud/core/grpc-transport-node-http2` in Node and Bun,
 * `@distilled.cloud/core/grpc-transport-cloudflare-http2` in a Worker.
 *
 * @example
 * ```ts
 * import * as FsWrite from "@distilled.cloud/boxd/FsWrite";
 *
 * const program = Effect.gen(function* () {
 *   yield* FsWrite.write({ vmId, path: "L3RtcC9hLnR4dA==" }); // base64, as paths are bytes
 *   yield* FsWrite.write({ data: "aGVsbG8=" });
 *   return yield* FsWrite.finish();
 * }).pipe(Effect.provide(FsWrite.connect()));
 * ```
 */

import type * as Layer from "effect/Layer";
import { connection, FsWriteConnection } from "./connections.ts";
import type { BoxdOpContext, BoxdOpError } from "./protocol.ts";

export * from "./services/fs_write.ts";

/** One `FsWrite` call. It opens with the layer, and closing the layer's scope cancels it. */
export const connect = (): Layer.Layer<FsWriteConnection, BoxdOpError, BoxdOpContext> =>
  connection(FsWriteConnection, "FsWrite");
