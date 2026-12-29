import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as Ndjson from "effect/encoding/Ndjson";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { DockerParseError } from "./errors.ts";

/** Only the framing constructs this marker, never a JSON response body. */
export class ProgressFailure {
  readonly code: number | undefined;
  readonly detail: Redacted.Redacted<string> | undefined;

  constructor(code: number | undefined, detail: Redacted.Redacted<string> | undefined) {
    this.code = code;
    this.detail = detail;
  }
}

/** Docker writes one JSON message per line, including terminal errors after HTTP 200. */
export const progressFrames: StreamFraming = {
  mediaType: "application/json",
  stream: (open) =>
    Stream.unwrap(
      Effect.map(open, ({ body, item, invalid, error }) => {
        // Build the failure-envelope check once per opened stream, so plain
        // REST operations need not bundle Effect Schema. Check it even in
        // lenient mode and pass the original record to the generated schema.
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
        return body.pipe(
          Stream.pipeThroughChannelOrFail(
            Ndjson.decode({ ignoreEmptyLines: true, maxLineBytes: DEFAULT_MAX_MESSAGE_BYTES }),
          ),
          // Neither malformed lines nor schema failures should expose build
          // logs or registry responses in their error bodies.
          Stream.catchIf(Ndjson.isNdjsonError, () => Stream.fail(invalid("[REDACTED]"))),
          Stream.mapEffect((frame) => {
            if (!isProgressEnvelope(frame)) return Effect.fail(invalid("[REDACTED]"));
            if (frame.errorDetail !== undefined || frame.error) {
              const detail = frame.errorDetail?.message ?? frame.error;
              return Effect.fail(
                error(
                  new ProgressFailure(
                    frame.errorDetail?.code,
                    detail === undefined ? undefined : Redacted.make(detail),
                  ),
                  "Docker progress stream failed",
                ),
              );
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
};
