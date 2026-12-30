import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Bytes from "effect/Bytes";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as HttpClientError from "effect/http/HttpClientError";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Str from "effect/String";
import { DockerParseError } from "./errors.ts";

/** Only the framing constructs this marker, never a JSON response body. */
export class ProgressFailure extends Data.Class<{
  readonly code: number | undefined;
  readonly detail: Redacted.Redacted<string> | undefined;
}> {}

/** Build the progress-envelope check once per opened progress stream.
 * Keeping it separate lets plain streams omit Effect Schema entirely. */
const progressClassifier = () => {
  const isProgressEnvelope = Schema.is(
    Schema.Struct({
      error: Schema.optional(Schema.String),
      errorDetail: Schema.optional(
        Schema.Struct({
          code: Schema.optional(Schema.Int),
          message: Schema.optional(Schema.String),
        }),
      ),
    }),
  );
  return (frame: unknown): ProgressFailure | "invalid" | undefined => {
    if (!isProgressEnvelope(frame)) return "invalid";
    if (frame.errorDetail === undefined && Str.isEmpty(frame.error ?? "")) return undefined;
    const detail = frame.errorDetail?.message ?? frame.error;
    return new ProgressFailure({
      code: frame.errorDetail?.code,
      detail: detail === undefined ? undefined : Redacted.make(detail),
    });
  };
};

interface JsonLine {
  readonly json: unknown;
  readonly text: string;
}

/** Keep the original line for core's schema-directed BigInt decoder.
 * Bound bytes before retaining partial lines; emit errors after the valid prefix. */
const jsonLines = <E, R>(body: Stream.Stream<Uint8Array, E, R>) =>
  body.pipe(
    // The sentinel flushes a final unterminated line only on normal EOF.
    Stream.concat(Stream.succeed(undefined)),
    Stream.mapAccumArray(
      () => ({
        decoder: new TextDecoder("utf-8", { fatal: true }),
        later: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }),
        pending: new Array<Uint8Array>(),
        size: 0,
        failed: false,
      }),
      (state, chunks) => {
        const out: Array<Result.Result<JsonLine, void>> = [];
        const fail = () => {
          out.push(Result.failVoid);
          state.failed = true;
        };
        const emit = (part: Uint8Array) => {
          const bytes = state.size === 0 ? part : Bytes.concat([...state.pending, part]);
          state.pending = [];
          state.size = 0;
          try {
            const text = state.decoder.decode(bytes);
            state.decoder = state.later;
            // A CRLF's second delimiter produces an empty line, also ignored.
            if (/^[ \t]*$/.test(text)) return;
            const json: unknown = JSON.parse(text);
            out.push(Result.succeed({ json, text }));
          } catch {
            fail();
          }
        };
        for (const chunk of chunks) {
          if (state.failed) break;
          if (chunk === undefined) {
            if (state.size > 0) emit(new Uint8Array());
            continue;
          }
          let start = 0;
          for (let i = 0; i < chunk.length; i++) {
            const byte = chunk[i];
            if (byte === 0x0a || byte === 0x0d) {
              emit(chunk.subarray(start, i));
              start = i + 1;
            } else if (state.size + i + 1 - start > DEFAULT_MAX_MESSAGE_BYTES) {
              fail();
            }
            if (state.failed) break;
          }
          if (!state.failed && start < chunk.length) {
            // Copy even Node Buffer chunks, whose slice() aliases their storage.
            state.pending.push(new Uint8Array(chunk.subarray(start)));
            state.size += chunk.length - start;
          }
        }
        return [state, out];
      },
    ),
  );

/** Docker JSON streams are line-framed objects. Only image and plugin progress streams
 * report terminal operation errors inside a successful HTTP response. */
const jsonFrames = (mediaType: string, classifier?: typeof progressClassifier): StreamFraming => ({
  mediaType,
  stream: (open) =>
    Stream.unwrap(
      Effect.map(open, ({ body, item, invalid, error }) => {
        const classify = classifier?.();
        return body.pipe(
          // Fetch exposes a 204 response as a null body, not an empty byte stream.
          Stream.catchIf(
            (failure) =>
              HttpClientError.isHttpClientError(failure) &&
              failure.reason._tag === "EmptyBodyError" &&
              failure.reason.response.status === 204,
            () => Stream.empty,
          ),
          jsonLines,
          // Neither malformed lines nor schema failures should expose
          // registry responses, logs or other records in their errors.
          Stream.mapEffect((line) => {
            if (Result.isFailure(line)) return Effect.fail(invalid("[REDACTED]"));
            const { json: frame, text } = line.success;
            const failure = Predicate.isObject(frame) ? classify?.(frame) : "invalid";
            if (failure === "invalid") return Effect.fail(invalid("[REDACTED]"));
            if (failure !== undefined) {
              return Effect.fail(error(failure, "Docker progress stream failed"));
            }
            return item(frame, text).pipe(
              Effect.catchIf(
                (failure) => failure instanceof DockerParseError,
                () => Effect.fail(invalid("[REDACTED]")),
              ),
            );
          }),
        );
      }),
    ),
});

export const progressFrames = /*@__PURE__*/ jsonFrames("application/json", progressClassifier);
export const statsFrames = /*@__PURE__*/ jsonFrames("application/json");
export const eventsFrames = /*@__PURE__*/ jsonFrames("application/x-ndjson");
