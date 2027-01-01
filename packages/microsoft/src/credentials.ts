/**
 * Microsoft Graph credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request on the
 * calling fiber). Graph authenticates with an Entra ID OAuth2 bearer token
 * for the scope `https://graph.microsoft.com/.default`, sent as
 * `Authorization: Bearer <token>` against `https://graph.microsoft.com/v1.0`.
 *
 * Two sources:
 *
 * - {@link fromBearerToken}: a token the caller already holds.
 * - {@link fromClientSecret}: a service principal's client secret. The
 *   effect mints a token with the OAuth2 client-credentials grant (the
 *   `requestAccessToken` operation) over the calling fiber's `HttpClient`,
 *   caches it, and mints a new one 5 minutes before it expires.
 *
 * {@link CredentialsFromEnv} picks one of the two from the environment.
 *
 * A layer reads the environment and checks what it is given when it is
 * built: a tenant that can't be a URL path segment, or an environment with
 * no credentials, is a `ConfigError` at setup, and no call fails for it.
 * Token requests stay per call.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { baseUrlFromConfig, checkBaseUrl, encodeLabel } from "@distilled.cloud/core/protocol-http";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { TokenAcquisitionFailed } from "./errors.ts";

/** Mint a new token when the cached one has less than this left. */
const REFRESH_WINDOW_MS = 5 * 60 * 1000;

/** Default base URL: the Microsoft Graph v1.0 endpoint. */
export const DEFAULT_API_BASE_URL = "https://graph.microsoft.com/v1.0";

/** Default Entra ID authority (the public cloud). */
export const DEFAULT_AUTHORITY_HOST = "https://login.microsoftonline.com";

/** OAuth2 scope for an application token that calls Microsoft Graph. */
export const GRAPH_SCOPE = "https://graph.microsoft.com/.default";

export interface Config {
  /** OAuth2 bearer token for Microsoft Graph. */
  readonly bearerToken: Redacted.Redacted<string>;
  /** Base URL for Graph requests (defaults to https://graph.microsoft.com/v1.0). */
  readonly apiBaseUrl: string;
}

/** The Entra ID authority host `requestAccessToken` is sent to (default https://login.microsoftonline.com). */
export const AuthorityHost = /*@__PURE__*/ Context.Reference<string | undefined>(
  "@distilled.cloud/microsoft-graph/AuthorityHost",
  { defaultValue: () => undefined },
);

/** Errors resolving credentials can raise: the token request's. */
export type CredentialsError = TokenAcquisitionFailed | HttpClientError.HttpClientError;

export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Config, CredentialsError, HttpClient.HttpClient>
  >()("MicrosoftGraphCredentials") {}

/** Layer from a token the caller already holds. */
export const fromBearerToken = (config: {
  readonly bearerToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Microsoft Graph apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) => Effect.succeed({ bearerToken: config.bearerToken, apiBaseUrl }),
    ),
  );

export interface ClientSecretConfig {
  /** Entra ID tenant (directory) ID. */
  readonly tenantId: string;
  /** Application (client) ID of the service principal. */
  readonly clientId: string;
  /** The service principal's client secret. */
  readonly clientSecret: Redacted.Redacted<string>;
  /** Entra ID authority host (defaults to https://login.microsoftonline.com). */
  readonly authorityHost?: string;
  /** Base URL for Graph requests (defaults to https://graph.microsoft.com/v1.0). */
  readonly apiBaseUrl?: string;
}

/**
 * An effect that returns a Graph token for `config`, minted with the
 * client-credentials grant and cached (AGENTS.md rule 16) until 5 minutes
 * before it expires. The cache lives in this closure, created once per
 * layer. Fails with `ConfigError`, before any cache or request, for a
 * tenant that can't be a URL path segment: the layer fails with it when it
 * is built.
 */
