/**
 * Cubicle credentials. Every signed-in call sends one token as
 * `Authorization: Bearer`: an organization's API key (`cbk_...`) or a
 * sign-in session (`jvs_...`).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.cubicle.sh";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "CubicleCredentials",
  ) {}

/** The base URL of the calls that send no credentials. Every layer here sets it. */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "CubicleApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const fromToken = (
  token: Redacted.Redacted<string>,
  apiBaseUrl: string = DEFAULT_API_BASE_URL,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Cubicle apiBaseUrl", apiBaseUrl), (baseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ token, apiBaseUrl: baseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(baseUrl)),
      ),
    ),
  );

/** Layer from an organization's API key. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> => fromToken(config.apiKey, config.apiBaseUrl);

/**
 * Layer from a sign-in session, the token `getDeviceToken` returns. API keys,
 * members and sessions are managed with a session; those calls refuse API keys.
 */
export const fromSessionToken = (config: {
  readonly sessionToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> => fromToken(config.sessionToken, config.apiBaseUrl);

/**
 * Reads CB_SDK_API_KEY and the optional CB_SDK_API_URL, the variables of
 * Cubicle's own SDK.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("CB_SDK_API_KEY");
    if (!apiKey) {
      return yield* new ConfigError({
        message: "CB_SDK_API_KEY environment variable is required",
      });
    }
    return fromToken(Redacted.make(apiKey), yield* EffectConfig.get("CB_SDK_API_URL"));
  }),
);
