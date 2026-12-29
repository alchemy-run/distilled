/**
 * Telegram credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request.
 * The token is the bot token @BotFather issues (`123456789:AAH...`). The Bot
 * API takes it in the path of every request
 * (`https://api.telegram.org/bot<token>/<method>`), so the protocol builds
 * the base URL from it (see protocol.ts).
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing token, or one that is not a bot token and so
 * would change the request path, is a `ConfigError` at setup, and no call
 * fails for it (`AGENTS.md` rule 18).
 *
 * `apiBaseUrl` points the SDK at a local Bot API server
 * (https://github.com/tdlib/telegram-bot-api) instead of api.telegram.org.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.telegram.org";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "TelegramCredentials",
  ) {}

/** A bot token: the bot's numeric id, a colon, and the secret part. */
const BOT_TOKEN = /^\d+:[A-Za-z0-9_-]+$/;

/**
 * Check `config`: fails with `ConfigError` for a token that is not a bot
 * token (it goes into the request path, so a `/` or `?` in it would address
 * another URL) and for a base URL that is not an http(s) URL. For a
 * `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (!BOT_TOKEN.test(Redacted.value(config.token))) {
    return Effect.fail(
      new ConfigError({
        message:
          "The Telegram bot token must look like 123456789:AAH... (the token @BotFather issues)",
      }),
    );
  }
  if (!/^https?:\/\/[^/?#]+(\/[^?#]*)?$/.test(config.apiBaseUrl)) {
    return Effect.fail(
      new ConfigError({
        message: `The Telegram API base URL must be an http(s) URL with no query, got "${config.apiBaseUrl}"`,
      }),
    );
  }
  // The one place that says a Config is checked.
  return Effect.succeed({
    token: config.token,
    apiBaseUrl: config.apiBaseUrl.replace(/\/+$/, ""),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("TELEGRAM_BOT_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("TELEGRAM_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Credentials from `TELEGRAM_BOT_TOKEN` (required) and
 * `TELEGRAM_API_BASE_URL` (optional, for a local Bot API server). The
 * environment is read, and the values checked, once: when the layer is
 * built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "TELEGRAM_BOT_TOKEN environment variable is required" }),
    ),
  ),
);

/** Layer from a redacted bot token + optional base URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token: config.token,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );
