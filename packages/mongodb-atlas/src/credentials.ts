/**
 * MongoDB Atlas credentials -- hand-written.
 *
 * Port of the distilled v0 Atlas credentials module: an OAuth2
 * client_credentials service-account flow. `MONGODB_ATLAS_CLIENT_ID` +
 * `MONGODB_ATLAS_CLIENT_SECRET` are exchanged for a bearer access token via
 * a Basic-auth POST to `{base}/api/oauth/token` (grant_type =
 * client_credentials).
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials; the protocol resolves it per request on the calling
 * fiber. Unlike v0 (which fetched once and ignored `expires_in`), the token
 * is cached and transparently re-fetched shortly before expiry, so
 * long-running programs keep working past the ~1h token lifetime. A failed
 * exchange is a failed request at run time: it fails the call with
 * {@link TokenRequestFailed}.
 *
 * A layer reads its configuration when it is built: a missing environment
 * variable is a `ConfigError` at setup, and no call fails for it.
 */

import { toBase64 } from "@distilled.cloud/core/base64";
import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import { reveal } from "@distilled.cloud/core/redacted";
import { responseStatusOf } from "@distilled.cloud/core/response-status";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

export const DEFAULT_API_BASE_URL = "https://cloud.mongodb.com";

/** Refresh this long before the token's reported expiry. */
const TOKEN_REFRESH_WINDOW_MS = 60_000;
/** Assumed lifetime when the token response omits `expires_in`. */
const DEFAULT_TOKEN_TTL_SECONDS = 3600;

/** The API root a credentials layer's token exchange is sent to. */
export const TokenApiBaseUrl = /*@__PURE__*/ Context.Reference<string | undefined>(
  "@distilled.cloud/mongodb-atlas/TokenApiBaseUrl",
  { defaultValue: () => undefined },
);

export interface Config {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "Mongodb-atlasCredentials",
  ) {}

export interface ClientCredentialsConfig {
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}

