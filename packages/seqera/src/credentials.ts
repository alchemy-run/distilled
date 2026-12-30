/**
 * Seqera Platform credentials -- hand-written.
 *
 * A call needs the API endpoint and an access token, sent as
 * `Authorization: Bearer <token>`: a personal access token
 * (https://docs.seqera.io/platform-cloud/api/overview#authentication) or a
 * service account's token. The environment variables are the ones Seqera's
 * own CLI reads (https://github.com/seqeralabs/tower-cli).
 *
 * The endpoint defaults to Seqera Cloud. An Enterprise installation serves the
 * API under a path of its own host (`https://seqera.example.com/api`), so the
 * endpoint may have a path.
 *
 * A layer reads and checks its configuration when it is built ({@link check})
 * and fails there with `ConfigError`; no call fails for it (`AGENTS.md`
 * rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Seqera Cloud, the endpoint calls go to when no `apiBaseUrl` is given. */
export const DEFAULT_API_BASE_URL = "https://api.cloud.seqera.io";

export interface Config {
  /** Personal or service account access token. */
  readonly accessToken: Redacted.Redacted<string>;
  /** The API endpoint, with its path if it has one, without a trailing `/`. */
  readonly apiBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "SeqeraCredentials",
  ) {}

/**
 * Check `config`: `apiBaseUrl` must be an http(s) URL with no user, query or
 * fragment (operation paths are appended to it), and the token must not be
 * empty. For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const refuse = (message: string) => Effect.fail(new ConfigError({ message }));
  if (Redacted.value(config.accessToken).trim() === "") {
    return refuse("The Seqera access token must not be empty");
  }
  const apiBaseUrl = config.apiBaseUrl.trim().replace(/\/+$/, "");
  if (!URL.canParse(apiBaseUrl)) return refuse("The Seqera API endpoint is not a URL");
  const url = new URL(apiBaseUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return refuse("The Seqera API endpoint must use https:// or http://");
  }
  if (url.username || url.password || /[?#]/.test(apiBaseUrl)) {
    return refuse("The Seqera API endpoint must have no user, query or fragment");
  }
  // The one place that says a Config is checked.
  return Effect.succeed({ accessToken: config.accessToken, apiBaseUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

/** Calls with an access token, to `apiBaseUrl` (default Seqera Cloud). */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      accessToken: config.accessToken,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  accessToken: /*@__PURE__*/ EffectConfig.Redacted("TOWER_ACCESS_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL)(
    /*@__PURE__*/ EffectConfig.String("TOWER_API_ENDPOINT"),
  ),
});

/**
 * Credentials from `TOWER_ACCESS_TOKEN` (required) and `TOWER_API_ENDPOINT`
 * (optional, default Seqera Cloud). They are read through
 * `@distilled.cloud/core/config`, so a provided `ConfigProvider` supplies
 * them, and checked once, when the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      (cause) => new ConfigError({ message: `TOWER_ACCESS_TOKEN is required: ${cause.message}` }),
    ),
  ),
);
