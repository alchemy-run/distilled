import * as Category from "@distilled.cloud/core/category";
import {
  HTTP_STATUS_MAP,
  ResponseErrorFields,
  UnknownErrorFields,
} from "@distilled.cloud/core/errors";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import * as Schema from "effect/Schema";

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
const conflictFields = { message: S.String, ...ResponseErrorFields };
/** Resubmit the same request ID to the current session owner. */
export class RunnerLeaseMoved extends S.TaggedError<RunnerLeaseMoved>()(
  "RunnerLeaseMoved",
  conflictFields,
).pipe(Category.withConflictError) {}
/** No active turn can accept the steering message. It can be submitted as a new turn. */
export class SteeringUnavailable extends S.TaggedError<SteeringUnavailable>()(
  "SteeringUnavailable",
  conflictFields,
).pipe(Category.withConflictError) {}
const parseBody = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));
type StatusError = InstanceType<(typeof HTTP_STATUS_MAP)[keyof typeof HTTP_STATUS_MAP]>;
export type NanocodeOpError =
  | NanocodeProtocolError
  | NanocodeParseError
  | UnknownNanocodeError
  | RunnerLeaseMoved
  | SteeringUnavailable
  | StatusError;
export const serviceError = (status: number, body: string, headers?: Record<string, string>) => {
  const parsed = parseBody(body);
  const data = parsed._tag === "Some" ? parsed.value : body;
  if (status === 409 && typeof data === "object" && data !== null) {
    const message = "error" in data && typeof data.error === "string" ? data.error : body;
    if (
      ("code" in data && data.code === "lease_moved") ||
      message === "runner lease moved; retry request"
    )
      return new RunnerLeaseMoved({ message, body: data, headers });
    if (message === "no running turn takes steering; submit the message as a turn")
      return new SteeringUnavailable({ message, body: data, headers });
  }
  const ErrorClass = HTTP_STATUS_MAP[status as keyof typeof HTTP_STATUS_MAP];
  return ErrorClass
    ? new ErrorClass({ message: body, body: data, headers })
    : new UnknownNanocodeError({ status, message: body, body: data });
};
export const protocolError = (cause: unknown) => new NanocodeProtocolError({ cause });
export const parseError = (cause: unknown, body?: unknown) =>
  new NanocodeParseError({ cause, body });