/** Client credentials with the secret redacted and the base URL resolved. */
interface ResolvedClientCredentials {
  readonly clientId: string;
  readonly clientSecret: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

const exchangeFailed = (reason: string, status?: number) =>
  new TokenRequestFailed({ message: `OAuth2 token exchange failed: ${reason}`, status });

/**
 * Exchange service-account credentials for an OAuth2 access token with the
 * `createOAuthToken` operation, through the caller's `HttpClient`.
 */
const exchangeToken = (
  client: HttpClient.HttpClient,
  config: ResolvedClientCredentials,
): Effect.Effect<
  { accessToken: Redacted.Redacted<string>; expiresInSeconds: number },
  TokenRequestFailed
> =>
  loadModule(() => import("./token-operation.ts")).pipe(
    Effect.flatMap(({ createOAuthToken }) =>
      createOAuthToken({
        authorization: Redacted.make(
          `Basic ${toBase64(`${config.clientId}:${Redacted.value(config.clientSecret)}`)}`,
        ),
        grant_type: "client_credentials",
      }).pipe(
        Effect.provide(lenient),
        Effect.provideService(TokenApiBaseUrl, config.apiBaseUrl),
        Effect.provideService(HttpClient.HttpClient, client),
      ),
    ),
    Effect.mapError((cause) => {
      const status = responseStatusOf(cause);
      return exchangeFailed(
        status !== undefined && cause.message
          ? `${status} ${cause.message}`
          : cause.message || cause._tag,
        status,
      );
    }),
    Effect.flatMap((token) => {
      const accessToken = reveal(token?.access_token);
      if (typeof accessToken !== "string" || accessToken === "") {
        return Effect.fail(exchangeFailed("unexpected token response: no access_token"));
      }
      const expiresIn = token.expires_in;
      return Effect.succeed({
        accessToken: Redacted.make(accessToken),
        expiresInSeconds:
          typeof expiresIn === "number" && expiresIn > 0 ? expiresIn : DEFAULT_TOKEN_TTL_SECONDS,
      });
    }),
  );

/**
 * A per-layer cached resolver: exchanges once, reuses the token until
 * shortly before expiry, then re-exchanges. The cache belongs to the layer
 * value, so it outlives each build of the layer; each build only supplies
 * the `HttpClient` to exchange with.
 */
const cachedTokenEffect = (
  config: ResolvedClientCredentials,
): ((client: HttpClient.HttpClient) => Effect.Effect<Config, TokenRequestFailed>) => {
  // Concurrent calls on a cold or stale cache share one exchange.
  const cached = refreshing(
    Effect.gen(function* () {
      const client = yield* HttpClient.HttpClient;
      const token = yield* exchangeToken(client, config);
      return {
        config: { accessToken: token.accessToken, apiBaseUrl: config.apiBaseUrl } satisfies Config,
        refreshAt:
          Date.now() +
          Math.max(
            token.expiresInSeconds * 1000 - TOKEN_REFRESH_WINDOW_MS,
            TOKEN_REFRESH_WINDOW_MS,
          ),
      };
    }),
    (token) => token.refreshAt,
    {
      onTimeout: (timeoutMs) =>
        new TokenRequestFailed({
          message: `MongoDB Atlas token exchange timed out after ${timeoutMs / 1000} s`,
        }),
    },
  ).pipe(Effect.map((token) => token.config));

  return (client) => Effect.provideService(cached, HttpClient.HttpClient, client);
};

/**
 * A layer that loads the client credentials when it is built, and whose
 * token cache exchanges them through the `HttpClient` it is built with. The
 * cache belongs to the layer value: every build that loads the same
 * credentials shares it.
 */
const cachedTokenLayer = (
  load: Effect.Effect<ResolvedClientCredentials, ConfigError>,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> => {
  let kept:
    | {
        readonly config: ResolvedClientCredentials;
        readonly resolveWith: ReturnType<typeof cachedTokenEffect>;
      }
    | undefined;
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const client = yield* HttpClient.HttpClient;
      const config = yield* load;
      if (
        kept === undefined ||
        kept.config.clientId !== config.clientId ||
        kept.config.apiBaseUrl !== config.apiBaseUrl ||
        !Equal.equals(kept.config.clientSecret, config.clientSecret)
      ) {
        kept = { config, resolveWith: cachedTokenEffect(config) };
      }
      return kept.resolveWith(client);
    }),
  );
};

/**
 * Layer from service-account client credentials (OAuth2 client_credentials).
 * Needs an `HttpClient` for the token exchange.
 */
export const fromClientCredentials = (
  config: ClientCredentialsConfig,
): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  cachedTokenLayer(
    Effect.map(
      checkBaseUrl("MongoDB Atlas apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) => ({
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        apiBaseUrl,
      }),
    ),
  );

/** Layer from an already-obtained bearer access token. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("MongoDB Atlas apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) => Effect.succeed({ accessToken: config.accessToken, apiBaseUrl }),
    ),
  );

/**
 * Reads MONGODB_ATLAS_CLIENT_ID + MONGODB_ATLAS_CLIENT_SECRET (required) and
 * MONGODB_ATLAS_API_BASE_URL (optional), exchanging them for a cached OAuth2
 * access token on first use. The environment is read once, when the layer is
 * built: a missing variable fails the layer with `ConfigError`.
 */
export const fromEnv = (): Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =>
  cachedTokenLayer(
    Effect.gen(function* () {
      const clientId = yield* EffectConfig.get("MONGODB_ATLAS_CLIENT_ID");
      const clientSecret = yield* EffectConfig.get("MONGODB_ATLAS_CLIENT_SECRET");
      if (!clientId || !clientSecret) {
        return yield* new ConfigError({
          message:
            "MONGODB_ATLAS_CLIENT_ID and MONGODB_ATLAS_CLIENT_SECRET environment variables are required",
        });
      }
      return {
        clientId,
        clientSecret: Redacted.make(clientSecret),
        apiBaseUrl: yield* checkBaseUrl(
          "MONGODB_ATLAS_API_BASE_URL",
          (yield* EffectConfig.get("MONGODB_ATLAS_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        ),
      };
    }),
  );

export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError, HttpClient.HttpClient> =
  /*@__PURE__*/ fromEnv();
