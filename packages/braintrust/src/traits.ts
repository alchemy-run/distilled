/**
 * Braintrust SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core plus REST-protocol traits.
 */
export {
  Body,
  Header,
  Query,
  Label,
  Http,
  ResponseCode,
  HttpBody,
  FormDataFile,
  KeyDictionary,
  UnionCases,
  applyErrorMatchers,
  getErrorMatchers,
  type HttpTrait,
  type ErrorMatcher,
  bodySymbol,
  headerSymbol,
  querySymbol,
  labelSymbol,
  httpSymbol,
  responseCodeSymbol,
  httpBodySymbol,
  formDataFileSymbol,
  keyDictionarySymbol,
  unionCasesSymbol,
  errorMatchersSymbol,
} from "@distilled.cloud/core/trait";

export {
  SensitiveValue,
  RawResponse,
  RawResponseRoot,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
} from "@distilled.cloud/core/protocol-rest";

import type { StreamFraming } from "@distilled.cloud/core/protocol-rest";
import { make as makeSse } from "@distilled.cloud/core/sse";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

/** The end of the last complete event in `text` (after its blank line), or 0. */
const lastEventEnd = (text: string): number =>
  Math.max(
    text.lastIndexOf("\n\n") === -1 ? 0 : text.lastIndexOf("\n\n") + 2,
    text.lastIndexOf("\r\n\r\n") === -1 ? 0 : text.lastIndexOf("\r\n\r\n") + 4,
  );

/**
 * `json_delta` data is a fragment of the function's JSON result (`{"answer":`
 * from a model's structured output), which the official client concatenates
 * as text. Core's SSE framing JSON-parses every event's data, so each
 * `json_delta` event's data is re-sent as a JSON string of its raw text.
 */
const quoteJsonDeltas = (text: string): string =>
  text
    .split(/(\r\n\r\n|\n\n)/)
    .map((block) => {
      const lines = block.split(/\r\n|\n/);
      const event = lines.find((line) => line.startsWith("event:"));
      if (event === undefined || event.slice("event:".length).trim() !== "json_delta") return block;
      const data = lines
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice("data:".length).replace(/^ /, ""))
        .join("\n");
      return [
        ...lines.filter((line) => !line.startsWith("data:")),
        `data: ${JSON.stringify(String(data))}`,
      ].join("\n");
    })
    .join("");

const events = /*@__PURE__*/ makeSse({
  envelope: true,
  ignore: ["start", "done"],
  error: ["error"],
});

/**
 * The framing of a streamed invoke (`createFunctionInvoke` with `stream:
 * true`): each event is one `{ event, data }`, with `data` a JSON string for
 * `text_delta`, `reasoning_delta` and `error`, the raw text of a fragment for
 * `json_delta`, and an object for `console` and `progress`. `start` and
 * `done` carry empty data and no frame, and an `error` event fails the
 * stream, as the unstreamed call fails (braintrust-sdk-javascript
 * `js/src/functions/stream.ts`).
 */
export const sse: StreamFraming = {
  // A plain call with `stream: true` reads the whole stream. `POST /v1/eval`
  // sends it with no `Content-Type` (observed 2026-12-19), so a body with
  // none that opens with an SSE field is read as one. An eval's stream ends
  // with a `summary` event whose data is the result the unstreamed call
  // returns, so that is the call's result; any other stream is `{ items }`.
  collect: (text, contentType) => {
    const collected = events.collect(
      quoteJsonDeltas(text),
      contentType === undefined && /^(event|data|id|retry):/.test(text)
        ? "text/event-stream"
        : contentType,
    );
    const items = (collected?.json as { readonly items?: ReadonlyArray<unknown> } | undefined)
      ?.items;
    const summary = items?.find(
      (item): item is { readonly event: string; readonly data: unknown } =>
        typeof item === "object" &&
        item !== null &&
        (item as { event?: unknown }).event === "summary",
    );
    return summary === undefined ? collected : { json: summary.data, nonJson: false };
  },
  stream: (open) =>
    events.stream(
      Effect.map(open, (framed) => ({
        ...framed,
        body: Stream.suspend(() => {
          let pending = "";
          return framed.body.pipe(
            Stream.decodeText(),
            Stream.map((chunk) => {
              pending += chunk;
              const end = lastEventEnd(pending);
              const complete = pending.slice(0, end);
              pending = pending.slice(end);
              return quoteJsonDeltas(complete);
            }),
            Stream.concat(Stream.suspend(() => Stream.make(quoteJsonDeltas(pending)))),
            Stream.encodeText,
          );
        }),
      })),
    ),
};
