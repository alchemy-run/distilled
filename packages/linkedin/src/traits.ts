/**
 * LinkedIn SDK trait surface -- hand-written.
 *
 * Re-exports core's protocol traits so the generated operations import from
 * one place, plus {@link RestliMethod}: the `X-RestLi-Method` header a
 * Rest.li method other than a plain get, create, update or delete sends.
 */

import { makeAnnotation } from "@distilled.cloud/core/trait";

export {
  Body,
  Header,
  Query,
  QueryParams,
  Label,
  Http,
  ResponseCode,
  HttpBody,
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
  keyDictionarySymbol,
  unionCasesSymbol,
  errorMatchersSymbol,
} from "@distilled.cloud/core/trait";

export {
  SensitiveValue,
  RawResponse,
  RawResponseRoot,
  sensitiveValueSymbol,
  rawResponseSymbol,
  rawResponseRootSymbol,
} from "@distilled.cloud/core/protocol-rest";

export const restliMethodSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/linkedin/restli-method",
);

/**
 * The Rest.li method of an operation, stamped on its input schema and sent
 * as `X-RestLi-Method` (`PARTIAL_UPDATE`, `BATCH_GET`, `BATCH_CREATE`, ...).
 * Rest.li tells these methods from a plain one by the header: a POST on an
 * entity without it is not a partial update.
 */
export const RestliMethod = (method: string) => makeAnnotation(restliMethodSymbol, method);
