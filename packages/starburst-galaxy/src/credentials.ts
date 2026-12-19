/**
 * Starburst Galaxy credentials -- hand-written.
 *
 * Galaxy's public API is served from each account's own host
 * (`https://<account>.galaxy.starburst.io`) and authenticates with OAuth 2.0
 * client credentials: a service account's client ID and secret are
 * exchanged at `POST https://<account-domain>/oauth/v2/token` (HTTP Basic
 * auth, `grant_type=client_credentials`; the `createAccessToken`
 * operation) for an access token sent as
 * `Authorization: Bearer <token>`. Access tokens last 10 minutes
 * (https://docs.starburst.io/starburst-galaxy/developer-tools/api/api-auth-token.html).
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials; the protocol resolves it per request on the calling
 * fiber. The client-credentials layers exchange through the provided
 * `HttpClient` on first use, reuse the token, and exchange again shortly
 * before it expires, so long-running programs keep working past the token
 * lifetime. Each layer owns its cache, and concurrent resolutions of a cold
 * or stale cache share one exchange.
 *
 * A layer here reads and checks its configuration when it is built: a
 * missing variable or a domain that is not an HTTPS host is a `ConfigError`
 * at setup, and no call fails for it. The service's effect can still fail
 * with {@link TokenRequestFailed} when the token request it makes at run
 * time fails.
 */

import { toBase64 } from "@distilled.cloud/core/base64";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

/** Reuse a token until this long before its reported expiry. */
const TOKEN_REFRESH_WINDOW_MS = 60_000;

/** What every request is built from. */
export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  /** `https://<account-domain>`, no trailing slash. */
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "StarburstGalaxyCredentials",
  ) {}

/** A Galaxy service account's OAuth client credentials. */
export interface ClientCredentials {
  /** The account domain (`yourco.galaxy.starburst.io`) or its `https://` origin. */
  readonly domain: string;
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
}

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

/**
 * `yourco.galaxy.starburst.io` or `https://yourco.galaxy.starburst.io/` ->
 * `https://yourco.galaxy.starburst.io`. The client secret and every token
 * travel to this origin, so it must be HTTPS with no path, query or user
 * info; plain HTTP is accepted on the loopback interface only, for local
 * test servers.
 */
const apiBaseUrlFor = (domain: string): Effect.Effect<string, ConfigError> => {
  const origin = originFromConfig("Starburst Galaxy domain", domain);
  if (typeof origin !== "string") return Effect.fail(origin);
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `originFromConfig` read this origin from a URL it parsed, so it parses again
  const url = new URL(origin);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && LOOPBACK.has(url.hostname))) {
    return Effect.fail(new ConfigError({ message: "Starburst Galaxy domain must use HTTPS" }));
  }
  return Effect.succeed(origin);
};

/**
 * How long a token is reused: until 60 seconds before `expires_in`, but at
 * least half its lifetime, so a short-lived token is not exchanged on every
 * call.
 */
const reuseFor = (expiresInSeconds: number): number => {
  const lifetimeMs = expiresInSeconds * 1000;
  return Math.max(lifetimeMs - TOKEN_REFRESH_WINDOW_MS, lifetimeMs / 2);
};

/**
 * Builds the OAuth client-credentials token cache. The returned effect calls
 * the `createAccessToken` operation through the captured `HttpClient` and
 * reuses the token for
 * {@link reuseFor} its `expires_in`. Concurrent resolutions of a cold or
 * stale cache share one exchange (core `refreshing`); a failed exchange is
 * not cached. The domain is checked here, once, before any exchange: a
 * malformed one fails this effect and no request is made.
 * Exchange errors carry the status, never the secret or a token.
 */
export const makeClientCredentials = (
  config: ClientCredentials,
): Effect.Effect<Effect.Effect<Config, TokenRequestFailed>, ConfigError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const apiBaseUrl = yield* apiBaseUrlFor(config.domain);
    const url = `${apiBaseUrl}/oauth/v2/token`;
    const requestFailed = (reason: string, status: number | undefined) =>
      new TokenRequestFailed({
        message: `Starburst Galaxy token request to ${url} failed: ${reason}`,
        status,
      });
    const exchange = Effect.gen(function* () {
      let status: number | undefined;
      const tapped = HttpClient.tap(client, (response) =>
        Effect.sync(() => {
          status = response.status;
        }),
      );
      const { createAccessToken } = yield* loadModule(() => import("./token-operation.ts")).pipe(
        Effect.mapError((cause) => requestFailed(cause.message, undefined)),
      );
      const token = yield* createAccessToken({
        authorization: Redacted.make(
          `Basic ${toBase64(`${config.clientId}:${Redacted.value(config.clientSecret)}`)}`,
        ),
        grant_type: "client_credentials",
      }).pipe(
        Effect.provide(lenient),
        Effect.provideService(
          Credentials,
          Effect.succeed({ accessToken: Redacted.make(""), apiBaseUrl }),
        ),
        Effect.provideService(HttpClient.HttpClient, tapped),
        Effect.mapError((cause) => requestFailed(cause.message || cause._tag, status)),
      );
      const accessToken = reveal(token?.access_token);
      if (typeof accessToken !== "string" || typeof token.expires_in !== "number") {
        return yield* requestFailed("the response has no access_token or expires_in", status);
      }
      return {
        config: { accessToken: Redacted.make(accessToken), apiBaseUrl },
        refreshAt: Date.now() + reuseFor(token.expires_in),
      };
    });
    return refreshing(exchange, (token) => token.refreshAt, {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `Starburst Galaxy token exchange timed out after ${timeoutMs / 1000} s`,
        }),
    }).pipe(Effect.map((token) => token.config));
  });

/**
 * Layer from a service account's client credentials. The domain is checked
 * when the layer is built. The access token is requested through the
 * provided `HttpClient` on first use and refreshed shortly before it
 * expires.
 */
export const fromClientCredentials = (
  config: ClientCredentials,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  Layer.effect(Credentials, makeClientCredentials(config));

/**
 * Layer from an access token already held (no refresh). The domain is
 * checked when the layer is built.
 */
export const fromAccessToken = (config: {
  readonly domain: string;
  readonly accessToken: Redacted.Redacted<string>;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(apiBaseUrlFor(config.domain), (apiBaseUrl) =>
      Effect.succeed({ accessToken: config.accessToken, apiBaseUrl }),
    ),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  domain: /*@__PURE__*/ EffectConfig.String("STARBURST_GALAXY_DOMAIN"),
  clientId: /*@__PURE__*/ EffectConfig.String("STARBURST_GALAXY_CLIENT_ID"),
  clientSecret: /*@__PURE__*/ EffectConfig.Redacted("STARBURST_GALAXY_CLIENT_SECRET"),
}).pipe(
  /*@__PURE__*/ Effect.mapError(
    () =>
      new ConfigError({
        message:
          "STARBURST_GALAXY_DOMAIN, STARBURST_GALAXY_CLIENT_ID and STARBURST_GALAXY_CLIENT_SECRET environment variables are required",
      }),
  ),
);

/**
 * Reads STARBURST_GALAXY_DOMAIN, STARBURST_GALAXY_CLIENT_ID and
 * STARBURST_GALAXY_CLIENT_SECRET through `@distilled.cloud/core/config`, so
 * a provided `ConfigProvider` supplies them, and exchanges them for a cached
 * access token on first use. The variables are read, and the domain
 * checked, once: when the layer is built. The token cache belongs to the
 * built layer.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ Layer.effect(
    Credentials,
    /*@__PURE__*/ Effect.flatMap(envConfig, makeClientCredentials),
  );
