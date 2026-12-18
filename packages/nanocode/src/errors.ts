import * as Category from "@distilled.cloud/core/category";
import { HTTP_STATUS_MAP, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as S from "effect/Schema";

export {
  Conflict,
  Forbidden,
  NotFound,
  ServiceUnavailable,
  Unauthorized,
} from "@distilled.cloud/core/errors";
export class NanocodeProtocolError extends S.TaggedError<NanocodeProtocolError>()(
  "NanocodeProtocolError",
  { cause: S.Unknown },
) {}
export class NanocodeParseError extends S.TaggedError<NanocodeParseError>()("NanocodeParseError", {
  cause: S.Unknown,
  body: S.Unknown,
}).pipe(Category.withParseError) {}
export class UnknownNanocodeError extends S.TaggedError<UnknownNanocodeError>()(
  "UnknownNanocodeError",
  UnknownErrorFields,
) {}
type StatusError = InstanceType<(typeof HTTP_STATUS_MAP)[keyof typeof HTTP_STATUS_MAP]>;
export type NanocodeOpError =
  | NanocodeProtocolError
  | NanocodeParseError
  | UnknownNanocodeError
  | StatusError;
export const serviceError = (status: number, body: string, headers?: Record<string, string>) => {
  const ErrorClass = HTTP_STATUS_MAP[status as keyof typeof HTTP_STATUS_MAP];
  return ErrorClass
    ? new ErrorClass({ message: body, body, headers })
    : new UnknownNanocodeError({ status, message: body, body });
};
export const protocolError = (cause: unknown) => new NanocodeProtocolError({ cause });
export const parseError = (cause: unknown, body?: unknown) =>
  new NanocodeParseError({ cause, body });
