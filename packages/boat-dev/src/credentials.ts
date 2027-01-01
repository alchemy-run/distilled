/**
 * Boat credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://boat.dev/api/v1";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  /**
   * Optional default organization (wallet): an org id (`team_...`), an org
   * name, or `personal`. Sent on every request as the `X-Boat-Org` header
   * when set; omitted, Boat uses the account's active wallet. A per-call
   * `xBoatOrg` or `org` overrides it. `/environments` routes ignore the
   * header and need `org` on the call.
   */
  readonly org?: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()("BoatCredentials") {}

/**
 * The API base URL for operations that send no credentials. The credentials
 * layers set it to their `apiBaseUrl`.
 */
export const ApiBaseUrl = /*@__PURE__*/ Context.Reference<Effect.Effect<string>>("BoatApiBaseUrl", {
  defaultValue: () => Effect.succeed(DEFAULT_API_BASE_URL),
});

/** Layer from a redacted API key + optional base URL / default org. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly org?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(
      checkBaseUrl("Boat apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Layer.mergeAll(
          Layer.succeed(
            Credentials,
            Effect.succeed({ apiKey: config.apiKey, apiBaseUrl, org: config.org }),
          ),
          Layer.succeed(ApiBaseUrl, Effect.succeed(apiBaseUrl)),
        ),
    ),
  );

/**
 * Reads `BOAT_API_KEY` (required), `BOAT_API_BASE_URL` (optional) and
 * `BOAT_ORG` (optional default org). `BOAT_API_BASE` is accepted as the
 * vendor-docs alias for the base URL.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.unwrap(
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("BOAT_API_KEY");

    if (!apiKey) {
      return yield* new ConfigError({
        message: "BOAT_API_KEY environment variable is required",
      });
    }

    const org = (yield* EffectConfig.get("BOAT_ORG")) || undefined;
    return fromApiKey({
      apiKey: Redacted.make(apiKey),
      apiBaseUrl:
        (yield* EffectConfig.get("BOAT_API_BASE_URL")) ??
        (yield* EffectConfig.get("BOAT_API_BASE")) ??
        DEFAULT_API_BASE_URL,
      ...(org !== undefined ? { org } : {}),
    });
  }),
);
