/**
 * TikTok Open API v2 error types -- hand-written.
 *
 * Every Open API v2 JSON response carries an `error` object:
 *
 *     { "data": { ... }, "error": { "code": "ok", "message": "", "log_id": "..." } }
 *
 * Even on HTTP 200, a non-"ok" `error.code` indicates failure (for example
 * `unaudited_client_can_only_post_to_private_accounts`,
 * `spam_risk_too_many_posts`, `reached_active_user_cap`,
 * `url_ownership_unverified`, `access_token_invalid`, `scope_not_authorized`,
 * `rate_limit_exceeded`). The protocol inspects `error.code` on both 2xx and
 * non-2xx responses and maps documented codes onto the typed classes below,
 * core's retryable status classes (`TooManyRequests` for `rate_limit_exceeded`,
 * `InternalServerError` for `internal_error`, `BadRequest` for
 * `invalid_param`/`invalid_params`), or {@link TiktokApiError} for any other
 * non-"ok" code.
 *
 * OAuth endpoints (`/v2/oauth/token/`, `/v2/oauth/revoke/`) return
 * `{ "error": "...", "error_description": "...", "log_id": "..." }` on failure,
 * which maps to `InternalServerError` (`server_error`), `ServiceUnavailable`
 * (`temporarily_unavailable`), or {@link TiktokOAuthError}.
 */
