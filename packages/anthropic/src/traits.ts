/**
 * Anthropic SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core so generated operations
 * import everything from one place. The Claude Platform API is plain REST
 * JSON with no success envelope, so there are no provider-specific traits.
 */
export {
  Body,
  Header,
  Query,
  DeepObject,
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

// REST protocol traits (sensitive strings, bare-payload responses).
export {
  BinaryResponse,
  SensitiveValue,
  RawResponse,
  RawResponseRoot,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
} from "@distilled.cloud/core/protocol-rest";

import { make as makeSse } from "@distilled.cloud/core/sse";

/**
 * The framing of Anthropic's Server-Sent Events: each event's `data` is one
 * frame. `ping` and events with no name carry none, and an `error` event
 * fails the stream with its `error.type` as the code, as the official SDK's
 * `Stream.fromSSEResponse` reads them.
 */
export const sse = /*@__PURE__*/ makeSse({ ignore: ["ping", "message"], error: ["error"] });
