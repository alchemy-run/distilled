/**
 * X Ads SDK trait surface: core's protocol traits re-exported so generated
 * operations import from one place.
 */
export {
  Body,
  Header,
  Query,
  QueryParams,
  Label,
  Http,
  ResponseCode,
  HttpBody,
  CommaDelimited,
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
  commaDelimitedSymbol,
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
  BinaryStream,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
  binaryResponseSymbol,
} from "@distilled.cloud/core/protocol-rest";
