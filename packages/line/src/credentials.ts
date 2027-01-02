/**
 * LINE credentials -- hand-written.
 *
 * Every LINE API but one authenticates with a channel access token, sent as
 * `Authorization: Bearer <token>`. The `Credentials` service resolves
 * `{ channelAccessToken, apiBaseUrl, dataBaseUrl }` per request:
 *
 *   - `apiBaseUrl` (`https://api.line.me`) serves almost every operation;
 *   - `dataBaseUrl` (`https://api-data.line.me`) serves the operations the
 *     spec puts on the data host: message content, rich menu images and the
 *     audience uploads.
 *
 * `LINE_CHANNEL_ACCESS_TOKEN` holds the token; `LINE_API_BASE_URL` and
 * `LINE_API_DATA_BASE_URL` point at other hosts (a mock server). A
 * short-lived or stateless token expires: `LineOAuth.appCredentials`
 * (`@distilled.cloud/line/OAuth`) gets a stateless token from the channel ID
 * and secret and renews it.
 *
 * The Channel Access Token API is the exception: it issues, verifies and
 * revokes channel access tokens, so it takes the channel's id and secret (or
 * a signed JWT) in the request itself and sends no token. Its operations
 * read only a base URL, from {@link ChannelAccessTokenEndpoint}, which
 * defaults to `https://api.line.me` and needs no layer.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenRequestFailed } from "@distilled.cloud/core/oauth";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The host of every LINE API (the documents' `servers` entry). */
export const DEFAULT_API_BASE_URL = "https://api.line.me";

/** The host the documents name for content downloads and uploads. */
export const DEFAULT_DATA_BASE_URL = "https://api-data.line.me";

export interface Config {
  /** A channel access token (long-lived, short-lived, v2.1 or stateless). */
  readonly channelAccessToken: Redacted.Redacted<string>;
  /** API origin, without a trailing slash. */
  readonly apiBaseUrl: string;
  /** Data API origin, without a trailing slash. */
  readonly dataBaseUrl: string;
}

/** `LineOAuth.appCredentials` fails with `TokenRequestFailed` when LINE refuses the channel token request. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenRequestFailed>>()(
    "LineCredentials",
  ) {}

/** The base URL of the Channel Access Token API. */
export interface EndpointConfig {
  /** API origin, without a trailing slash. */
  readonly apiBaseUrl: string;
}

/**
 * Where the Channel Access Token API's operations go. Its default is
 * {@link DEFAULT_API_BASE_URL}, so they need no layer; provide
 * {@link channelAccessTokenEndpoint} to send them elsewhere.
 */
export const ChannelAccessTokenEndpoint = /*@__PURE__*/ Context.Reference<
  Effect.Effect<EndpointConfig>
>("LineChannelAccessTokenEndpoint", {
  defaultValue: () => Effect.succeed({ apiBaseUrl: DEFAULT_API_BASE_URL }),
});

/** The checked origin, or the `ConfigError` refusing it. */
const origin = (label: string, url: string): Effect.Effect<string, ConfigError> => {
  const checked = originFromConfig(label, url);
  return typeof checked === "string" ? Effect.succeed(checked) : Effect.fail(checked);
};

/** The checked configuration, or the `ConfigError` refusing a base URL. */
const check = (config: {
  readonly channelAccessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string | undefined;
  readonly dataBaseUrl?: string | undefined;
}): Effect.Effect<Effect.Effect<Config>, ConfigError> =>
  Effect.all({
    apiBaseUrl: origin("LINE API base URL", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
    dataBaseUrl: origin("LINE data API base URL", config.dataBaseUrl ?? DEFAULT_DATA_BASE_URL),
  }).pipe(
    Effect.map(({ apiBaseUrl, dataBaseUrl }) =>
      Effect.succeed({ channelAccessToken: config.channelAccessToken, apiBaseUrl, dataBaseUrl }),
    ),
  );

/**
 * Reads `LINE_CHANNEL_ACCESS_TOKEN` (required), `LINE_API_BASE_URL` and
 * `LINE_API_DATA_BASE_URL` (optional), once: when the layer is built. A
 * missing token or a bad base URL fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ EffectConfig.all({
    channelAccessToken: /*@__PURE__*/ EffectConfig.Redacted("LINE_CHANNEL_ACCESS_TOKEN"),
    apiBaseUrl: /*@__PURE__*/ EffectConfig.String("LINE_API_BASE_URL").pipe(
      /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
    ),
    dataBaseUrl: /*@__PURE__*/ EffectConfig.String("LINE_API_DATA_BASE_URL").pipe(
      /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_DATA_BASE_URL),
    ),
  }).pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({ message: "LINE_CHANNEL_ACCESS_TOKEN environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.flatMap(check),
  ),
);

/** Credentials from a redacted channel access token and optional base URLs. */
export const fromChannelAccessToken = (config: {
  readonly channelAccessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly dataBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> => Layer.effect(Credentials, check(config));

/**
 * Sends the Channel Access Token API's operations to another origin. A bad
 * URL fails the layer with `ConfigError`.
 */
export const channelAccessTokenEndpoint = (config: {
  readonly apiBaseUrl: string;
}): Layer.Layer<never, ConfigError> =>
  Layer.effect(
    ChannelAccessTokenEndpoint,
    origin("LINE API base URL", config.apiBaseUrl).pipe(
      Effect.map((apiBaseUrl) => Effect.succeed({ apiBaseUrl })),
    ),
  );
