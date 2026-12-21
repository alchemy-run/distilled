/**
 * Clowder credentials -- hand-written.
 *
 * Clowder is self-hosted, so there is no default host: `url` is the
 * instance's own URL (for example `https://clowder.example.com`) and the API
 * is served under its `/api/v1` path. The protocol sends the key as the
 * `x-api-key` header (the spec's `apiKey` security scheme). Create a key in
 * the dashboard under Settings > API keys.
 *
 * `CLOWDER_URL` and `CLOWDER_API_KEY` are the variables Clowder's own Alchemy
 * provider reads. A layer reads and checks them once, when it is built
 * ({@link check}), and fails there with `ConfigError`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  /** Instance URL, without the `/api/v1` suffix. */
  readonly url: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "ClowderCredentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` unless `url` is an http(s) URL,
 * and drops its trailing slashes. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const url = config.url.replace(/\/+$/, "");
  const protocol = URL.canParse(url) ? new URL(url).protocol : undefined;

  if (protocol !== "https:" && protocol !== "http:") {
    return Effect.fail(
      new ConfigError({ message: "The Clowder URL must be an http(s) URL", key: "CLOWDER_URL" }),
    );
  }

  // The one place that says a Config is checked.
  return Effect.succeed({ apiKey: config.apiKey, url } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("CLOWDER_API_KEY"),
  url: /*@__PURE__*/ EffectConfig.String("CLOWDER_URL"),
});

/** Reads `CLOWDER_URL` and `CLOWDER_API_KEY` (both required). */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({
          message: "CLOWDER_URL and CLOWDER_API_KEY environment variables are required",
        }),
    ),
  ),
);

/** Credentials for a known instance. */
export const credentials = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  layer(Effect.succeed(config));
