/**
 * Auth0 credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). Management API auth is a bearer token sent as
 * `Authorization: Bearer <token>` against `https://{domain}/api/v2`.
 *
 * The token is either given as is ({@link fromToken}), or obtained from a
 * Machine to Machine application with the OAuth client-credentials grant
 * ({@link fromClientCredentials}), cached until shortly before it expires.
 *
 * A layer here reads and checks its configuration when it is built: a
 * missing variable or a domain that is not a host name is a `ConfigError`
 * at setup, and no call fails for it. A failed token exchange is a failed
 * request at run time: it fails the call with {@link TokenRequestFailed}.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl, invalidHostLabelConfig } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

/** Refresh a client-credentials token this long before its reported expiry. */
const TOKEN_REFRESH_WINDOW_MS = 60_000;

/** The tenant domain without a scheme or trailing slashes. */
const hostOf = (domain: string): string => domain.replace(/^https?:\/\//, "").replace(/\/+$/, "");

/** Build the Management API base URL for a tenant domain. */
export const apiBaseUrlForDomain = (domain: string): string => `https://${hostOf(domain)}/api/v2`;

/**
 * The Management API audience a client-credentials token is requested for:
 * `https://{domain}/api/v2/`, with the trailing slash Auth0 requires.
 */
export const managementAudienceForDomain = (domain: string): string =>
  `https://${hostOf(domain)}/api/v2/`;

/** The tenant root, `https://{domain}`, where the Authentication API lives. */
export const tenantRootForDomain = (domain: string): string => `https://${hostOf(domain)}`;

/**
 * The tenant root `postOauthToken` is sent to. Unset, it is the root of the
 * provided `Credentials`' domain.
 */
export const TokenBaseUrl = /*@__PURE__*/ Context.Reference<string | undefined>(
  "@distilled.cloud/auth0/TokenBaseUrl",
  { defaultValue: () => undefined },
);

/** The tenant's OAuth token endpoint, `https://{domain}/oauth/token`. */
export const tokenUrlForDomain = (domain: string): string =>
  `https://${hostOf(domain)}/oauth/token`;

/** The domain is the host name, so it must be DNS labels. */
const checkDomain = (domain: string): Effect.Effect<void, ConfigError> => {
  const invalid = invalidHostLabelConfig("Auth0 domain", hostOf(domain), true);
  return invalid === undefined ? Effect.void : Effect.fail(invalid);
};

/** `apiBaseUrl` when given, else the tenant domain's Management API root. */
const resolveApiBaseUrl = (
  domain: string,
  apiBaseUrl: string | undefined,
): Effect.Effect<string, ConfigError> =>
  apiBaseUrl !== undefined
    ? checkBaseUrl("Auth0 apiBaseUrl", apiBaseUrl)
    : Effect.as(checkDomain(domain), apiBaseUrlForDomain(domain));

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly domain: string;
  readonly apiBaseUrl: string;
}

/** How resolving the credentials can fail at run time. */
export type CredentialsError = TokenRequestFailed | TokenError;

/**
 * Resolves the current credentials on every request. A client-credentials
 * layer fails it with {@link TokenRequestFailed} when the token exchange it
 * makes at run time fails; `Auth0OAuth.tenant(...).credentials` fails it
 * with `TokenError` when it can't get or refresh the user's token.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, CredentialsError>>()(
    "Auth0Credentials",
  ) {}

/**
 * Layer from a Management API token + tenant domain. The domain is checked
 * when the layer is built. Tokens copied from the dashboard expire (24 hours
 * by default); use {@link fromClientCredentials} for anything long-running.
 */
export const fromToken = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly domain: string;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(resolveApiBaseUrl(config.domain, config.apiBaseUrl), (apiBaseUrl) =>
      Effect.succeed({ token: config.token, domain: config.domain, apiBaseUrl }),
    ),
  );

export interface ClientCredentialsConfig {
  /** The tenant domain, e.g. `your-tenant.eu.auth0.com`. The token is requested from it. */
  readonly domain: string;
  /** Client ID of a Machine to Machine application authorized for the Management API. */
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  /**
   * The API the token is for. Default `https://{domain}/api/v2/`. Set it
   * when `domain` is a custom domain: the audience is always the tenant's
   * canonical Management API identifier.
   */
  readonly audience?: string;
  /** The Management API root, used as given. Default `https://{domain}/api/v2`. */
  readonly apiBaseUrl?: string;
}

const exchangeFailed = (reason: string, status?: number) =>
  new TokenRequestFailed({
    message: `Auth0 client-credentials exchange failed: ${reason}`,
    status,
  });

/** Auth0 answers a refused exchange with `{ error, error_description }`; it never echoes the secret. */
const failureReason = (cause: { readonly message?: string; readonly _tag: string }): string => {
  const body =
    "body" in cause
      ? (cause.body as { error?: unknown; error_description?: unknown } | null | undefined)
      : undefined;
  if (typeof body?.error === "string") {
    return typeof body.error_description === "string"
      ? `${body.error}: ${body.error_description}`
      : body.error;
  }
  return cause.message || cause._tag;
};

interface CachedToken {
  readonly config: Config;
  readonly refreshAt: number;
}

/**
 * Builds the client-credentials token cache. The domain is checked when
 * this runs. The returned effect posts the exchange to
 * `https://{domain}/oauth/token` through the captured `HttpClient`, reuses
 * the token until 60 seconds before `expires_in`, and concurrent
 * resolutions of a cold or stale token share one exchange (core
 * `refreshing`). A failed exchange fails the returned effect with
 * {@link TokenRequestFailed}.
 */
