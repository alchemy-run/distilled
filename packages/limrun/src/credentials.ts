/**
 * Limrun credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, baseUrl, stsBaseUrl }` per
 * request; the protocol sends the key as `Authorization: Bearer <key>`. The
 * env names match Limrun's official clients: `LIM_API_KEY`, `LIMRUN_BASE_URL`
 * for the control plane and `LIMRUN_STS_BASE_URL` for the token service that
 * serves access tokens.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { TokenRequestFailed } from "./errors.ts";

/** Limrun's control-plane API. */
export const DEFAULT_BASE_URL = "https://api.limrun.com";

/** Limrun's token service, which creates and revokes access tokens. */
export const DEFAULT_STS_BASE_URL = "https://sts.limrun.com";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  /** Control-plane base URL, without a trailing slash. */
  readonly baseUrl: string;
  /** Token-service base URL, without a trailing slash. */
  readonly stsBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "LimrunCredentials",
  ) {}

const trimUrl = (url: string): string => url.replace(/\/+$/, "");

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("LIM_API_KEY"),
  baseUrl: /*@__PURE__*/ EffectConfig.String("LIMRUN_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_BASE_URL),
  ),
  stsBaseUrl: /*@__PURE__*/ EffectConfig.String("LIMRUN_STS_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_STS_BASE_URL),
  ),
});

/**
 * Reads `LIM_API_KEY` (required), `LIMRUN_BASE_URL` and
 * `LIMRUN_STS_BASE_URL` (optional).
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.map(({ apiKey, baseUrl, stsBaseUrl }) => ({
        apiKey,
        baseUrl: trimUrl(baseUrl),
        stsBaseUrl: trimUrl(stsBaseUrl),
      })),
      /*@__PURE__*/ Effect.mapError(
        () => new ConfigError({ message: "LIM_API_KEY environment variable is required" }),
      ),
    ),
    (config) => Effect.succeed(config),
  ),
);

// =============================================================================
// Guest API: one macOS instance
// =============================================================================

export interface InstanceConnectionConfig {
  /** The instance's guest API root (`status.apiUrl`), without a trailing slash. */
  readonly apiUrl: string;
  /** The instance's control token (`status.token`), sent as `Authorization: Bearer`. */
  readonly token: Redacted.Redacted<string>;
}

/**
 * The macOS instance the guest API (`@distilled.cloud/limrun/macos`)
 * addresses, resolved per request like {@link Credentials}, so a layer can
 * hand out a fresh token. Provide it around the calls for one instance.
 */
export class InstanceConnection
  extends /*@__PURE__*/ Context.Service<
    InstanceConnection,
    Effect.Effect<InstanceConnectionConfig>
  >()("LimrunInstanceConnection") {}

const isHttpUrl = (value: string): boolean =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);

/**
 * Addresses the guest API calls below it to one instance. The URL is
 * checked once, when the layer is built: one that is not an http(s) URL
 * fails with `ConfigError`.
 */
export const instanceConnection = (
  config: InstanceConnectionConfig,
): Layer.Layer<InstanceConnection, ConfigError> =>
  Layer.effect(
    InstanceConnection,
    isHttpUrl(config.apiUrl)
      ? Effect.succeed(Effect.succeed({ apiUrl: trimUrl(config.apiUrl), token: config.token }))
      : Effect.fail(new ConfigError({ message: "Limrun instance apiUrl must be an http(s) URL" })),
  );

/** Credentials from a redacted API key and optional base URLs. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrl?: string;
  readonly stsBaseUrl?: string;
}): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    Effect.succeed({
      apiKey: config.apiKey,
      baseUrl: trimUrl(config.baseUrl ?? DEFAULT_BASE_URL),
      stsBaseUrl: trimUrl(config.stsBaseUrl ?? DEFAULT_STS_BASE_URL),
    }),
  );

// =============================================================================
// Token service: workload identity federation
// =============================================================================

export interface TokenServiceConfig {
  /** Token-service base URL, without a trailing slash. */
  readonly stsBaseUrl: string;
}

/**
 * The token service the workload-identity exchange (`@distilled.cloud/limrun/sts`)
 * calls. The exchange sends no Limrun credential, so it needs only this URL.
 */
export class TokenService
  extends /*@__PURE__*/ Context.Service<TokenService, Effect.Effect<TokenServiceConfig>>()(
    "LimrunTokenService",
  ) {}

/**
 * Addresses the token exchange to `stsBaseUrl` (default
 * {@link DEFAULT_STS_BASE_URL}). A URL that is not http(s) fails the layer
 * with `ConfigError`.
 */
