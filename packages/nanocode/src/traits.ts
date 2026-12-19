export {
  BinaryResponse,
  RawResponse,
  RawResponseRoot,
  SensitiveValue,
  rawResponseRootSymbol,
  rawResponseSymbol,
  sensitiveValueSymbol,
} from "@distilled.cloud/core/protocol-rest";

export {
  Body,
  FormDataFile,
  Header,
  Http,
  HttpBody,
  KeyDictionary,
  Label,
  Query,
  ResponseCode,
  StringEncoded,
  UnionCases,
  applyErrorMatchers,
  bodySymbol,
  errorMatchersSymbol,
  formDataFileSymbol,
  getErrorMatchers,
  headerSymbol,
  httpBodySymbol,
  httpSymbol,
  keyDictionarySymbol,
  labelSymbol,
  querySymbol,
  responseCodeSymbol,
  stringEncodedSymbol,
  unionCasesSymbol,
  type ErrorMatcher,
  type HttpTrait,
} from "@distilled.cloud/core/trait";

import { make as makeSse } from "@distilled.cloud/core/sse";

/** An `error` event (`{ status, body, code? }`) fails the stream. */
export const sseEvents = /*@__PURE__*/ makeSse({ envelope: true, error: ["error"] });
