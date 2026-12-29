/**
 * Expo Push errors -- hand-written.
 *
 * A request Expo refuses as a whole answers a 4xx or 5xx with
 * `{ "errors": [{ "code", "message", "type", "isTransient", "requestId",
 * ... }] }` (https://docs.expo.dev/push-notifications/sending-notifications/#request-errors,
 * and the live answers quoted below). The protocol reads the first entry
 * (src/protocol.ts). A message Expo refuses inside an accepted request is
 * not a failure: its push ticket or push receipt has `status: "error"` and
 * a `details.error` code.
 */
export {
  API_ERRORS,
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
  DEFAULT_ERRORS,
  Forbidden,
  GatewayTimeout,
  HTTP_STATUS_MAP,
  InternalServerError,
  Locked,
  NotFound,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnprocessableEntity,
} from "@distilled.cloud/core/errors";
export type { DefaultErrors } from "@distilled.cloud/core/errors";

import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers } from "@distilled.cloud/core/trait";

/**
 * Expo refused the request body (`VALIDATION_ERROR`, HTTP 400): a message
 * without `to`, an unknown `priority`, more than 100 messages. Live, 101
 * messages to /send answered 400 `{ "errors": [{ "code": "VALIDATION_ERROR",
 * "message": "Must correct one of the following issues: [... \"$\": Must
 * contain at most 100 element(s)]", ... }] }`.
 */
export class ValidationError
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<ValidationError>()("ValidationError", {
      message: Schema.String,
      requestId: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withBadRequestError),
    [{ status: 400, body: { "/errors/0/code": "VALIDATION_ERROR" } }],
  ) {}

/**
 * Expo refused the access token (`AUTHENTICATION_ERROR`, HTTP 401). Live, a
 * request with `Authorization: Bearer nope` answered 401 `{ "errors": [{
 * "code": "AUTHENTICATION_ERROR", "message": "The bearer token is invalid.",
 * ... }] }`.
 */
export class AuthenticationError
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<AuthenticationError>()("AuthenticationError", {
      message: Schema.String,
      requestId: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withAuthError),
    [{ status: 401, body: { "/errors/0/code": "AUTHENTICATION_ERROR" } }],
  ) {}

/**
 * The project has enhanced push security on and the request sent no valid
 * access token (`UNAUTHORIZED`): "Any requests sent without a valid access
 * token after you enable push security will result in an error with code:
 * `UNAUTHORIZED`" (https://docs.expo.dev/push-notifications/sending-notifications/#additional-security).
 * Set `EXPO_TOKEN` or pass `accessToken` to `credentials`.
 */
export class AccessTokenRequired
  extends /*@__PURE__*/ applyErrorMatchers(
    /*@__PURE__*/ Schema.TaggedError<AccessTokenRequired>()("AccessTokenRequired", {
      message: Schema.String,
      requestId: /*@__PURE__*/ Schema.optional(Schema.String),
    }).pipe(Category.withAuthError),
    [{ body: { "/errors/0/code": "UNAUTHORIZED" } }],
  ) {}

/** Unknown Expo Push error -- returned when nothing else matches the failure. */
export class UnknownExpoPushError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownExpoPushError>()(
    "UnknownExpoPushError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class ExpoPushParseError
  extends /*@__PURE__*/ Schema.TaggedError<ExpoPushParseError>()("ExpoPushParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the Expo Push service: any operation can return
 * them, and every generated operation lists them as its `serviceErrors`.
 * Core's status classes (401, 403, 404, 429, the 5xx ...) and the request
 * errors above. A `TOO_MANY_REQUESTS` (more than 600 notifications a second
 * for one project) answers 429, which is core's `TooManyRequests`; Expo's
 * Node client retries on that status (expo/expo-server-sdk-node
 * src/ExpoClient.ts), and so does the default retry policy.
 */
export const ExpoPushServiceErrors = [
  ...API_ERRORS,
  ValidationError,
  AuthenticationError,
  AccessTokenRequired,
] as const;
export type ExpoPushServiceError = InstanceType<(typeof ExpoPushServiceErrors)[number]>;
