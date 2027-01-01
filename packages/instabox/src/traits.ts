export {
  Body,
  Header,
  Query,
  Label,
  Http,
  ResponseCode,
  HttpBody,
  IdempotencyToken,
  FormDataFile,
  StringEncoded,
  KeyDictionary,
  UnionCases,
  applyErrorMatchers,
  getErrorMatchers,
} from "@distilled.cloud/core/trait";
export {
  SensitiveValue,
  BinaryResponse,
  RawResponse,
  RawResponseRoot,
} from "@distilled.cloud/core/protocol-rest";

import { make as makeSse } from "@distilled.cloud/core/sse";

/** The command's stdout/stderr chunks, exit result, or a terminal error event. */
export const execSse = /*@__PURE__*/ makeSse({ envelope: true, last: ["exit"], error: ["error"] });
export { desktopWatchSse } from "./watch-framing.ts";
