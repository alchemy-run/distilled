/**
 * Cloudflare credentials -- hand-written.
 *
 * API-compatible port of the distilled repo's cloudflare credentials module:
 * the `Credentials` service holds an *effect* that resolves the current
 * credentials (apiToken / apiKey+email / OAuth with refresh) on every
 * request, so rotating or refreshing tokens Just Works. The protocol
 * resolves it per request and formats the auth headers via
 * {@link formatHeaders}.
 */

import * as Config from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.cloudflare.com/client/v4";

const CREDENTIAL_REFRESH_WINDOW_MS = 5 * 60 * 1000;

export interface ApiTokenConfig {
  readonly apiToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  /**
   * The account the credentials act on, for APIs addressed by account
   * rather than by an `accountId` parameter (R2's S3 endpoint). Read from
   * `CLOUDFLARE_ACCOUNT_ID` by `fromEnv`.
   */
  readonly accountId?: string;
}

export interface ApiKeyConfig {
  readonly apiKey: Redacted.Redacted<string>;
  readonly email: string;
  readonly apiBaseUrl?: string;
  /**
   * The account the credentials act on, for APIs addressed by account
   * rather than by an `accountId` parameter (R2's S3 endpoint). Read from
   * `CLOUDFLARE_ACCOUNT_ID` by `fromEnv`.
   */
  readonly accountId?: string;
}

export interface OAuthConfig {
  readonly accessToken: Redacted.Redacted<string>;
  readonly refreshToken?: Redacted.Redacted<string>;
  readonly expiresAt?: number;
}

export interface OAuthProvider {
  readonly load: Effect.Effect<OAuthConfig, unknown>;
  readonly refresh: (credentials: OAuthConfig) => Effect.Effect<OAuthConfig, unknown>;
  readonly apiBaseUrl?: string;
  /**
   * The account the credentials act on, for APIs addressed by account
   * rather than by an `accountId` parameter (R2's S3 endpoint). Read from
   * `CLOUDFLARE_ACCOUNT_ID` by `fromEnv`.
   */
  readonly accountId?: string;
}

export interface ApiTokenCredentials {
  readonly type: "apiToken";
  readonly apiToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly accountId?: string;
}

export interface ApiKeyCredentials {
  readonly type: "apiKey";
  readonly apiKey: Redacted.Redacted<string>;
  readonly email: string;
  readonly apiBaseUrl: string;
  readonly accountId?: string;
}

export interface OAuthCredentials {
  readonly type: "oauth";
  readonly accessToken: Redacted.Redacted<string>;
  readonly refreshToken: Redacted.Redacted<string> | undefined;
  readonly expiresAt?: number;
  readonly apiBaseUrl: string;
  readonly accountId?: string;
}

export type ResolvedCredentials = ApiTokenCredentials | ApiKeyCredentials | OAuthCredentials;

export class OAuthRefreshError
  extends /*@__PURE__*/ Data.TaggedError("CloudflareOAuthRefreshError")<{
    message: string;
    cause?: unknown;
  }> {}

export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<ResolvedCredentials, OAuthRefreshError>
  >()("CloudflareCredentials") {}

/** What resolving the credentials can fail with: declared on {@link Credentials}. */
export type CredentialsError = Effect.Error<(typeof Credentials)["Service"]>;

const resolveApiBaseUrl = (apiBaseUrl?: string): string => apiBaseUrl ?? DEFAULT_API_BASE_URL;

export const apiTokenCredentials = (config: ApiTokenConfig): ApiTokenCredentials => ({
  type: "apiToken",
  apiToken: config.apiToken,
  apiBaseUrl: resolveApiBaseUrl(config.apiBaseUrl),
  ...(config.accountId === undefined ? {} : { accountId: config.accountId }),
});

export const apiKeyCredentials = (config: ApiKeyConfig): ApiKeyCredentials => ({
  type: "apiKey",
  apiKey: config.apiKey,
  email: config.email,
  apiBaseUrl: resolveApiBaseUrl(config.apiBaseUrl),
  ...(config.accountId === undefined ? {} : { accountId: config.accountId }),
});

