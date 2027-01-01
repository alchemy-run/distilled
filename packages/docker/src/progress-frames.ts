import { ndjson } from "@distilled.cloud/core/ndjson";
import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import * as HttpClientError from "effect/http/HttpClientError";
import * as Predicate from "effect/Predicate";
import * as Stream from "effect/Stream";

/** The failure a progress line reports: `{ error, errorDetail: { code, message } }`. */
const failureOf = (line: unknown) => {
  if (!Predicate.isObject(line)) return undefined;
  const { error, errorDetail } = line as { error?: unknown; errorDetail?: unknown };
  const detail = (Predicate.isObject(errorDetail) ? errorDetail : {}) as {
    code?: unknown;
    message?: unknown;
  };
  const message = detail.message || error;
  return message || detail.code ? { code: detail.code, message } : undefined;
};

const isNoContent = (failure: unknown) =>
  HttpClientError.isHttpClientError(failure) &&
  failure.reason._tag === "EmptyBodyError" &&
  failure.reason.response.status === 204;

/** Docker answers 200 before the work is done, so a failed build, load or pull is a line of the body. */
export const progressFrames: StreamFraming = {
  mediaType: "application/json",
  stream: (open) =>
    ndjson.stream(
      Effect.map(open, (framed) => ({
        ...framed,
        body: Stream.catchIf(framed.body, isNoContent, () => Stream.empty),
        item: (json: unknown, text: string) => {
          const failure = failureOf(json);
          return failure === undefined
            ? framed.item(json, text)
            : Effect.fail(framed.error(failure, text));
        },
      })),
    ),
};
