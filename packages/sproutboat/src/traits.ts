/**
 * Sproutboat SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core so generated operations
 * import everything from one place. Sproutboat is plain API-key REST JSON with no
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
 * The framing of `streamBuildEvents`: each Server-Sent Event is one
 * message, `{ event, data, id? }`, with `data` parsed from its JSON line.
 * The stream ends after the `done` or `error` event.
 */
export const sseEvents = /*@__PURE__*/ makeSse({ envelope: true, last: ["done", "error"] });
