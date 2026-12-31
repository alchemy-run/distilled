/**
 * OpenAI SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core so generated operations
 * import everything from one place, and names the framing of OpenAI's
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

/** A chunk `{ error: { message, ... } }`: chat completions report a failure this way. */
const reportsError = (json: unknown): boolean =>
  typeof json === "object" &&
  json !== null &&
  "error" in json &&
  typeof json.error === "object" &&
  json.error !== null;

const failingOnError = (framing: StreamFraming): StreamFraming => ({
  ...framing,
  stream: (open) =>
    framing.stream(
      Effect.map(open, (framed): FramedBody<any> => ({
        ...framed,
        item: (json, text) =>
          reportsError(json) ? Effect.fail(framed.error(json, text)) : framed.item(json, text),
      })),
    ),
});

/**
 * The framing of OpenAI's Server-Sent Events: each event's `data` is one
 * frame. The stream ends at `[DONE]`, which only some endpoints send, or
 * where the server closes it. An `error` event and a `{ error }` chunk fail
 * the stream, as in OpenAI's own SDKs.
 */
export const sse = /*@__PURE__*/ failingOnError(
  /*@__PURE__*/ makeSse({ done: "[DONE]", error: ["error"] }),
);

/**
 * The framing of an agent session's events. A failure is one of the session's
 * events (`error`, `agent.session.turn.failed`) and does not end the stream,
 * so it is a frame like the others, as in OpenAI's own SDKs.
 */
export const agentSse = /*@__PURE__*/ makeSse({ done: "[DONE]" });
