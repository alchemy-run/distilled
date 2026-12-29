/**
 * Agent37 SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core so generated operations
 * import everything from one place. Agent37 is plain API-key REST JSON with no
 * success envelope; the REST-protocol traits (SensitiveValue / RawResponse)
 * come from `core/protocol-rest`.
 */
export {
  Body,
  Header,
  IdempotencyToken,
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

// REST protocol traits (sensitive strings, bare-payload and binary responses).
export {
  SensitiveValue,
  BinaryResponse,
  RawResponse,
  RawResponseRoot,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
} from "@distilled.cloud/core/protocol-rest";

import { make as makeSse } from "@distilled.cloud/core/sse";

/**
 * The framing of a turn's Server-Sent Events (createResponse with `stream:
 * true`, streamResponse): each event is one `AgentStreamEvent`, `{ event,
 * data }`, and the stream ends after `response.completed` or
 * `response.failed`, where the server closes it.
 */
export const sse = /*@__PURE__*/ makeSse({
  envelope: true,
  last: ["response.completed", "response.failed"],
});
