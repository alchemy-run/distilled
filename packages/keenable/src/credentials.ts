/**
 * Keenable credentials -- hand-written.
 *
 * Keenable takes an API key (`keen_...`, from
 * https://app.keenable.ai/console/api-keys) in the `X-API-Key` header. The
 * keyless operations (`searchPublic`, `fetchPagesPublic`) and the
 * pay-per-request ones (`searchX402`, ...) need no `Credentials`; they read
 * only the API origin from it when a layer provides one.
 *
 * A layer reads and checks its configuration when it is built and fails there
 * with `ConfigError` (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.keenable.ai";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  /** API origin. Operation paths carry `/v1` or `/v2`. */
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "KeenableCredentials",
  ) {}

/**
 * Check a configuration: the key is set, and `apiBaseUrl` names an origin
 * with no path. For a `Credentials` layer of your own.
 */
export const check = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string | undefined;
}): Effect.Effect<EffectConfig.Checked<Config>, ConfigError> => {
  if (Redacted.value(config.apiKey).trim() === "") {
    return Effect.fail(new ConfigError({ message: "The Keenable API key is empty" }));
  }
  const origin = originFromConfig("Keenable apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL);
  return typeof origin === "string"
    ? Effect.succeed({
        apiKey: config.apiKey,
        apiBaseUrl: origin,
      } as EffectConfig.Checked<Config>)
    : Effect.fail(origin);
};

/** Credentials from an API key, with an optional API origin. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, Effect.map(check(config), Effect.succeed));

/** Credentials from `KEENABLE_API_KEY` and, when set, `KEENABLE_API_BASE_URL`. */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("KEENABLE_API_KEY");
    if (!apiKey) {
      return yield* new ConfigError({
        message: "KEENABLE_API_KEY environment variable is required",
      });
    }
    const config = yield* check({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl: yield* EffectConfig.get("KEENABLE_API_BASE_URL"),
    });
    return Effect.succeed(config);
  }),
);
