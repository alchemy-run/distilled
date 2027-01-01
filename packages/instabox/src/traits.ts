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

import { make } from "@distilled.cloud/core/sse";

/** `execCommand` ends on `exit` or `error`; `watchMachineDesktop` on `end`, which has no data. */
export const sse = /*@__PURE__*/ make({
  envelope: true,
  last: ["exit"],
  error: ["error"],
  ignore: ["end"],
});