export const tokenService = (
  config: { readonly stsBaseUrl?: string } = {},
): Layer.Layer<TokenService, ConfigError> => {
  const stsBaseUrl = config.stsBaseUrl ?? DEFAULT_STS_BASE_URL;
  return Layer.effect(
    TokenService,
    isHttpUrl(stsBaseUrl)
      ? Effect.succeed(Effect.succeed({ stsBaseUrl: trimUrl(stsBaseUrl) }))
      : Effect.fail(new ConfigError({ message: "Limrun stsBaseUrl must be an http(s) URL" })),
  );
};

/** Reads `LIMRUN_STS_BASE_URL` (optional). */
export const TokenServiceFromEnv: Layer.Layer<TokenService, ConfigError> =
  /*@__PURE__*/ Layer.unwrap(
    /*@__PURE__*/ EffectConfig.String("LIMRUN_STS_BASE_URL").pipe(
      /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_STS_BASE_URL),
      /*@__PURE__*/ Effect.map((stsBaseUrl) => tokenService({ stsBaseUrl })),
      /*@__PURE__*/ Effect.mapError(
        () => new ConfigError({ message: "LIMRUN_STS_BASE_URL could not be read" }),
      ),
    ),
  );

// =============================================================================
// Workload identity federation
// =============================================================================

const MAX_REFRESH_LEAD_MS = 60_000;

/**
 * Credentials from workload identity federation: each call that finds no
 * fresh Limrun token reads `subjectToken`, exchanges it at the token service
 * for the binding `bindingId`, and sends the result as the API key. The
 * token is reused until `min(60 s, 20% of its lifetime)` before it expires;
 * concurrent calls on a cold or stale cache share one exchange (core
 * `refreshing`). A failed read or exchange fails the call with
 * {@link TokenRequestFailed}.
 */
export const fromWorkloadIdentity = <E>(config: {
  readonly bindingId: string;
  readonly subjectToken: Effect.Effect<Redacted.Redacted<string>, E>;
  readonly baseUrl?: string;
  readonly stsBaseUrl?: string;
}): Layer.Layer<Credentials, never, HttpClient.HttpClient> => {
  const baseUrl = trimUrl(config.baseUrl ?? DEFAULT_BASE_URL);
  const stsBaseUrl = trimUrl(config.stsBaseUrl ?? DEFAULT_STS_BASE_URL);
  const mint = Effect.gen(function* () {
    const start = yield* Clock.currentTimeMillis;
    const subject = yield* config.subjectToken.pipe(
      Effect.mapError(
        (cause) =>
          new TokenRequestFailed({ message: "reading the workload identity token failed", cause }),
      ),
    );
    const { exchangeToken } = yield* loadModule(() => import("./services/sts.ts")).pipe(
      Effect.mapError((cause) => new TokenRequestFailed({ message: cause.message, cause })),
    );
    const issued = yield* exchangeToken({
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      subject_token: subject,
      audience: config.bindingId,
    }).pipe(
      Effect.provideService(TokenService, Effect.succeed({ stsBaseUrl })),
      Effect.mapError(
        (cause) =>
          new TokenRequestFailed({
            message: `the Limrun token exchange failed with ${cause._tag}`,
            code: cause._tag,
            cause,
          }),
      ),
    );
    const lifetimeMs = issued.expires_in * 1000;
    if (
      issued.token_type.toLowerCase() !== "bearer" ||
      !Number.isInteger(issued.expires_in) ||
      issued.expires_in < 1
    ) {
      return yield* new TokenRequestFailed({
        message: "the Limrun token exchange returned no usable bearer token",
      });
    }
    return {
      apiKey: Redacted.isRedacted(issued.access_token)
        ? issued.access_token
        : Redacted.make(issued.access_token),
      refreshAt: start + lifetimeMs - Math.min(MAX_REFRESH_LEAD_MS, lifetimeMs * 0.2),
    };
  });
  const token = refreshing(mint, (issued) => issued.refreshAt, {
    onTimeout: (timeoutMs) =>
      new TokenRequestFailed({
        message: `the Limrun token exchange timed out after ${timeoutMs / 1000} s`,
      }),
  });
  return Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const client = yield* HttpClient.HttpClient;
      return token.pipe(
        Effect.provideService(HttpClient.HttpClient, client),
        Effect.map(({ apiKey }): Config => ({ apiKey, baseUrl, stsBaseUrl })),
      );
    }),
  );
};
