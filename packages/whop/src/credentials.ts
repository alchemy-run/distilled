/**
 * Whop credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, apiBaseUrl, apiVersionDate }`
 * per request; the protocol formats the `Authorization: Bearer
 * <apiKey>` and `Api-Version-Date` headers from it.
 *
 * `apiKey` is whatever Whop's bearer scheme accepts:
 *   * an **Account API key** -- acts on one account and the accounts connected
 *     to it;
 *   * an **App API key** -- acts on the accounts that installed your app;
 *   * a **user OAuth access token** -- acts as that user, scoped to what they
 *     granted.
 *
 * All three go in the same header, so the SDK does not distinguish them. Keep
 * them server-side: none belong in browser code, a mobile app, or a repo.
 * `WhopOAuth.credentials` (`@distilled.cloud/whop/OAuth`) signs a user in and
 * refreshes their OAuth token.
 *
 * @see https://docs.whop.com/developer/api/getting-started
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { API_VERSION_DATE } from "./api-version.ts";

export { API_VERSION_DATE };

/** Production. Every operation path in this SDK hangs off it. */
export const DEFAULT_API_BASE_URL = "https://api.whop.com/api/v1";

/**
 * Whop's sandbox: the same API over test data, with its own keys. Pass it as
 * `apiBaseUrl` (or set `WHOP_API_BASE_URL`) to point the SDK at it.
 *
 * @see https://docs.whop.com/developer/guides/sandbox
 */
export const SANDBOX_API_BASE_URL = "https://sandbox-api.whop.com/api/v1";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  /**
   * The dated API version to pin requests to. Defaults to
   * {@link API_VERSION_DATE} -- the version these services were generated
   * from, and the only one whose shapes match the generated schemas.
   *
   * Override it only to reproduce an older account's behavior; a different
   * date can return different field sets than the schemas here decode.
   *
   * @see https://docs.whop.com/developer/api/versioning
   */
  readonly apiVersionDate: string;
}

/** `WhopOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "WhopCredentials",
  ) {}

/** Base URL and version pin of the operations that send no credentials; every credentials layer sets it. */
export const ApiEndpoint = /*@__PURE__*/ Context.Reference<Effect.Effect<Omit<Config, "apiKey">>>(
  "WhopApiEndpoint",
  {
    defaultValue: () =>
      Effect.succeed({ apiBaseUrl: DEFAULT_API_BASE_URL, apiVersionDate: API_VERSION_DATE }),
  },
);

const layer = (config: Config): Layer.Layer<Credentials, ConfigError> =>
  Layer.unwrap(
    Effect.map(checkBaseUrl("Whop apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Layer.mergeAll(
        Layer.succeed(Credentials, Effect.succeed({ ...config, apiBaseUrl })),
        Layer.succeed(
          ApiEndpoint,
          Effect.succeed({ apiBaseUrl, apiVersionDate: config.apiVersionDate }),
        ),
      ),
    ),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // `WHOP_API_KEY` is what Whop's dashboard, CLI and app templates emit.
  apiKey: /*@__PURE__*/ EffectConfig.String("WHOP_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("WHOP_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  apiVersionDate: /*@__PURE__*/ EffectConfig.String("WHOP_API_VERSION_DATE").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(API_VERSION_DATE),
  ),
});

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
            message: "WHOP_API_KEY environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ apiKey, apiBaseUrl, apiVersionDate }) => ({
        apiKey: Redacted.make(apiKey),
        apiBaseUrl,
        apiVersionDate,
      })),
    ),
    layer,
  ),
);

/** Convenience layer from a redacted API key + optional base URL / version pin. */
export const credentials = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly apiVersionDate?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer({
    apiKey: config.apiKey,
    apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    apiVersionDate: config.apiVersionDate ?? API_VERSION_DATE,
  });
