/**
 * OpenCode SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core (so generated operations
 * import everything from one place). OpenCode has no envelope of its own; the
 * REST-protocol traits (SensitiveValue / RawResponse) come from
 * `core/protocol-rest`.
 */
export {
  Body,
  Header,
  Query,
  DeepObject,
  QueryParams,
  Label,
  Http,
  ResponseCode,
  HttpBody,
  FormDataFile,
  StringEncoded,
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
  stringEncodedSymbol,
  keyDictionarySymbol,
  unionCasesSymbol,
  errorMatchersSymbol,
} from "@distilled.cloud/core/trait";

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
 * The framing of OpenCode's event streams (`subscribeEvent`, the session
 * log): each Server-Sent Event is one message, `{ id?, event, data }`, with
 * `data` parsed from its JSON line.
 */
export const sseEvents = /*@__PURE__*/ makeSse({ envelope: true });
