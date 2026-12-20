/**
 * Expo Push SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core so generated operations
 * import everything from one place. Expo Push reads its failures from the `errors` array (src/protocol.ts).
 */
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