export const makeClientCredentials = (
  config: ClientCredentialsConfig,
): Effect.Effect<Effect.Effect<Config, TokenRequestFailed>, ConfigError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    yield* checkDomain(config.domain);
    const client = yield* HttpClient.HttpClient;
    const apiBaseUrl = yield* resolveApiBaseUrl(config.domain, config.apiBaseUrl);
    const tenantRoot = tenantRootForDomain(config.domain);
    const exchange = loadModule(() => import("./token-operation.ts")).pipe(
      Effect.flatMap(({ postOauthToken }) =>
        postOauthToken({
          grant_type: "client_credentials",
          client_id: config.clientId,
          client_secret: config.clientSecret,
          audience: config.audience ?? managementAudienceForDomain(config.domain),
        }).pipe(Effect.provide(lenient), Effect.provideService(TokenBaseUrl, tenantRoot)),
      ),
      Effect.provideService(HttpClient.HttpClient, client),
      Effect.mapError((cause) => {
        const status = responseStatusOf(cause);
        const reason = failureReason(cause);
        return exchangeFailed(status === undefined ? reason : `${status} ${reason}`, status);
      }),
      Effect.flatMap((issued): Effect.Effect<CachedToken, TokenRequestFailed> => {
        const token = reveal(issued?.access_token);
        if (typeof token !== "string" || typeof issued.expires_in !== "number") {
          return Effect.fail(
            exchangeFailed("unexpected token response: no access_token or expires_in"),
          );
        }
        return Effect.succeed({
          config: { token: Redacted.make(token), domain: config.domain, apiBaseUrl },
          refreshAt: Date.now() + issued.expires_in * 1000 - TOKEN_REFRESH_WINDOW_MS,
        });
      }),
    );
    return refreshing(exchange, (cached) => cached.refreshAt, {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `Auth0 client-credentials exchange timed out after ${timeoutMs / 1000} s`,
        }),
    }).pipe(Effect.map((cached) => cached.config));
  });

/**
 * Layer from a Machine to Machine application's client ID and secret. The
 * domain is checked when the layer is built; the token is exchanged on
 * first use and refreshed before it expires. Needs an `HttpClient` for the
 * exchange.
 */
export const fromClientCredentials = (
  config: ClientCredentialsConfig,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(Credentials, makeClientCredentials(config));

/** An empty variable counts as unset. */
const nonEmpty = (value: Option.Option<Redacted.Redacted<string>>) =>
  Option.filter(value, (v) => Redacted.value(v).length > 0);

const EnvConfig = /*@__PURE__*/ EffectConfig.all({
  domain: EffectConfig.option(EffectConfig.String("AUTH0_DOMAIN")),
  token: EffectConfig.option(EffectConfig.Redacted("AUTH0_MANAGEMENT_TOKEN")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  clientId: EffectConfig.option(EffectConfig.String("AUTH0_CLIENT_ID")),
  clientSecret: EffectConfig.option(EffectConfig.Redacted("AUTH0_CLIENT_SECRET")).pipe(
    EffectConfig.map(nonEmpty),
  ),
  apiBaseUrl: EffectConfig.option(EffectConfig.String("AUTH0_API_BASE_URL")),
});

/**
 * Reads `AUTH0_DOMAIN` (required), then `AUTH0_MANAGEMENT_TOKEN`, or
 * `AUTH0_CLIENT_ID` and `AUTH0_CLIENT_SECRET`, and `AUTH0_API_BASE_URL`
 * (optional override of `https://{domain}/api/v2`), through
 * `@distilled.cloud/core/config`, so a provided `ConfigProvider` supplies
 * them. They are read, and the domain checked, once: when the layer is built.
 *
 * `AUTH0_MANAGEMENT_TOKEN` wins when it is set, as in Auth0's Terraform
 * provider, so an explicit token overrides a client configured in the same
 * environment. Otherwise the client ID and secret are exchanged for a token
 * on first use. Half a client pair, or no token and no client, fails the
 * layer with `ConfigError`. The token cache belongs to the layer.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const env = yield* EnvConfig.pipe(
        Effect.mapError(
          (cause) =>
            new ConfigError({ message: `Failed to read Auth0 configuration: ${cause.message}` }),
        ),
      );
      const domain = Option.getOrUndefined(env.domain);
      const token = Option.getOrUndefined(env.token);
      const clientId = Option.getOrUndefined(env.clientId);
      const clientSecret = Option.getOrUndefined(env.clientSecret);
      const apiBaseUrl = Option.getOrUndefined(env.apiBaseUrl);
      if (!domain) {
        return yield* new ConfigError({
          message: "AUTH0_DOMAIN environment variable is required",
        });
      }
      if (token) {
        return Effect.succeed({
          token,
          domain,
          apiBaseUrl: yield* resolveApiBaseUrl(domain, apiBaseUrl),
        });
      }
      if (clientId && clientSecret) {
        return yield* makeClientCredentials({ domain, clientId, clientSecret, apiBaseUrl });
      }
      if (clientId || clientSecret) {
        return yield* new ConfigError({
          message: "AUTH0_CLIENT_ID and AUTH0_CLIENT_SECRET are both required",
        });
      }
      return yield* new ConfigError({
        message:
          "AUTH0_MANAGEMENT_TOKEN, or AUTH0_CLIENT_ID and AUTH0_CLIENT_SECRET, is required with AUTH0_DOMAIN",
      });
    }),
  );
