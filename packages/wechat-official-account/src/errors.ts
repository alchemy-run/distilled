/**
 * WeChat Official Account error types.
 *
 * WeChat answers a failed call with HTTP 200 and a non-zero `errcode` in the
 * body, `{ "errcode": 40001, "errmsg": "invalid credential, ..." }`. The
 * protocol reads it:
 *
 *   - the global error codes that mean the same on every API become core's
 *     shared classes, so one `catchTag` handles them across the SDK
 *     (https://developers.weixin.qq.com/doc/oplatform/developers/errCode/README.html):
 *       -1     "system error", "the system is busy, try again later"
 *                                                    -> ServiceUnavailable (retried)
 *       40001  "invalid credential, access_token is invalid or not latest"
 *       40014  "invalid access_token"
 *       41001  "access_token missing"
 *       42001  "access_token expired"               -> Unauthorized
 *       48001  "api unauthorized"
 *       48004  "api forbidden for irregularities"
 *       40164  "invalid ip, not in whitelist"
 *       61004  "access clientip is not registered"  -> Forbidden
 *       45011  "api minute-quota reach limit, must slower, retry next minute"
 *                                                    -> TooManyRequests (retried)
 *   - every other code is a {@link WeChatError}, with the code and `errmsg`.
 *     Each API page lists its own codes.
 */
export {
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
  Forbidden,
  GatewayTimeout,
  InternalServerError,
  NotFound,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  UnprocessableEntity,
  HTTP_STATUS_MAP,
  DEFAULT_ERRORS,
  API_ERRORS,
} from "@distilled.cloud/core/errors";
export type { DefaultErrors } from "@distilled.cloud/core/errors";

import * as Category from "@distilled.cloud/core/category";
import { API_ERRORS, UnknownErrorFields } from "@distilled.cloud/core/errors";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";

/**
 * A failed call: a non-zero `errcode` that is not one of the global codes the
 * protocol maps to core's classes. `code` is the `errcode`, `message` the
 * `errmsg` (which ends with the request's `rid`, for WeChat's diagnostic
 * tool).
 */
export class WeChatError
  extends /*@__PURE__*/ Schema.TaggedError<WeChatError>()("WeChatError", {
    code: Schema.Number,
    message: Schema.String,
    body: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }) {}

/**
 * Unknown WeChat error -- a non-2xx response with no `errcode` that nothing
 * else matched.
 */
export class UnknownWeChatError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownWeChatError>()(
    "UnknownWeChatError",
    UnknownErrorFields,
  ) {}

/** Schema parse error wrapper. */
export class WeChatParseError
  extends /*@__PURE__*/ Schema.TaggedError<WeChatParseError>()("WeChatParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The access token request (`POST /cgi-bin/stable_token`) the credentials
 * make with the AppID and AppSecret failed: `status` is the HTTP status, and
 * `code` the `errcode` WeChat answered with (40013 invalid AppID, 40125
 * invalid AppSecret, 40164 the caller's IP is not on the allowlist, ...).
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
    code: /*@__PURE__*/ Schema.optional(Schema.Number),
  }).pipe(Category.withAuthError) {}

/**
 * The errors declared on the WeChat service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`. Core's
 * status classes, and {@link WeChatError} for an `errcode` they do not cover.
 */
export const WeChatServiceErrors = [...API_ERRORS, WeChatError] as const;
export type WeChatServiceError = InstanceType<(typeof WeChatServiceErrors)[number]>;
