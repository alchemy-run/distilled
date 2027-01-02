/**
 * DigitalOcean credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). A Personal Access Token is sent as
 * `Authorization: Bearer <apiKey>`.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.digitalocean.com";
/** Host of the Serverless Inference operations (`T.Http({ server: "inference" })`). */
export const DEFAULT_INFERENCE_BASE_URL = "https://inference.do-ai.run";
/** Host of the Action Gateway operations (`T.Http({ server: "actions" })`). */
export const DEFAULT_ACTIONS_BASE_URL = "https://actions.do-ai.run";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  /** Spaces access key id, for the S3-compatible API (`Spaces.layerS3`). */
  readonly spacesAccessKeyId?: Redacted.Redacted<string> | undefined;
  /** Spaces secret access key, for the S3-compatible API. */
  readonly spacesSecretAccessKey?: Redacted.Redacted<string> | undefined;
  /** Serverless Inference base URL. Default {@link DEFAULT_INFERENCE_BASE_URL}. */
  readonly inferenceBaseUrl?: string | undefined;
  /** Action Gateway base URL. Default {@link DEFAULT_ACTIONS_BASE_URL}. */
  readonly actionsBaseUrl?: string | undefined;
}

/** `DigitalOceanOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "DigitalOceanCredentials",
  ) {}

export type BaseUrls = Pick<Config, "apiBaseUrl" | "inferenceBaseUrl" | "actionsBaseUrl">;

/**
 * The hosts of the operations that send no credentials. Default
 * {@link DEFAULT_API_BASE_URL}; `fromApiKey` and `CredentialsFromEnv` set it
 * to their own base URLs.
 */
export const ApiBaseUrls = /*@__PURE__*/ Context.Reference<Effect.Effect<BaseUrls>>(
  "DigitalOceanApiBaseUrls",
  { defaultValue: () => Effect.succeed({ apiBaseUrl: DEFAULT_API_BASE_URL }) },
);

const configLayer = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.gen(function* () {
      const baseUrls: BaseUrls = {
        apiBaseUrl: yield* checkBaseUrl("DigitalOcean apiBaseUrl", config.apiBaseUrl),
        inferenceBaseUrl:
          config.inferenceBaseUrl === undefined
            ? undefined
            : yield* checkBaseUrl("DigitalOcean inferenceBaseUrl", config.inferenceBaseUrl),
        actionsBaseUrl:
          config.actionsBaseUrl === undefined
            ? undefined
            : yield* checkBaseUrl("DigitalOcean actionsBaseUrl", config.actionsBaseUrl),
      };
      return Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, ...baseUrls })),
        Layer.succeed(ApiBaseUrls, Effect.succeed(baseUrls)),
      );
    }),
  );

/** Layer from a redacted API token + optional base URLs. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly spacesAccessKeyId?: Redacted.Redacted<string>;
  readonly spacesSecretAccessKey?: Redacted.Redacted<string>;
  readonly inferenceBaseUrl?: string;
  readonly actionsBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  configLayer({
    apiKey: config.apiKey,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    spacesAccessKeyId: config.spacesAccessKeyId,
    spacesSecretAccessKey: config.spacesSecretAccessKey,
    inferenceBaseUrl: config.inferenceBaseUrl,
    actionsBaseUrl: config.actionsBaseUrl,
  });

/**
 * Reads the API token from DIGITALOCEAN_TOKEN, DIGITALOCEAN_ACCESS_TOKEN or
 * DIGITALOCEAN_API_KEY (first set wins; one is required) and
 * DIGITALOCEAN_API_BASE_URL (optional), and the Spaces keys from
 * SPACES_ACCESS_KEY_ID and SPACES_SECRET_ACCESS_KEY (optional). DIGITALOCEAN_TOKEN is what the
 * Terraform provider reads; `doctl` uses DIGITALOCEAN_ACCESS_TOKEN.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const apiKey =
        (yield* EffectConfig.get("DIGITALOCEAN_TOKEN")) ??
        (yield* EffectConfig.get("DIGITALOCEAN_ACCESS_TOKEN")) ??
        (yield* EffectConfig.get("DIGITALOCEAN_API_KEY"));

      if (!apiKey) {
        return yield* new ConfigError({
          message:
            "DIGITALOCEAN_TOKEN, DIGITALOCEAN_ACCESS_TOKEN or DIGITALOCEAN_API_KEY environment variable is required",
        });
      }

      const spacesAccessKeyId = yield* EffectConfig.get("SPACES_ACCESS_KEY_ID");
      const spacesSecretAccessKey = yield* EffectConfig.get("SPACES_SECRET_ACCESS_KEY");
      return {
        apiKey: Redacted.make(apiKey),
        apiBaseUrl: (yield* EffectConfig.get("DIGITALOCEAN_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
        spacesAccessKeyId: spacesAccessKeyId ? Redacted.make(spacesAccessKeyId) : undefined,
        spacesSecretAccessKey: spacesSecretAccessKey
          ? Redacted.make(spacesSecretAccessKey)
          : undefined,
      };
    }),
    configLayer,
  ),
);

/**
 * Credentials for one Functions namespace's OpenWhisk API: its `api_host`
 * and a basic-auth pair, either a namespace access key (`id` + `secret`
 * from `createFunctionsAccessKey`) or the namespace's `uuid` + `key`.
 */
export interface FunctionsConfig {
  readonly apiHost: string;
  readonly user: string;
  readonly secret: Redacted.Redacted<string>;
}

export class FunctionsCredentials
  extends /*@__PURE__*/ Context.Service<FunctionsCredentials, Effect.Effect<FunctionsConfig>>()(
    "DigitalOceanFunctionsCredentials",
  ) {}

/** Layer for one namespace's OpenWhisk API. */
export const fromFunctionsKey = (config: FunctionsConfig): Layer.Layer<FunctionsCredentials> =>
  Layer.succeed(FunctionsCredentials, Effect.succeed(config));
