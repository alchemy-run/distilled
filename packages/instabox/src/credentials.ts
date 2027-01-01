/** API-key credentials, checked when the layer is built. */

import * as Config from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Url from "effect/http/Url";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";

export const DEFAULT_API_BASE_URL = "https://api.instabox.sh";

export interface CredentialsConfig {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export interface ConfigInput {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Config.Checked<CredentialsConfig>>
  >()("InstaboxCredentials") {}

/** Validate the API key and base URL without echoing configured values. */
export const check = (
  config: ConfigInput,
): Effect.Effect<Config.Checked<CredentialsConfig>, ConfigError> =>
  Effect.gen(function* () {
    const { key, given } = yield* Effect.try({
      try: () => ({
        key: Redacted.value(config.apiKey),
        given: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      }),
      catch: () => new ConfigError({ message: "Invalid Instabox credentials configuration" }),
    });
    // The key travels as an HTTP header token, not arbitrary Unicode or whitespace.
    if (typeof key !== "string" || !/^[!-~]+$/.test(key)) {
      return yield* new ConfigError({
        message: "The Instabox API key must be a nonempty printable ASCII token",
      });
    }
    const parsed = typeof given === "string" ? Url.fromString(given) : undefined;
    const url = parsed !== undefined && Result.isSuccess(parsed) ? parsed.success : undefined;
    if (
      url === undefined ||
      (url.protocol !== "https:" && url.protocol !== "http:") ||
      url.username !== "" ||
      url.password !== "" ||
      url.search !== "" ||
      url.hash !== ""
    ) {
      return yield* new ConfigError({
        message:
          "The Instabox apiBaseUrl must be an http(s) URL without user info, query or fragment",
      });
    }
    return {
      apiKey: Redacted.make(key),
      apiBaseUrl: url.href.replace(/\/+$/, ""),
    } as Config.Checked<CredentialsConfig>;
  });

export const fromApiKey = (config: ConfigInput): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, Effect.map(check(config), Effect.succeed));

export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* Config.Redacted("INSTABOX_API_KEY").pipe(
      Effect.mapError(
        () =>
          new ConfigError({
            message: "INSTABOX_API_KEY could not be read",
            key: "INSTABOX_API_KEY",
          }),
      ),
    );
    const apiBaseUrl = yield* Config.get("INSTABOX_API_URL");
    return Effect.succeed(yield* check({ apiKey, apiBaseUrl }));
  }),
);
