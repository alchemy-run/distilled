/**
 * TiktokProtocol & TiktokPublicProtocol -- hand-written.
 *
 * JSON REST (plus `application/x-www-form-urlencoded` for OAuth endpoints and
 * binary streaming for download endpoints) against TikTok Open API v2
 * (`https://open.tiktokapis.com`).
 *
 * Every non-OAuth JSON endpoint returns `{ data, error: { code, message,
 * log_id } }`. TikTok frequently returns HTTP 200 with a non-"ok" `error.code`
 * (for example `reached_active_user_cap`, `spam_risk_too_many_posts`,
 * `spam_risk_user_banned_from_posting`, `unaudited_client_can_only_post_to_private_accounts`).
 * Both protocols inspect the JSON body even on HTTP 200 and fail with the
 * matching typed error from `./errors.ts` whenever:
 *
 *   1. `body.error` is an object with string `code !== "ok"`, or
 *   2. `body.error` is a non-empty string (OAuth `{ error, error_description, log_id }`).
 *
 * On a 2xx binary download response whose Content-Type is not JSON, the stream
 * is handed straight to core's REST decoder without buffering it into text.
 */

import {
  BadRequest,
  InternalServerError,
  ServiceUnavailable,
  TooManyRequests,
} from "@distilled.cloud/core/errors";
import type { DecodeArgs, ErrorOf, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import { getAnn, getProps, hasPropAnn } from "@distilled.cloud/core/protocol-http";
import {
  binaryResponseSymbol,
  restProtocolMethods,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { withResponseStatus } from "@distilled.cloud/core/response-status";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials, PublicBaseUrl, type ResolvedCredentials } from "./credentials.ts";
import {
  AccessTokenInvalid,
  AppVersionCheckFailed,
  ClientNotAuthorized,
  FileFormatCheckFailed,
  InvalidFileUpload,
  InvalidPublishId,
  PermissionDenied,
  PhotoPullFailed,
  PictureSizeCheckFailed,
  PostNotFound,
  PrivacyLevelOptionMismatch,
  PublishNotCancellable,
  ReachedActiveUserCap,
  ScopeNotAuthorized,
  ScopePermissionMissed,
  SpamRiskTooManyPendingShare,
  SpamRiskTooManyPosts,
  SpamRiskUserBannedFromPosting,
  StateConflict,
  TiktokApiError,
  TiktokOAuthError,
  TiktokParseError,
  TokenNotAuthorizedForSpecifiedPublishId,
  UnauditedClientCanOnlyPostToPrivateAccounts,
  UnknownTiktokError,
  UrlOwnershipUnverified,
  VideoPullFailed,
  type TiktokServiceError,
} from "./errors.ts";

/**
 * What every generated TikTok operation fails with besides its own errors:
 * core's service errors plus everything the authenticated or public protocol
 * (and credential token refresh) can raise.
 */
export type TiktokOpError =
  | TiktokServiceError
  | ErrorOf<typeof TiktokProtocol | typeof TiktokPublicProtocol>;

/** Context (requirements) shared by authenticated TikTok operations. */
export type TiktokOpContext = Credentials | HttpClient.HttpClient;

/** Context of unauthenticated OAuth operations (`createOAuthToken`, `revokeOAuthToken`). */
export type TiktokPublicOpContext = HttpClient.HttpClient;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Whether the operation output models a streaming binary response. */
const expectsBinary = (outputAst: AST.AST): boolean => {
  if (getAnn(outputAst, binaryResponseSymbol) === true) return true;
  return getProps(outputAst).some((prop) => hasPropAnn(prop, binaryResponseSymbol));
};

/** Extract `{ code, message }` from either TikTok's v2 or OAuth error body. */
const tiktokErrorEnvelope = (body: unknown): { code?: string; message?: string } | undefined => {
  if (!isRecord(body)) return undefined;
  if (isRecord(body.error)) {
    const code = typeof body.error.code === "string" ? body.error.code : undefined;
    const message =
      typeof body.error.message === "string" && body.error.message !== ""
        ? body.error.message
        : code;
    return code === undefined && message === undefined ? undefined : { code, message };
  }
  if (typeof body.error === "string" && body.error !== "") {
    const message =
      typeof body.error_description === "string" && body.error_description !== ""
        ? body.error_description
        : body.error;
    return { code: body.error, message };
  }
  return undefined;
};

interface TiktokErrorProps {
  readonly code: string;
  readonly message: string;
  readonly logId?: string;
  readonly status: number;
}

const mapTiktokCode = (code: string, props: TiktokErrorProps, body: Record<string, unknown>) => {
  switch (code) {
    case "rate_limit_exceeded":
      return new TooManyRequests({ message: props.message, body });
    case "internal_error":
      return new InternalServerError({ message: props.message, body });
    case "invalid_param":
    case "invalid_params":
      return new BadRequest({ message: props.message, body });
    case "access_token_invalid":
      return new AccessTokenInvalid(props);
    case "scope_not_authorized":
      return new ScopeNotAuthorized(props);
    case "scope_permission_missed":
      return new ScopePermissionMissed(props);
    case "client_not_authorized":
      return new ClientNotAuthorized(props);
    case "unaudited_client_can_only_post_to_private_accounts":
      return new UnauditedClientCanOnlyPostToPrivateAccounts(props);
    case "url_ownership_unverified":
      return new UrlOwnershipUnverified(props);
    case "privacy_level_option_mismatch":
      return new PrivacyLevelOptionMismatch(props);
    case "spam_risk_too_many_posts":
      return new SpamRiskTooManyPosts(props);
    case "spam_risk_too_many_pending_share":
      return new SpamRiskTooManyPendingShare(props);
    case "spam_risk_user_banned_from_posting":
      return new SpamRiskUserBannedFromPosting(props);
    case "reached_active_user_cap":
      return new ReachedActiveUserCap(props);
    case "app_version_check_failed":
      return new AppVersionCheckFailed(props);
    case "invalid_publish_id":
      return new InvalidPublishId(props);
    case "token_not_authorized_for_specified_publish_id":
      return new TokenNotAuthorizedForSpecifiedPublishId(props);
    case "publish_not_cancellable":
      return new PublishNotCancellable(props);
    case "invalid_file_upload":
      return new InvalidFileUpload(props);
    case "file_format_check_failed":
      return new FileFormatCheckFailed(props);
    case "picture_size_check_failed":
      return new PictureSizeCheckFailed(props);
    case "video_pull_failed":
      return new VideoPullFailed(props);
    case "photo_pull_failed":
      return new PhotoPullFailed(props);
    case "permission_denied":
      return new PermissionDenied(props);
    case "post_not_found":
      return new PostNotFound(props);
    case "state_conflict":
      return new StateConflict(props);
    default:
      return new TiktokApiError(props);
  }
};

const mapOAuthError = (
  error: string,
  description: string | undefined,
  logId: string | undefined,
  status: number,
  body: Record<string, unknown>,
) => {
  const message = description && description !== "" ? description : error;
  if (error === "server_error") {
    return new InternalServerError({ message, body });
  }
  if (error === "temporarily_unavailable") {
    return new ServiceUnavailable({ message, body });
  }
  return new TiktokOAuthError({
    error,
    ...(description !== undefined ? { errorDescription: description } : {}),
    ...(logId !== undefined ? { logId } : {}),
    message,
    status,
  });
};

/** Inspect parsed JSON for a TikTok v2 or OAuth failure envelope. */
const envelopeFailure = (json: unknown, status: number) => {
  if (!isRecord(json)) return undefined;
  if (isRecord(json.error) && typeof json.error.code === "string") {
    const code = json.error.code;
    if (code === "" || code === "ok") return undefined;
    const message =
      typeof json.error.message === "string" && json.error.message !== ""
        ? json.error.message
        : `TikTok API error: ${code}`;
    const logId = typeof json.error.log_id === "string" ? json.error.log_id : undefined;
    return withResponseStatus(
      mapTiktokCode(
        code,
        { code, message, ...(logId !== undefined ? { logId } : {}), status },
        json,
      ),
      status,
    );
  }
  if (typeof json.error === "string" && json.error !== "") {
    const description =
      typeof json.error_description === "string" ? json.error_description : undefined;
    const logId = typeof json.log_id === "string" ? json.log_id : undefined;
    return withResponseStatus(mapOAuthError(json.error, description, logId, status, json), status);
  }
  return undefined;
};

/** Replay `response` with `text` so core's REST decoder can read it again. */
const replay = (
  response: HttpClientResponse.HttpClientResponse,
  text: string,
): HttpClientResponse.HttpClientResponse =>
  HttpClientResponse.fromWeb(
    response.request,
    new Response(text === "" ? null : text, {
      status: response.status,
      headers: response.headers as Record<string, string>,
    }),
  );

const sharedFailures = {
  errorEnvelope: tiktokErrorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownTiktokError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new TiktokParseError({ body, cause }),
};

const wrapDecode =
  <E, R>(baseDecode: (args: DecodeArgs) => Effect.Effect<unknown, E, R>) =>
  (args: DecodeArgs) =>
    Effect.gen(function* () {
      const status = args.response.status;
      const contentType = (args.response.headers["content-type"] ?? "").toLowerCase();
      // Do not buffer 2xx binary downloads when the response is not JSON.
      if (
        status >= 200 &&
        status < 300 &&
        expectsBinary(args.outputAst) &&
        !contentType.includes("json")
      ) {
        return yield* baseDecode(args);
      }
      const text = yield* args.response.text;
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        json = undefined;
      }
      const failed = envelopeFailure(json, status);
      if (failed !== undefined) {
        return yield* failed;
      }
      return yield* baseDecode({ ...args, response: replay(args.response, text) });
    });

const authRest = /*@__PURE__*/ restProtocolMethods({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds: ResolvedCredentials) => creds.apiBaseUrl,
  headers: (creds: ResolvedCredentials) => ({
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
  }),
  ...sharedFailures,
});

const authMethods = {
  encode: authRest.encode,
  decode: wrapDecode(authRest.decode),
} satisfies Protocol<unknown, unknown>;

export const TiktokProtocol: ProtocolOf<typeof authMethods> = authMethods;

const publicRest = /*@__PURE__*/ restProtocolMethods({
  credentials: /*@__PURE__*/ Effect.map(PublicBaseUrl, (apiBaseUrl) => apiBaseUrl),
  baseUrl: (apiBaseUrl: string) => apiBaseUrl,
  headers: () => ({}),
  ...sharedFailures,
});

const publicMethods = {
  encode: publicRest.encode,
  decode: wrapDecode(publicRest.decode),
} satisfies Protocol<unknown, unknown>;

export const TiktokPublicProtocol: ProtocolOf<typeof publicMethods> = publicMethods;
