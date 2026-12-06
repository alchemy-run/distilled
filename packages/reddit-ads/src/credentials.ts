/**
 * Reddit Ads credentials -- hand-written.
 *
 * The Reddit Ads API v3 requires an OAuth 2.0 bearer token on every call,
 * sent as `Authorization: Bearer <accessToken>`. Every path is relative to
 * {@link Config.apiBaseUrl} (`https://ads-api.reddit.com/api/v3`).
 *
 * Reddit recommends setting a unique `User-Agent` string (for example
 * `platform:app-id:v1.0.0 (by /u/username)`) to avoid aggressive rate limits
 * applied to default HTTP client user agents.
 *
 * A layer reads and checks its configuration once, when it is built
 * ({@link check}), and fails there with `ConfigError`; no call fails for it
 * (`AGENTS.md` rule 18).
 */
import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** The Reddit Ads API v3 base URL (the spec's `servers` entry). */
export const DEFAULT_API_BASE_URL = "https://ads-api.reddit.com/api/v3";

export interface Config {
  /** OAuth 2.0 access token, sent as `Authorization: Bearer <token>`. */
  readonly accessToken: Redacted.Redacted<string>;
  /** Base URL with the API version, e.g. `https://ads-api.reddit.com/api/v3`. */
  readonly apiBaseUrl: string;
  /** Optional unique `User-Agent` header recommended by Reddit. */
  readonly userAgent?: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "RedditAdsCredentials",
  ) {}

/** An absolute http(s) URL with no credentials, query or fragment. */
const isBaseUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    (url.protocol === "https:" || url.protocol === "http:") &&
    url.username === "" &&
    url.password === "" &&
    url.search === "" &&
    url.hash === ""
  );
};

const trimSlash = (url: string): string => url.replace(/\/+$/, "");

/**
 * Check `config`: `apiBaseUrl` must be an absolute http(s) URL without
 * credentials, query or fragment, and `accessToken` must not be empty.
 * For a `Credentials` layer of your own, for example one that rotates tokens.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = trimSlash(config.apiBaseUrl);
  if (!isBaseUrl(apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `The configured Reddit Ads API base URL ${JSON.stringify(String(config.apiBaseUrl))} is not an absolute http(s) URL without credentials, query or fragment`,
      }),
    );
  }
  if (Redacted.value(config.accessToken).trim() === "") {
    return Effect.fail(
      new ConfigError({ message: "The Reddit Ads access token must not be empty" }),
    );
  }
  const userAgent = config.userAgent?.trim();
  return Effect.succeed({
    accessToken: config.accessToken,
    apiBaseUrl,
    ...(userAgent ? { userAgent } : {}),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Layer from a redacted access token, with optional `userAgent` and `apiBaseUrl`. */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly userAgent?: string;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      accessToken: config.accessToken,
      apiBaseUrl: trimSlash(config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      ...(config.userAgent !== undefined ? { userAgent: config.userAgent } : {}),
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("REDDIT_ADS_ACCESS_TOKEN"),
  userAgent: /*@__PURE__*/ EffectConfig.String("REDDIT_ADS_USER_AGENT").pipe(EffectConfig.option),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("REDDIT_ADS_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `REDDIT_ADS_ACCESS_TOKEN` (required), `REDDIT_ADS_USER_AGENT`
 * (optional), and `REDDIT_ADS_API_BASE_URL` (optional, default
 * {@link DEFAULT_API_BASE_URL}) through Effect `Config`.
 *
 * Configuration is read and checked once, when the layer is built: a problem
 * fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) =>
        new ConfigError({
          message: `Reddit Ads credentials require REDDIT_ADS_ACCESS_TOKEN: ${cause.message}`,
        }),
    ),
    /*@__PURE__*/ Effect.map(({ accessToken, userAgent, apiBaseUrl }): Config => {
      const ua = Option.getOrUndefined(userAgent);
      return {
        accessToken,
        apiBaseUrl: trimSlash(apiBaseUrl),
        ...(ua !== undefined ? { userAgent: ua } : {}),
      };
    }),
  ),
);
