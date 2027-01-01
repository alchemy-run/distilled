/**
 * Instabox credentials. Every signed-in call sends one token as
 * `Authorization: Bearer`: an API key (`ibk_...`), a session access token or
 * an OAuth access token (`iboa_...`).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.instabox.sh";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "InstaboxCredentials",
  ) {}

/** The base URL of the calls that send no credentials. Every layer here sets it. */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "InstaboxApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

/** The base URL for calls that send no credentials, such as signing in. */
export const fromApiBaseUrl = (apiBaseUrl: string): Layer.Layer<never, ConfigError> =>
  Layer.effect(
    ApiBaseUrl,
    Effect.map(checkBaseUrl("Instabox apiBaseUrl", apiBaseUrl), Effect.succeed),
  );

const fromToken = (
  token: Redacted.Redacted<string>,
  apiBaseUrl: string = DEFAULT_API_BASE_URL,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Instabox apiBaseUrl", apiBaseUrl), (baseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ token, apiBaseUrl: baseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(baseUrl)),
      ),
    ),
  );

/** Layer from an API key. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> => fromToken(config.apiKey, config.apiBaseUrl);

/**
 * Layer from a session or OAuth access token. Keys, billing, sign-in
 * settings and other account routes take a session token and refuse API keys.
 */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> => fromToken(config.accessToken, config.apiBaseUrl);

const fromEnv = (key: string): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.gen(function* () {
      const token = yield* EffectConfig.get(key);
      if (!token) {
        return yield* new ConfigError({ message: `${key} environment variable is required` });
      }
      return fromToken(Redacted.make(token), yield* EffectConfig.get("INSTABOX_API_URL"));
    }),
  );

/** Reads INSTABOX_API_KEY and the optional INSTABOX_API_URL. */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> =
  /*@__PURE__*/ fromEnv("INSTABOX_API_KEY");
