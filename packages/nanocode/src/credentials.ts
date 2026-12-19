import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";

export interface Config {
  readonly apiBaseUrl: string;
  /** Omit it for a runner reached through a private binding. */
  readonly token?: Redacted.Redacted<string>;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "NanocodeCredentials",
  ) {}

export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const apiBaseUrl = originFromConfig("Nanocode runner URL", config.apiBaseUrl);
  return typeof apiBaseUrl === "string"
    ? Effect.succeed({ ...config, apiBaseUrl } as Checked<Config>)
    : Effect.fail(apiBaseUrl);
};

const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(Credentials, Effect.map(Effect.flatMap(config, check), Effect.succeed));

export const fromToken = (config: {
  readonly baseUrl: string;
  readonly token?: Redacted.Redacted<string>;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed(
      config.token === undefined
        ? { apiBaseUrl: config.baseUrl }
        : { apiBaseUrl: config.baseUrl, token: config.token },
    ),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("NANOCODE_URL"),
  token: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.Redacted("NANOCODE_TOKEN")),
});

/** Reads NANOCODE_URL (required) and NANOCODE_TOKEN (optional) when the layer is built. */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "NANOCODE_URL environment variable is required" }),
    ),
    /*@__PURE__*/ Effect.map(({ apiBaseUrl, token }) =>
      Option.isSome(token) ? { apiBaseUrl, token: token.value } : { apiBaseUrl },
    ),
  ),
);
