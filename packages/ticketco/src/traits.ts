/**
 * TicketCo SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core (so generated operations
 * import everything from one place). TicketCo's JSON:API `{ data, meta,
 * links }` document is part of each output, so there are no
 * provider-specific traits; the REST-protocol traits come from
 * `core/protocol-rest`.
 */
export {
  Body,
  Header,
  IdempotencyToken,
  Query,
  CommaDelimited,
  DeepObject,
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
  commaDelimitedSymbol,
  deepObjectSymbol,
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
