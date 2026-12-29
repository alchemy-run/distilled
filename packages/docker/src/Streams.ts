/**
 * Raw, incremental response bodies for Docker Engine operations that stream
 * JSON lines, archives, logs, or multiplexed stdout/stderr frames.
 *
 * Reuse the generated operation's request schema and DockerProtocol encoder;
 * do not reimplement endpoint routes, registry authentication or versioning.
 * The generated, decoded operations remain the preferred API for normal JSON.
 * Use Attach or Exec to acquire a native upgraded Socket for sessions.
 */

import * as API from "@distilled.cloud/core/api";
import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import { execute, withoutCredentials } from "@distilled.cloud/core/send";
import * as Arr from "effect/Array";
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Pull from "effect/Pull";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { encodeRequest, scopedHttpClient } from "./http.ts";

/**
 * Run a generated Engine request while consuming its body as raw bytes.
 *
 * The transport, authorization, request encoding and endpoint are those of
 * the supplied Engine Layer. Non-2xx responses fail with the Effect HTTP
 * status error, with credentials redacted by core. This helper does not retry
 * or follow redirects; custom HttpClients must not do so implicitly.
 * Before sending, the generated encoder's known failures remain typed;
 * unrecognized failures become SdkError without exposing their contents.
 * Docker-specific error decoding is only available on generated operations.
 * @example
 * import * as Docker from "@distilled.cloud/docker";
 * import * as DockerStreams from "@distilled.cloud/docker/Streams";
 * const bytes = DockerStreams.response(Docker.containerLogs, {
 *   id: "web", stdout: true, stderr: true, follow: true,
 * });
 */
export const response = <I, O, E, R>(operation: API.OperationMethod<I, O, E, R>, input: I) =>
  Stream.scoped(
    HttpClientResponse.stream(
      Effect.gen(function* () {
        const client = yield* scopedHttpClient;
        const request = yield* encodeRequest(operation, input);
        const result = yield* execute(client, request);
        return yield* HttpClientResponse.filterStatusOk(result).pipe(
          Effect.mapError(withoutCredentials),
        );
      }),
    ),
  );

/**
 * Consume the read side of a Docker upgraded Socket as bytes. Native TCP
 * reports a normal peer EOF as close code 1000. Treat only that read close
 * as completion, preserving other failures and interruptions. Feed these
 * bytes to demultiplex for non-TTY stdout/stderr; TTY output is already raw.
 */
export const socketBytes = (socket: Socket.Socket) =>
  Socket.toStream(socket).pipe(
    Stream.catchCause((cause) => {
      const reason = cause.reasons[0];
      return cause.reasons.length === 1 &&
        reason !== undefined &&
        Cause.isFailReason(reason) &&
        reason.error.reason._tag === "SocketCloseError" &&
        reason.error.reason.code === 1000
        ? Stream.empty
        : Stream.failCause(cause);
    }),
  );

/** A Docker non-TTY multiplexed stream frame, with its binary body intact. */
export interface Frame {
  readonly channel: "stdin" | "stdout" | "stderr";
  readonly bytes: Uint8Array;
}

export class DockerFrameError extends Data.TaggedError("DockerFrameError")<{
  readonly reason: "InvalidHeader" | "FrameTooLarge" | "TruncatedFrame" | "DaemonError";
}> {}

/**
 * Split Docker's non-TTY stdcopy frames into stdin/stdout/stderr binary events.
 * A fixed eight-byte header and a single capped payload are retained; every
 * input byte is copied at most once. Pull one frame at a time, so a malformed
 * later frame cannot erase an already valid prefix and early cancellation
 * does not decode the remainder of a chunk. System-error frames (type 3) fail
 * without exposing the daemon's error payload.
 *
 * Do not use this for TTY streams (raw bytes). For non-TTY upgraded sessions,
 * supply the bytes from socketBytes.
 */
export const demultiplex = <E, R>(source: Stream.Stream<Uint8Array, E, R>) =>
  Stream.transformPull(source, (pull) =>
    Effect.sync(() => {
      // Each subscription owns its parser state. Only the current upstream
      // batch and the incomplete frame are retained, never an output-frame list.
      const header = new Uint8Array(8);
      let headerOffset = 0;
      let payload: Uint8Array | undefined;
      let payloadOffset = 0;
      let type = 0;
      let chunks: ReadonlyArray<Uint8Array> = Arr.empty();
      let chunkIndex = 0;
      let chunkOffset = 0;

      const nextChunks = pull.pipe(
        Pull.catchDone((): Effect.Effect<never, DockerFrameError | Cause.Done> =>
          headerOffset !== 0 || payload !== undefined
            ? Effect.fail(new DockerFrameError({ reason: "TruncatedFrame" }))
            : Cause.done(),
        ),
      );

      return Effect.gen(function* () {
        while (true) {
          if (payload !== undefined && payloadOffset === payload.length) {
            const bytes = payload;
            payload = undefined;
            payloadOffset = 0;
            if (type === 3) {
              return yield* new DockerFrameError({ reason: "DaemonError" });
            }
            return Arr.of<Frame>({
              channel: type === 0 ? "stdin" : type === 1 ? "stdout" : "stderr",
              bytes,
            });
          }

          if (chunkIndex >= chunks.length) {
            chunks = yield* nextChunks;
            chunkIndex = 0;
            chunkOffset = 0;
          }
          const chunk = chunks[chunkIndex]!;
          if (chunkOffset >= chunk.length) {
            chunkIndex++;
            chunkOffset = 0;
            continue;
          }

          if (payload === undefined) {
            const count = Math.min(header.length - headerOffset, chunk.length - chunkOffset);
            header.set(chunk.subarray(chunkOffset, chunkOffset + count), headerOffset);
            headerOffset += count;
            chunkOffset += count;
            if (headerOffset !== header.length) continue;

            type = header[0]!;
            if (type > 3 || header[1] !== 0 || header[2] !== 0 || header[3] !== 0) {
              return yield* new DockerFrameError({ reason: "InvalidHeader" });
            }
            const size = new DataView(header.buffer).getUint32(4, false);
            // Cap one frame, not the stream or an individual transport chunk.
            if (size > DEFAULT_MAX_MESSAGE_BYTES) {
              return yield* new DockerFrameError({ reason: "FrameTooLarge" });
            }
            payload = new Uint8Array(size);
            headerOffset = 0;
          } else {
            const count = Math.min(payload.length - payloadOffset, chunk.length - chunkOffset);
            payload.set(chunk.subarray(chunkOffset, chunkOffset + count), payloadOffset);
            payloadOffset += count;
            chunkOffset += count;
          }
        }
      });
    }),
  );