export const oauthCredentials = (
  config: OAuthConfig,
  apiBaseUrl?: string,
  accountId?: string,
): OAuthCredentials => ({
  type: "oauth",
  accessToken: config.accessToken,
  refreshToken: config.refreshToken,
  expiresAt: config.expiresAt,
  apiBaseUrl: resolveApiBaseUrl(apiBaseUrl),
  ...(accountId === undefined ? {} : { accountId }),
});

const getRefreshAt = (credentials: ResolvedCredentials): number => {
  if (credentials.type !== "oauth" || credentials.expiresAt === undefined) {
    return Number.POSITIVE_INFINITY;
  }
  return credentials.expiresAt <= Date.now() + CREDENTIAL_REFRESH_WINDOW_MS
    ? credentials.expiresAt
    : credentials.expiresAt - CREDENTIAL_REFRESH_WINDOW_MS;
};

const isExpired = (expiresAt?: number): boolean =>
  expiresAt !== undefined && Date.now() >= expiresAt - CREDENTIAL_REFRESH_WINDOW_MS;

/** Concurrent calls on a cold or stale cache share one refresh. */
const createCachedCredentialsEffect = <E>(
  resolve: Effect.Effect<ResolvedCredentials, E>,
): Effect.Effect<ResolvedCredentials, E | OAuthRefreshError> =>
  refreshing<ResolvedCredentials, E | OAuthRefreshError, never>(resolve, getRefreshAt, {
    onTimeout: (timeoutMs) =>
      new OAuthRefreshError({
        message: `Cloudflare OAuth credentials refresh timed out after ${timeoutMs / 1000} s`,
      }),
  });

const wrapOAuthError = <A>(
  message: string,
  effect: Effect.Effect<A, unknown>,
): Effect.Effect<A, OAuthRefreshError> =>
  effect.pipe(
    Effect.mapError(
      (cause) =>
        new OAuthRefreshError({
          message,
          cause,
        }),
    ),
  );

/**
 * The API base URL of the operations that send no credentials. Default
 * {@link DEFAULT_API_BASE_URL}; the credentials layers here set it to their
 * `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "CloudflareApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const withApiBaseUrl = (
  given: string,
  credentials: (apiBaseUrl: string) => Effect.Effect<ResolvedCredentials, OAuthRefreshError>,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Cloudflare apiBaseUrl", given), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, credentials(apiBaseUrl)),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
    ),
  );

const fromResolved = (credentials: ResolvedCredentials): Layer.Layer<Credentials, ConfigError> =>
  withApiBaseUrl(credentials.apiBaseUrl, (apiBaseUrl) =>
    Effect.succeed({ ...credentials, apiBaseUrl }),
  );

export const fromApiToken = (config: ApiTokenConfig): Layer.Layer<Credentials, ConfigError> =>
  fromResolved(apiTokenCredentials(config));

export const fromApiKey = (config: ApiKeyConfig): Layer.Layer<Credentials, ConfigError> =>
  fromResolved(apiKeyCredentials(config));

export const fromOAuth = (provider: OAuthProvider): Layer.Layer<Credentials, ConfigError> => {
  let currentCredentials: OAuthConfig | undefined;

  const resolve = Effect.gen(function* () {
    const loadedCredentials =
      currentCredentials ??
      (yield* wrapOAuthError("Failed to load Cloudflare OAuth credentials.", provider.load));

    const credentials = isExpired(loadedCredentials.expiresAt)
      ? yield* wrapOAuthError(
          "Failed to refresh Cloudflare OAuth credentials.",
          provider.refresh(loadedCredentials),
        )
      : loadedCredentials;

    currentCredentials = credentials;
    return oauthCredentials(credentials, provider.apiBaseUrl, provider.accountId);
  });

  const cached = createCachedCredentialsEffect(resolve);
  return withApiBaseUrl(resolveApiBaseUrl(provider.apiBaseUrl), (apiBaseUrl) =>
    Effect.map(cached, (credentials) => ({ ...credentials, apiBaseUrl })),
  );
};

const fromConfigError = (message: string) => () =>
  new ConfigError({
    message,
  });

/**
 * An empty variable counts as unset. `resolveFromEnv` picks the auth mode
 * with truthiness checks, and a `Redacted` wrapping `""` is truthy, so
 * without this filter an empty CLOUDFLARE_API_TOKEN would win and send
 * `Authorization: Bearer ` with no token.
 */
