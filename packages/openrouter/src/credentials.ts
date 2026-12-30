/**
 * OpenRouter credentials -- hand-written.
 *
 * One bearer key. An API key (https://openrouter.ai/settings/keys) calls the
 * models; the account operations (keys, guardrails, workspaces, credits) take
 * a management key (https://openrouter.ai/settings/management-keys) in the
 * same place.
 *
 * A layer reads and checks its configuration when it is built and fails there
 * with `ConfigError`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://openrouter.ai/api/v1";

/** The calling app, for OpenRouter's rankings and analytics. */
export interface App {
  /** The app's URL, which identifies it. Sent as `HTTP-Referer`. */
  readonly url?: string | undefined;
  /** Its display name. Sent as `X-OpenRouter-Title`. */
  readonly title?: string | undefined;
  /** Marketplace categories, e.g. `cli-agent`. Sent as `X-OpenRouter-Categories`. */
  readonly categories?: ReadonlyArray<string> | undefined;
}

export interface Config {
  /** Sent as `Authorization: Bearer`. */
  readonly apiKey: Redacted.Redacted<string>;
  /** API root, `/api/v1` included. */
  readonly apiBaseUrl: string;
  readonly app?: App | undefined;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "OpenRouterCredentials",
  ) {}

export interface ConfigInput {
  readonly apiKey: Redacted.Redacted<string>;
  /** Default {@link DEFAULT_API_BASE_URL}. */
  readonly apiBaseUrl?: string | undefined;
  readonly app?: App | undefined;
}

const refuse = (message: string) => Effect.fail(new ConfigError({ message }));

/**
 * Check a configuration: the key is set, and `apiBaseUrl` is an `http(s)`
 * URL with no query or fragment. For a `Credentials` layer of your own.
 */
export const check = (
  config: ConfigInput,
): Effect.Effect<EffectConfig.Checked<Config>, ConfigError> => {
  if (Redacted.value(config.apiKey).trim() === "") return refuse("The OpenRouter API key is empty");
  const given = config.apiBaseUrl ?? DEFAULT_API_BASE_URL;
  const url = URL.canParse(given) ? new URL(given) : undefined;
  if (
    url === undefined ||
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    url.search !== "" ||
    url.hash !== "" ||
    url.username !== "" ||
    url.password !== ""
  ) {
    return refuse(
      "The OpenRouter apiBaseUrl must be an http(s) URL with no user, query or fragment, such as https://openrouter.ai/api/v1",
    );
  }
  return Effect.succeed({
    apiKey: config.apiKey,
    apiBaseUrl: url.href.replace(/\/+$/, ""),
    app: config.app,
  } as EffectConfig.Checked<Config>);
};

/** Credentials from an API key or a management key. */
export const fromApiKey = (config: ConfigInput): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, Effect.map(check(config), Effect.succeed));

/** Credentials from `OPENROUTER_API_KEY` and, when set, `OPENROUTER_BASE_URL`. */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("OPENROUTER_API_KEY");
    if (!apiKey) {
      return yield* new ConfigError({
        message: "OPENROUTER_API_KEY environment variable is required",
      });
    }
    const config = yield* check({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl: (yield* EffectConfig.get("OPENROUTER_BASE_URL")) || undefined,
    });
    return Effect.succeed(config);
  }),
);