export {
  BadGateway,
  BadRequest,
  Conflict,
  ConfigError,
  Forbidden,
  GatewayTimeout,
  InternalServerError,
  Locked,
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

/** Shared fields carried by TikTok Open API v2 error envelope failures. */
export const TiktokErrorFields = {
  code: Schema.String,
  message: Schema.String,
  logId: /*@__PURE__*/ Schema.optional(Schema.String),
  status: Schema.Number,
} as const;

/** The access token is missing, invalid, or expired (`access_token_invalid`). */
export class AccessTokenInvalid
  extends /*@__PURE__*/ Schema.TaggedError<AccessTokenInvalid>()(
    "AccessTokenInvalid",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/** The user did not authorize a required scope (`scope_not_authorized`). */
export class ScopeNotAuthorized
  extends /*@__PURE__*/ Schema.TaggedError<ScopeNotAuthorized>()(
    "ScopeNotAuthorized",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/** Some requested fields require additional scopes (`scope_permission_missed`). */
export class ScopePermissionMissed
  extends /*@__PURE__*/ Schema.TaggedError<ScopePermissionMissed>()(
    "ScopePermissionMissed",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/** The app is not approved for the requested product (`client_not_authorized`). */
export class ClientNotAuthorized
  extends /*@__PURE__*/ Schema.TaggedError<ClientNotAuthorized>()(
    "ClientNotAuthorized",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/**
 * The app has not passed Content Posting API audit, so it can post only to
 * private accounts (`unaudited_client_can_only_post_to_private_accounts`).
 */
export class UnauditedClientCanOnlyPostToPrivateAccounts
  extends /*@__PURE__*/ Schema.TaggedError<UnauditedClientCanOnlyPostToPrivateAccounts>()(
    "UnauditedClientCanOnlyPostToPrivateAccounts",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/**
 * The domain or URL prefix of a `PULL_FROM_URL` media URL is not verified for
 * this app (`url_ownership_unverified`).
 */
export class UrlOwnershipUnverified
  extends /*@__PURE__*/ Schema.TaggedError<UrlOwnershipUnverified>()(
    "UrlOwnershipUnverified",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/**
 * `privacy_level` is missing or not among the options returned by Query
 * Creator Info (`privacy_level_option_mismatch`).
 */
export class PrivacyLevelOptionMismatch
  extends /*@__PURE__*/ Schema.TaggedError<PrivacyLevelOptionMismatch>()(
    "PrivacyLevelOptionMismatch",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** The user has reached the daily cap for API posts (`spam_risk_too_many_posts`). */
export class SpamRiskTooManyPosts
  extends /*@__PURE__*/ Schema.TaggedError<SpamRiskTooManyPosts>()(
    "SpamRiskTooManyPosts",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/**
 * The user has reached the cap of 5 pending draft uploads in 24 hours
 * (`spam_risk_too_many_pending_share`).
 */
export class SpamRiskTooManyPendingShare
  extends /*@__PURE__*/ Schema.TaggedError<SpamRiskTooManyPendingShare>()(
    "SpamRiskTooManyPendingShare",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** The user is banned from making new posts (`spam_risk_user_banned_from_posting`). */
export class SpamRiskUserBannedFromPosting
  extends /*@__PURE__*/ Schema.TaggedError<SpamRiskUserBannedFromPosting>()(
    "SpamRiskUserBannedFromPosting",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/** The app has reached its daily quota of active publishing users (`reached_active_user_cap`). */
export class ReachedActiveUserCap
  extends /*@__PURE__*/ Schema.TaggedError<ReachedActiveUserCap>()(
    "ReachedActiveUserCap",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** The user's TikTok app version does not support `MEDIA_UPLOAD` (`app_version_check_failed`). */
export class AppVersionCheckFailed
  extends /*@__PURE__*/ Schema.TaggedError<AppVersionCheckFailed>()(
    "AppVersionCheckFailed",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** The given `publish_id` does not exist (`invalid_publish_id`). */
export class InvalidPublishId
  extends /*@__PURE__*/ Schema.TaggedError<InvalidPublishId>()(
    "InvalidPublishId",
    TiktokErrorFields,
  ).pipe(Category.withNotFoundError) {}

/**
 * The access token is not authorized for the given `publish_id`
 * (`token_not_authorized_for_specified_publish_id`).
 */
export class TokenNotAuthorizedForSpecifiedPublishId
  extends /*@__PURE__*/ Schema.TaggedError<TokenNotAuthorizedForSpecifiedPublishId>()(
    "TokenNotAuthorizedForSpecifiedPublishId",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/** The publish task is already in a final state (`publish_not_cancellable`). */
export class PublishNotCancellable
  extends /*@__PURE__*/ Schema.TaggedError<PublishNotCancellable>()(
    "PublishNotCancellable",
    TiktokErrorFields,
  ).pipe(Category.withConflictError) {}

/** The uploaded file does not meet API specifications (`invalid_file_upload`). */
export class InvalidFileUpload
  extends /*@__PURE__*/ Schema.TaggedError<InvalidFileUpload>()(
    "InvalidFileUpload",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** The media file format is not supported (`file_format_check_failed`). */
export class FileFormatCheckFailed
  extends /*@__PURE__*/ Schema.TaggedError<FileFormatCheckFailed>()(
    "FileFormatCheckFailed",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** The picture dimensions are not supported (`picture_size_check_failed`). */
export class PictureSizeCheckFailed
  extends /*@__PURE__*/ Schema.TaggedError<PictureSizeCheckFailed>()(
    "PictureSizeCheckFailed",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** TikTok could not download the video from the supplied URL (`video_pull_failed`). */
export class VideoPullFailed
  extends /*@__PURE__*/ Schema.TaggedError<VideoPullFailed>()(
    "VideoPullFailed",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** TikTok could not download the photo from the supplied URL (`photo_pull_failed`). */
export class PhotoPullFailed
  extends /*@__PURE__*/ Schema.TaggedError<PhotoPullFailed>()(
    "PhotoPullFailed",
    TiktokErrorFields,
  ).pipe(Category.withBadRequestError) {}

/** The authorized user may not act on this post (`permission_denied`). */
export class PermissionDenied
  extends /*@__PURE__*/ Schema.TaggedError<PermissionDenied>()(
    "PermissionDenied",
    TiktokErrorFields,
  ).pipe(Category.withAuthError) {}

/** The post is missing, deleted, or unavailable (`post_not_found`). */
export class PostNotFound
  extends /*@__PURE__*/ Schema.TaggedError<PostNotFound>()("PostNotFound", TiktokErrorFields).pipe(
    Category.withNotFoundError,
  ) {}

/** The collab invitation's current state does not allow the action (`state_conflict`). */
export class StateConflict
  extends /*@__PURE__*/ Schema.TaggedError<StateConflict>()(
    "StateConflict",
    TiktokErrorFields,
  ).pipe(Category.withConflictError) {}

/**
 * Any other non-"ok" `error.code` returned in a TikTok Open API v2 error
 * envelope (`{ error: { code, message, log_id } }`).
 */
export class TiktokApiError
  extends /*@__PURE__*/ Schema.TaggedError<TiktokApiError>()("TiktokApiError", TiktokErrorFields) {}

/**
 * An error returned by the TikTok OAuth 2.0 endpoints (`/v2/oauth/token/`,
 * `/v2/oauth/revoke/`) in the `{ error, error_description, log_id }` envelope.
 */
export class TiktokOAuthError
  extends /*@__PURE__*/ Schema.TaggedError<TiktokOAuthError>()("TiktokOAuthError", {
    error: Schema.String,
    errorDescription: /*@__PURE__*/ Schema.optional(Schema.String),
    logId: /*@__PURE__*/ Schema.optional(Schema.String),
    message: Schema.String,
    status: Schema.Number,
  }) {}

/**
 * Raised by the credentials layer when an OAuth token refresh or
 * client-credentials exchange fails at run time.
 */
export class TokenRequestFailed
  extends /*@__PURE__*/ Schema.TaggedError<TokenRequestFailed>()("TokenRequestFailed", {
    message: Schema.String,
    status: /*@__PURE__*/ Schema.optional(Schema.Number),
    error: /*@__PURE__*/ Schema.optional(Schema.String),
    logId: /*@__PURE__*/ Schema.optional(Schema.String),
  }) {}

/**
 * A non-2xx, non-5xx HTTP response that neither the operation nor the core
 * status map covers.
 */
export class UnknownTiktokError
  extends /*@__PURE__*/ Schema.TaggedError<UnknownTiktokError>()(
    "UnknownTiktokError",
    UnknownErrorFields,
  ) {}

/** A 2xx response that does not match the operation's output schema. */
export class TiktokParseError
  extends /*@__PURE__*/ Schema.TaggedError<TiktokParseError>()("TiktokParseError", {
    body: Schema.Unknown,
    cause: Schema.Unknown,
  }).pipe(Category.withParseError) {}

/**
 * The errors declared on the TikTok service: any operation can return them,
 * and every generated operation lists them as its `serviceErrors`.
 */
export const TiktokServiceErrors = API_ERRORS;
export type TiktokServiceError = InstanceType<(typeof TiktokServiceErrors)[number]>;
