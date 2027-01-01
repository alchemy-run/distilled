/**
 * GCP SDK trait surface -- hand-written.
 *
 * Re-exports the generic protocol traits from core (so generated services
 * import everything from one place) and extends the `Http` trait with the
 * per-service base URL: every Google service has its own `rootUrl` +
 * `servicePath` (from its discovery document), which `scripts/generate.ts`
 * bakes into each operation's `T.Http({ ... baseUrl })` pipe.
 */

import { httpSymbol, makeAnnotation, type HttpTrait } from "@distilled.cloud/core/trait";

export {
  BigIntString,
  Body,
  Header,
  Query,
  Label,
  HttpBody,
  applyErrorMatchers,
  getErrorMatchers,
  makeAnnotation,
  type ErrorMatcher,
  type HttpTrait,
  bodySymbol,
  headerSymbol,
  querySymbol,
  labelSymbol,
  httpSymbol,
  httpBodySymbol,
  errorMatchersSymbol,
} from "@distilled.cloud/core/trait";
export {
  BinaryResponse,
  RawResponse,
  RawResponseRoot,
  SensitiveValue,
  sensitiveValueSymbol,
} from "@distilled.cloud/core/protocol-rest";
export { jsonArray } from "@distilled.cloud/core/json-array";

/**
 * Core `HttpTrait` plus the service base URL from the discovery document.
 *
 * `baseUrl` is `rootUrl + servicePath` (always ends with `/`); the
 * operation's `uri` is the discovery method `path` (no leading slash,
 * possibly containing RFC 6570 reserved-expansion `{+param}` tokens) and is
 * appended verbatim by the protocol.
 */
export interface GcpHttpTrait extends HttpTrait {
  readonly baseUrl: string;
  /** Where a method that takes a file sends it (its discovery `mediaUpload`). */
  readonly media?: GcpMediaUpload;
  /** The operation returns the resource's bytes (`alt=media`). */
  readonly download?: boolean;
}

/**
 * A discovery method's `mediaUpload`: `root` is the document's `rootUrl`,
 * `path` its `protocols.simple.path` without the leading `/` (it may carry
 * the method's `{param}` tokens), and `resumable` whether the method also
 * declares `protocols.resumable`.
 */
export interface GcpMediaUpload {
  readonly root: string;
  readonly path: string;
  readonly resumable: boolean;
}

/** Operation-level HTTP binding carrying the GCP per-service base URL. */
export const Http = (trait: GcpHttpTrait) => makeAnnotation(httpSymbol, trait);

export const mediaSymbol = /*@__PURE__*/ Symbol.for("@distilled.cloud/gcp/media");
/** Marks the input member that holds the file of a media upload. */
export const Media = () => makeAnnotation(mediaSymbol, true);

export const mediaContentTypeSymbol = /*@__PURE__*/ Symbol.for(
  "@distilled.cloud/gcp/media-content-type",
);
/** Marks the input member that holds the content type of a media upload's file. */
export const MediaContentType = () => makeAnnotation(mediaContentTypeSymbol, true);
