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
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:"))
    ) {
      return Effect.fail(
        new ConfigError({
          message:
            "Use an HTTPS Braintrust base URL without credentials, query or fragment (HTTP allowed on loopback).",
        }),
      );
    }
    return Effect.succeed(trimmed);
  } catch {
    return Effect.fail(new ConfigError({ message: "Invalid BRAINTRUST_API_URL" }));
  }
};

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "BraintrustCredentials",
  ) {}

/** Validate credentials supplied by an external profile or runtime host. */
export const validateCredentials = Effect.fn("Braintrust.validateCredentials")(function* (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}) {
  if (!Redacted.value(config.apiKey).trim()) {
    return yield* new ConfigError({ message: "Braintrust API key must not be empty" });
  }
  const apiBaseUrl = yield* normalizeBaseUrl(config.apiBaseUrl ?? DEFAULT_API_BASE_URL);
  return { apiKey: config.apiKey, apiBaseUrl };
});

/** Layer from a redacted API key and optional base URL. */
export const fromApiKey = (
  config: Parameters<typeof validateCredentials>[0],
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, validateCredentials(config).pipe(Effect.map(Effect.succeed)));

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
