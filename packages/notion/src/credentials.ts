/**
 * Notion credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl, notionVersion }`
 * per request; the protocol formats the `Authorization: Bearer
 * <token>` and `Notion-Version` headers from it. The token is an internal
 * integration secret, a personal access token, or an OAuth access token.
 *
 * Notion requires the `Notion-Version` header on every request. It defaults
 * to the version this package is generated against.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** The API root (the spec's `servers` entry; routes carry `/v1`). */
export const DEFAULT_API_BASE_URL = "https://api.notion.com";

/** The `Notion-Version` this package is generated against. */
export const DEFAULT_NOTION_VERSION = "2026-03-11";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly notionVersion: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "NotionCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("NOTION_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("NOTION_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  notionVersion: /*@__PURE__*/ EffectConfig.String("NOTION_VERSION").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_NOTION_VERSION),
  ),
});

/**
 * Reads NOTION_TOKEN, and optionally NOTION_API_BASE_URL and NOTION_VERSION.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ envConfig.pipe(
      /*@__PURE__*/ Effect.mapError(
        () =>
          new ConfigError({
            message: "NOTION_TOKEN environment variable is required",
          }),
      ),
    ),
    (config) =>
      Effect.map(checkBaseUrl("NOTION_API_BASE_URL", config.apiBaseUrl), (apiBaseUrl) =>
        Effect.succeed({ ...config, apiBaseUrl }),
      ),
  ),
);

/** Layer from a redacted token + optional base URL and API version. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly notionVersion?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("Notion apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          token: config.token,
          apiBaseUrl,
          notionVersion: config.notionVersion ?? DEFAULT_NOTION_VERSION,
        }),
    ),
  );
