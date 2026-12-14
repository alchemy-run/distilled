/**
 * Expo Push credentials -- hand-written.
 *
 * The push API (https://exp.host/--/api/v2/push) needs no credentials by
 * default. A project that turns on "enhanced security for push
 * notifications" (https://expo.dev/settings/access-tokens) must send an
 * Expo access token as `Authorization: Bearer <token>`; a request without
 * one then fails with `UNAUTHORIZED`
 * (https://docs.expo.dev/push-notifications/sending-notifications/#additional-security).
 * It is the same kind of token EAS and eas-cli use (`EXPO_TOKEN`).
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a token that cannot go into a header, or a base URL that
 * is not an http(s) origin, is a `ConfigError` at setup, and no call fails
 * for it (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The push API's origin; operations post to `<origin>/--/api/v2/push/...`. */
export const DEFAULT_BASE_URL = "https://exp.host";

export interface Config {
  /** Expo access token, required once enhanced push security is on. */
  readonly accessToken?: Redacted.Redacted<string> | undefined;
  readonly baseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "ExpoPushCredentials",
  ) {}

/** A header value: visible ASCII, no spaces. */
const HEADER_VALUE = /^[\x21-\x7e]+$/;

/**
 * Check `config`: fails with `ConfigError` for an access token that cannot
 * go into a header, and for a base URL that is not an http(s) origin. For a
 * `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (config.accessToken !== undefined && !HEADER_VALUE.test(Redacted.value(config.accessToken))) {
    return Effect.fail(
      new ConfigError({
        message: "The Expo access token must be printable ASCII with no spaces",
      }),
    );
  }
  const baseUrl = originFromConfig("Expo push base URL", config.baseUrl);
  if (typeof baseUrl !== "string") return Effect.fail(baseUrl);
  // The one place that says a Config is checked.
  return Effect.succeed({ ...config, baseUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // An empty EXPO_TOKEN is no token.
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("EXPO_TOKEN").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(undefined),
    /*@__PURE__*/ EffectConfig.map((token: Redacted.Redacted<string> | undefined) =>
      token === undefined || Redacted.value(token) === "" ? undefined : token,
    ),
  ),
});

/**
 * Credentials from `EXPO_TOKEN` (optional): an Expo access token from
 * https://expo.dev/settings/access-tokens. Without it, requests go without
 * an `Authorization` header, which works until the project turns on
 * enhanced push security. The environment is read, and the value checked,
 * once: when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () => new ConfigError({ message: "EXPO_TOKEN could not be read" }),
      ),
    ),
    ({ accessToken }) => ({ accessToken, baseUrl: DEFAULT_BASE_URL }),
  ),
);

/**
 * Layer from an optional redacted access token and base URL. `credentials()`
 * sends requests without a token.
 */
export const credentials = (
  config: {
    readonly accessToken?: Redacted.Redacted<string>;
    readonly baseUrl?: string;
  } = {},
): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      accessToken: config.accessToken,
      baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
    }),
  );
