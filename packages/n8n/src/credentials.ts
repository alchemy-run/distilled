import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
/**
 * n8n credentials -- hand-written.
 *
 * Every n8n instance, on n8n Cloud (`https://<name>.app.n8n.cloud`) or
 * self-hosted, serves its own Public API at `<instance>/api/v1`, so there is
 * no default host: the instance's origin is part of the configuration. Auth
 * is an API key (Settings > n8n API), sent as `X-N8N-API-KEY`.
 *
 * The `Credentials` service holds an *effect* that resolves
 * `{ apiKey, apiBaseUrl }` per request, on the calling fiber.
 *
 * A layer here reads and checks its configuration when it is built: a
 * missing key, a missing instance URL, or one that is more than an origin
 * (core `originFromConfig`) is a `ConfigError` at setup, and no call fails
 * for it (`AGENTS.md` rule 18).
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** Where the Public API lives on an instance. */
export const API_PATH = "/api/v1";

export interface Config {
  /** An n8n API key. */
  readonly apiKey: Redacted.Redacted<string>;
  /** The instance's Public API base URL: its origin followed by {@link API_PATH}. */
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("N8nCredentials") {}

/**
 * The checked configuration, or the `ConfigError` refusing the instance URL.
 * `baseUrl` is the instance's origin (`https://your-name.app.n8n.cloud`,
 * `http://localhost:5678`); a host alone gets `https://`.
 */
const check = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrl: string;
}): Effect.Effect<Effect.Effect<Config>, ConfigError> => {
  const origin = originFromConfig("n8n instance URL", config.baseUrl);
  return origin instanceof ConfigError
    ? Effect.fail(origin)
    : Effect.succeed(Effect.succeed({ apiKey: config.apiKey, apiBaseUrl: `${origin}${API_PATH}` }));
};

/** Credentials from a redacted API key and the instance's origin. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrl: string;
}): Layer.Layer<Credentials, ConfigError> => Layer.effect(Credentials, check(config));

/**
 * Reads `N8N_API_KEY` and `N8N_BASE_URL` (the instance's origin), both
 * required, once: when the layer is built. A missing value or an instance
 * URL that is more than an origin fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = process.env.N8N_API_KEY;
    const baseUrl = process.env.N8N_BASE_URL;

    if (!apiKey) {
      return yield* new ConfigError({ message: "N8N_API_KEY environment variable is required" });
    }
    if (!baseUrl) {
      return yield* new ConfigError({
        message: "N8N_BASE_URL environment variable is required (the n8n instance's URL)",
      });
    }

    return yield* check({ apiKey: Redacted.make(apiKey), baseUrl });
  }),
);