const clientSecretCredentials = (
  config: ClientSecretConfig,
): Effect.Effect<Effect.Effect<Config, CredentialsError, HttpClient.HttpClient>, ConfigError> => {
  const apiBaseUrl = baseUrlFromConfig(
    "Microsoft Graph apiBaseUrl",
    config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  );
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  const authority = baseUrlFromConfig(
    "Microsoft Graph authorityHost",
    config.authorityHost ?? DEFAULT_AUTHORITY_HOST,
  );
  if (typeof authority !== "string") return Effect.fail(authority);
  const notASegment = `The configured tenantId ${JSON.stringify(String(config.tenantId))} cannot be a URL path segment`;
  const tenant = encodeLabel("tenantId", config.tenantId);

  const mint = Effect.gen(function* () {
    const { requestAccessToken } = yield* loadModule(() => import("./token-operation.ts")).pipe(
      Effect.mapError((cause) => new TokenAcquisitionFailed({ message: cause.message })),
    );
    const issuedAt = yield* Clock.currentTimeMillis;
    const issued = yield* requestAccessToken({
      tenantId: config.tenantId,
      grant_type: "client_credentials",
      client_id: config.clientId,
      client_secret: config.clientSecret,
      scope: GRAPH_SCOPE,
    }).pipe(
      Effect.provide(lenient),
      Effect.provideService(AuthorityHost, authority),
      Effect.catch((cause) =>
        cause._tag === "TokenAcquisitionFailed" || HttpClientError.isHttpClientError(cause)
          ? Effect.fail(cause)
          : Effect.fail(
              new TokenAcquisitionFailed({
                status: responseStatusOf(cause),
                message: cause.message || cause._tag,
              }),
            ),
      ),
    );
    const accessToken = issued.access_token;
    if (accessToken === undefined || Redacted.value(accessToken) === "") {
      return yield* new TokenAcquisitionFailed({ message: "the response has no access_token" });
    }
    const expiresIn = Number(issued.expires_in);
    return {
      value: accessToken,
      expiresAt: issuedAt + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600) * 1000,
    };
  });

  // Concurrent calls on a cold or stale cache share one mint (core
  // `refreshing`, AGENTS.md rule 16).
  const token = refreshing(mint, (minted) => minted.expiresAt - REFRESH_WINDOW_MS, {
    onTimeout: (timeoutMs) =>
      new TokenAcquisitionFailed({
        message: `Microsoft Entra ID token request timed out after ${timeoutMs / 1000} s`,
      }),
  });
  // A tenant that can't be a path segment (`""`, `.`, `..`, a lone UTF-16
  // surrogate) is a ConfigError: the value comes from the credentials.
  return tenant.pipe(
    Effect.mapError(() => new ConfigError({ message: notASegment })),
    Effect.as(Effect.map(token, (minted) => ({ bearerToken: minted.value, apiBaseUrl }))),
  );
};

/**
 * Layer that mints Graph tokens from a service principal's client secret.
 * Tokens are fetched over the calling fiber's `HttpClient` and cached per
 * layer value: provide the same layer to every run to reuse its token. A
 * tenant that can't be a URL path segment fails the layer with
 * `ConfigError`.
 */
export const fromClientSecret = (
  config: ClientSecretConfig,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, clientSecretCredentials(config));

const envBaseUrl = /*@__PURE__*/ EffectConfig.String("MICROSOFT_GRAPH_API_BASE_URL").pipe(
  /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
);

const envConfig = /*@__PURE__*/ EffectConfig.all({
  bearerToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("MICROSOFT_GRAPH_BEARER_TOKEN"),
  ),
  tenantId: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("AZURE_TENANT_ID")),
  clientId: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("AZURE_CLIENT_ID")),
  clientSecret: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.Redacted("AZURE_CLIENT_SECRET"),
  ),
  authorityHost: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("AZURE_AUTHORITY_HOST"),
  ),
  apiBaseUrl: envBaseUrl,
});

/**
 * Reads Microsoft Graph credentials from environment variables:
 *
 * - `MICROSOFT_GRAPH_BEARER_TOKEN` -- a Graph access token; or
 * - `AZURE_TENANT_ID` + `AZURE_CLIENT_ID` + `AZURE_CLIENT_SECRET` -- a
 *   service principal (the Azure SDK names); tokens are minted on demand.
 *   `AZURE_AUTHORITY_HOST` overrides the authority for sovereign clouds.
 * - `MICROSOFT_GRAPH_API_BASE_URL` -- optional override of the API base URL.
 *
 * The bearer token wins when both are set. The environment is read, and the
 * tenant checked, when the layer is built. Builds that read the same service
 * principal share one token cache.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ (() => {
  let kept:
    | {
        readonly config: ClientSecretConfig;
        readonly resolve: Effect.Effect<Config, CredentialsError, HttpClient.HttpClient>;
      }
    | undefined;
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      // Every variable is optional here; only a ConfigProvider that cannot
      // read its source fails.
      const env = yield* envConfig.pipe(
        Effect.mapError(
          (cause) => new ConfigError({ message: `cannot read the environment: ${cause.message}` }),
        ),
      );
      if (Option.isSome(env.bearerToken)) {
        const apiBaseUrl = yield* checkBaseUrl("MICROSOFT_GRAPH_API_BASE_URL", env.apiBaseUrl);
        return Effect.succeed({ bearerToken: env.bearerToken.value, apiBaseUrl });
      }
      if (
        Option.isNone(env.tenantId) ||
        Option.isNone(env.clientId) ||
        Option.isNone(env.clientSecret)
      ) {
        return yield* new ConfigError({
          message:
            "MICROSOFT_GRAPH_BEARER_TOKEN, or AZURE_TENANT_ID + AZURE_CLIENT_ID + AZURE_CLIENT_SECRET, environment variables are required",
        });
      }
      const config: ClientSecretConfig = {
        tenantId: env.tenantId.value,
        clientId: env.clientId.value,
        clientSecret: env.clientSecret.value,
        authorityHost: Option.getOrUndefined(env.authorityHost),
        apiBaseUrl: env.apiBaseUrl,
      };
      if (
        kept !== undefined &&
        kept.config.tenantId === config.tenantId &&
        kept.config.clientId === config.clientId &&
        kept.config.authorityHost === config.authorityHost &&
        kept.config.apiBaseUrl === config.apiBaseUrl &&
        Equal.equals(kept.config.clientSecret, config.clientSecret)
      ) {
        return kept.resolve;
      }
      const resolve = yield* clientSecretCredentials(config);
      kept = { config, resolve };
      return resolve;
    }),
  );
})();
