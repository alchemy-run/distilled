import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Redacted from "effect/Redacted";

export const WIRE_REVISION_HEADER = "executor-wire-revision";
export const WIRE_REVISION = "1";

const RESERVED_HEADERS = new Set(["authorization", WIRE_REVISION_HEADER]);

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly headers: Readonly<Record<string, Redacted.Redacted<string>>>;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "ExecutorCredentials",
  ) {}

export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const reserved = Object.keys(config.headers).filter((name) =>
    RESERVED_HEADERS.has(name.toLowerCase()),
  );
  if (reserved.length > 0) {
    return Effect.fail(
      new ConfigError({
        message: `Executor credentials set ${reserved.join(", ")} themselves; remove it from headers`,
      }),
    );
  }
  const apiBaseUrl = originFromConfig("Executor URL", config.apiBaseUrl);
  return typeof apiBaseUrl === "string"
    ? Effect.succeed({ ...config, apiBaseUrl } as Checked<Config>)
    : Effect.fail(apiBaseUrl);
};

export type Instance = Pick<Config, "apiBaseUrl" | "headers">;

/**
 * The instance the operations that send no credentials call: its origin and
 * the configured `headers`. `fromApiKey` and `CredentialsFromEnv` set it;
 * without one of them such a call fails with `ConfigError`.
 */
export const PublicInstance = /*@__PURE__*/ Context.Reference<Effect.Effect<Instance, ConfigError>>(
  "ExecutorPublicInstance",
  {
    defaultValue: () =>
      Effect.fail(
        new ConfigError({
          message:
            "Executor has no instance URL: provide Executor.fromApiKey or Executor.CredentialsFromEnv",
        }),
      ),
  },
);

const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(Effect.flatMap(config, check), (checked) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed(checked)),
        Layer.succeed(
          PublicInstance,
          Effect.succeed({ apiBaseUrl: checked.apiBaseUrl, headers: checked.headers }),
        ),
      ),
    ),
  );

export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly baseUrl: string;
  readonly headers?: Readonly<Record<string, Redacted.Redacted<string>>>;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiKey: config.apiKey,
      apiBaseUrl: config.baseUrl,
      headers: config.headers ?? {},
    }),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("EXECUTOR_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("EXECUTOR_URL"),
});

export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({
          message: "EXECUTOR_URL and EXECUTOR_API_KEY environment variables are required",
        }),
    ),
    /*@__PURE__*/ Effect.map((config) => ({ ...config, headers: {} })),
  ),
);
