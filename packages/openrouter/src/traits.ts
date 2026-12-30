/**
 * OpenRouter SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core so generated operations
 * import everything from one place, and names the framing of OpenRouter's
 * streams.
 */
export {
  Body,
  Header,
  Query,
  QueryParams,
  DeepObject,
  Label,
  Http,
  ResponseCode,
  StringEncoded,
  HttpBody,
  FormDataFile,
  KeyDictionary,
  IdempotencyToken,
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
  stringEncodedSymbol,
  httpBodySymbol,
  formDataFileSymbol,
  keyDictionarySymbol,
  unionCasesSymbol,
  errorMatchersSymbol,
} from "@distilled.cloud/core/trait";

// REST protocol traits (sensitive strings, bare-payload and binary responses).
export {
  BinaryResponse,
  SensitiveValue,
  RawResponse,
  RawResponseRoot,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
} from "@distilled.cloud/core/protocol-rest";

import type { FramedBody, StreamFraming } from "@distilled.cloud/core/protocol-rest";
import { make as makeSse } from "@distilled.cloud/core/sse";
import * as Effect from "effect/Effect";

/**
 * A frame that reports a failure: `{ error: { code, message } }` in a chat
 * chunk or an image event, `{ type: "error", ... }` in the Messages and
 * Responses streams.
 */
const reportsError = (json: unknown): boolean =>
  typeof json === "object" &&
  json !== null &&
  (("error" in json && typeof json.error === "object" && json.error !== null) ||
    ("type" in json && json.type === "error"));

const events = /*@__PURE__*/ makeSse({ done: "[DONE]" });

/**
 * The framing of OpenRouter's Server-Sent Events: each event's `data` is one
 * frame, the `: OPENROUTER PROCESSING` comments carry none, and the stream
 * ends at `[DONE]`, or where the server closes it. A frame that reports a
 * failure fails the stream; the frame is the error's `body`.
 */
export const sse: StreamFraming = {
  ...events,
  stream: (open) =>
    events.stream(
      Effect.map(open, (framed): FramedBody<any> => ({
        ...framed,
        item: (json, text) =>
          reportsError(json) ? Effect.fail(framed.error(json, text)) : framed.item(json, text),
      })),
    ),
};
