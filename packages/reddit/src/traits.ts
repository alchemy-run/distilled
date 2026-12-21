/**
 * Reddit SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core (so generated operations
 * import everything from one place).
 */
export {
  Body,
  Header,
  Query,
  CommaDelimited,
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
  RawResponse,
  RawResponseRoot,
  BinaryResponse,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
  binaryResponseSymbol,
} from "@distilled.cloud/core/protocol-rest";
