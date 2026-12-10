import { ConfigError } from "@distilled.cloud/core/errors";
/**
 * Braintrust credentials -- hand-written.
 *
 * The `Credentials` service holds an effect that resolves the current
 * credentials on every request (the protocol resolves it per request on the
 * calling fiber).
 *
 * A layer here reads and checks its configuration when it is built: a missing
 * or blank `BRAINTRUST_API_KEY` or malformed `BRAINTRUST_API_URL` is a
 * `ConfigError` at setup, and no call fails for it.
 */
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.braintrust.dev";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

const normalizeBaseUrl = (raw: string): Effect.Effect<string, ConfigError> => {
  const trimmed = raw.trim().replace(/\/+$/, "");
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return Effect.fail(
        new ConfigError({ message: `BRAINTRUST_API_URL must use http(s): ${raw}` }),
      );
    }
    return Effect.succeed(trimmed);
  } catch {
    return Effect.fail(new ConfigError({ message: `Invalid BRAINTRUST_API_URL: ${raw}` }));
  }
};

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "BraintrustCredentials",
  ) {}

/** Layer from a redacted API key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      if (Redacted.value(config.apiKey).trim().length === 0) {
        return yield* new ConfigError({ message: "Braintrust API key must not be empty" });
      }
      const apiBaseUrl = yield* normalizeBaseUrl(config.apiBaseUrl ?? DEFAULT_API_BASE_URL);
      return Effect.succeed({
        apiKey: config.apiKey,
        apiBaseUrl,
      });
    }),
  );

/**
 * Reads `BRAINTRUST_API_KEY` (required) and `BRAINTRUST_API_URL` /
 * `BRAINTRUST_API_BASE_URL` (optional), once when the layer is built.
 * A missing or invalid value fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = process.env.BRAINTRUST_API_KEY?.trim();

    if (!apiKey) {
      return yield* new ConfigError({
        message: "BRAINTRUST_API_KEY environment variable is required",
      });
    }

    const apiBaseUrl = yield* normalizeBaseUrl(
      process.env.BRAINTRUST_API_URL ?? process.env.BRAINTRUST_API_BASE_URL ?? DEFAULT_API_BASE_URL,
    );

    return Effect.succeed({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl,
    });
  }),
);
