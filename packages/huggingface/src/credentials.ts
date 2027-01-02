/**
 * Hugging Face credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request; the
 * protocol formats the `Authorization: Bearer <token>` header from it.
 * The token is a Hub access token (`hf_...` -- fine-grained, read, or write) or
 * an OAuth access token; the API accepts all of them as bearer tokens.
 * `HuggingFaceOAuth.credentials` (`@distilled.cloud/huggingface/OAuth`) signs
 * a user in and refreshes their OAuth token.
 *
 * Many read endpoints (public models, datasets, papers) work without a token
 * at all, but the SDK always sends one: anonymous calls get much lower rate
 * limits and gated/private repos 404.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The Hub's API root -- API paths live under `/api` on the main host. */
export const DEFAULT_API_BASE_URL = "https://huggingface.co";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

/** `HuggingFaceOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "HuggingFaceCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // `HF_TOKEN` is what huggingface_hub, huggingface.js and the hf CLI read.
  token: /*@__PURE__*/ EffectConfig.String("HF_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("HF_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * The base URL of the operations that send no credentials
 * (`revokeLeakedTokens`). Default {@link DEFAULT_API_BASE_URL};
 * `credentials` and `CredentialsFromEnv` set it to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "HuggingFaceApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

const withApiBaseUrl = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("HuggingFace apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
      ),
    ),
  );

/**
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "HF_TOKEN environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ token, apiBaseUrl }) => ({
        token: Redacted.make(token),
        apiBaseUrl,
      })),
    ),
    withApiBaseUrl,
  ),
);

/** Convenience layer from a redacted token + optional base URL. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  withApiBaseUrl({
    token: config.token,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
  });
