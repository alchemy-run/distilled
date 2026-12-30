import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Ndjson from "effect/encoding/Ndjson";
import * as HttpClientError from "effect/http/HttpClientError";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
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
          // Normalize Buffer subclasses without copying: Ndjson retains partial
          // lines using slice(), which must own their bytes.
          Stream.map((chunk) => new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength)),
          Stream.pipeThroughChannelOrFail(
            Ndjson.decode({ ignoreEmptyLines: true, maxLineBytes: DEFAULT_MAX_MESSAGE_BYTES }),
          ),
          // Neither malformed lines nor schema failures should expose
          // registry responses, logs or other records in their errors.
          Stream.catchIf(Ndjson.isNdjsonError, () => Stream.fail(invalid("[REDACTED]"))),
          Stream.mapEffect((frame) => {
            const failure = Predicate.isObject(frame) ? classify?.(frame) : "invalid";
            if (failure === "invalid") return Effect.fail(invalid("[REDACTED]"));
            if (failure !== undefined) {
              return Effect.fail(error(failure, "Docker progress stream failed"));
            }
            return item(frame, "").pipe(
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