const redactNonEmpty = (value: Option.Option<string>): Option.Option<Redacted.Redacted<string>> =>
  value.pipe(
    Option.filter((v) => v.length > 0),
    Option.map(Redacted.make),
  );

const envConfig = /*@__PURE__*/ Config.all({
  apiToken: /*@__PURE__*/ Config.option(/*@__PURE__*/ Config.String("CLOUDFLARE_API_TOKEN")).pipe(
    /*@__PURE__*/ Config.map(redactNonEmpty),
  ),
  apiKey: /*@__PURE__*/ Config.option(/*@__PURE__*/ Config.String("CLOUDFLARE_API_KEY")).pipe(
    /*@__PURE__*/ Config.map(redactNonEmpty),
  ),
  email: /*@__PURE__*/ Config.option(/*@__PURE__*/ Config.String("CLOUDFLARE_EMAIL")),
  apiBaseUrl: /*@__PURE__*/ Config.String("CLOUDFLARE_API_BASE_URL").pipe(
    /*@__PURE__*/ Config.withDefault(DEFAULT_API_BASE_URL),
  ),
  accountId: /*@__PURE__*/ Config.option(/*@__PURE__*/ Config.String("CLOUDFLARE_ACCOUNT_ID")).pipe(
    /*@__PURE__*/ Config.map(Option.filter((v) => v.length > 0)),
  ),
});

export const resolveFromEnv: Effect.Effect<ResolvedCredentials, ConfigError> =
  /*@__PURE__*/ Effect.gen(function* () {
    const config = yield* envConfig.pipe(
      Effect.mapError(fromConfigError("Failed to load Cloudflare credentials from config")),
    );
    const apiToken = Option.getOrUndefined(config.apiToken);
    const apiKey = Option.getOrUndefined(config.apiKey);
    const email = Option.getOrUndefined(config.email);
    const apiBaseUrl = config.apiBaseUrl;
    const accountId = Option.getOrUndefined(config.accountId);

    if (apiToken) {
      return apiTokenCredentials({ apiToken, apiBaseUrl, accountId });
    }

    if (apiKey && email) {
      return apiKeyCredentials({ apiKey, email, apiBaseUrl, accountId });
    }

    if (apiKey && !email) {
      return yield* new ConfigError({
        message: "CLOUDFLARE_EMAIL environment variable is required when using CLOUDFLARE_API_KEY",
      });
    }

    if (!apiKey && email) {
      return yield* new ConfigError({
        message: "CLOUDFLARE_API_KEY environment variable is required when using CLOUDFLARE_EMAIL",
      });
    }

    return yield* new ConfigError({
      message:
        "Either CLOUDFLARE_API_TOKEN or CLOUDFLARE_API_KEY+CLOUDFLARE_EMAIL environment variables are required",
    });
  });

/**
 * Credentials from the environment ({@link resolveFromEnv}), read once: when
 * the layer is built. A missing or incomplete set of variables fails the
 * layer with `ConfigError`.
 */
export const fromEnv = (): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(Effect.map(resolveFromEnv, fromResolved));

export const CredentialsFromEnv = /*@__PURE__*/ fromEnv();

export const formatHeaders = (credentials: ResolvedCredentials): Record<string, string> => {
  switch (credentials.type) {
    case "apiKey":
      return {
        "X-Auth-Key": Redacted.value(credentials.apiKey),
        "X-Auth-Email": credentials.email,
      };
    case "apiToken":
      return {
        Authorization: `Bearer ${Redacted.value(credentials.apiToken)}`,
      };
    case "oauth":
      return {
        Authorization: `Bearer ${Redacted.value(credentials.accessToken)}`,
      };
  }
};

/**
 * Convenience layer from a redacted token + optional base URL (kept for local
 * tests; distilled's equivalent is `fromApiToken`).
 */
export const credentials = (config: {
  readonly apiToken: Redacted.Redacted<string>;
  readonly baseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  fromApiToken({ apiToken: config.apiToken, apiBaseUrl: config.baseUrl });
