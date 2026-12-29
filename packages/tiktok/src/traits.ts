/**
 * TikTok SDK trait surface: core's protocol traits re-exported so the
 * generated operations import from one place.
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

export {
  BinaryResponse,
  BinaryStream,
  RawBody,
  SensitiveValue,
  RawResponse,
  RawResponseRoot,
  binaryResponseSymbol,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
} from "@distilled.cloud/core/protocol-rest";
