/**
 * Axiom credentials -- hand-written.
 *
 * API-compatible port of the distilled v0 axiom credentials module: the
 * `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** Default base URL for Axiom Cloud. Self-hosted users can override via AXIOM_URL. */
export const DEFAULT_API_BASE_URL = "https://api.axiom.co";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  /**
   * Optional organization ID. Required when authenticating with a Personal
   * Access Token (PAT); optional for API tokens scoped to a single org.
   * Sent on every request as the `X-Axiom-Org-ID` header when set.
   */
  readonly orgId?: string | undefined;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("AxiomCredentials") {}

/**
 * The API base URL for operations that send no credentials. The credentials
 * layers set it to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>(
  "AxiomApiBaseUrl",
  { defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL) },
);

/** Layer from a redacted API token + optional base URL / org ID. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string | undefined;
  readonly orgId?: string | undefined;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(
      checkBaseUrl("Axiom apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Layer.mergeAll(
          Layer.succeed(
            Credentials,
            Effect.succeed({ apiKey: config.apiKey, apiBaseUrl, orgId: config.orgId }),
          ),
          Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
        ),
    ),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiToken: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("AXIOM_TOKEN")),
  apiKey: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("AXIOM_API_KEY")),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("AXIOM_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  orgId: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("AXIOM_ORG_ID")),
});

/**
 * Build {@link Credentials} from environment variables.
 *
 * - `AXIOM_TOKEN` or `AXIOM_API_KEY` (required) -- Axiom API token or PAT.
 * - `AXIOM_URL` (optional) -- override the API base URL (for self-hosted or
 *   regional edge deployments). Defaults to `https://api.axiom.co`.
 * - `AXIOM_ORG_ID` (optional) -- organization ID, required for PATs.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.gen(function* () {
    const config = yield* envConfig.pipe(
      Effect.mapError(
        () =>
          new ConfigError({
            message: "AXIOM_TOKEN (or AXIOM_API_KEY) environment variable is required",
          }),
      ),
    );
    const apiKey = Option.getOrUndefined(config.apiToken) ?? Option.getOrUndefined(config.apiKey);

    if (!apiKey) {
      return yield* new ConfigError({
        message: "AXIOM_TOKEN (or AXIOM_API_KEY) environment variable is required",
      });
    }

    return fromApiKey({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl: config.apiBaseUrl,
      orgId: Option.getOrUndefined(config.orgId),
    });
  }),
);
