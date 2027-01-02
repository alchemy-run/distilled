/**
 * Forgejo credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl }` per request; the
 * protocol formats the `Authorization: token <token>` header from it.
 *
 * Forgejo is self-hosted, so -- unlike a single-tenant SaaS -- there is no
 * default API root: the instance URL is part of the credential. The token is
 * an access token generated under Settings -> Applications -> Access Tokens on
 * the instance (a `write:admin`-scoped one for the `/admin` endpoints). For a
 * user who signed in with OAuth, `ForgejoOAuth` (`@distilled.cloud/forgejo/OAuth`)
 * gives credentials that refresh the user's token.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/**
 * Path prefix of the Forgejo REST API, relative to the instance origin. The
 * version is a PATH segment rather than a header, so it belongs to the base
 * URL: the generated operations carry prefix-less routes (`/user/repos`,
 * `/repos/{owner}/{repo}`).
 */
export const API_PATH = "/api/v1";

/**
 * Normalize an instance origin (or an already-complete API root) into the
 * API v1 base URL: trailing slashes are dropped and {@link API_PATH} is
 * appended exactly once.
 */
export const normalizeBaseUrl = (baseUrl: string): string => {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return trimmed.endsWith(API_PATH) ? trimmed : `${trimmed}${API_PATH}`;
};

export interface Config {
  readonly token: Redacted.Redacted<string>;
  /** Fully-qualified API root, e.g. `https://git.example.com/api/v1`. */
  readonly apiBaseUrl: string;
}

/** `ForgejoOAuth` credentials fail with `TokenError` when they can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "ForgejoCredentials",
  ) {}

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // `FORGEJO_URL` / `FORGEJO_TOKEN` are the names Forgejo's own Actions
  // runner and the Terraform/OpenTofu providers read.
  token: /*@__PURE__*/ EffectConfig.String("FORGEJO_TOKEN"),
  baseUrl: /*@__PURE__*/ EffectConfig.String("FORGEJO_URL"),
});

/**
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
            message: "FORGEJO_URL and FORGEJO_TOKEN environment variables are required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ token, baseUrl }) => ({
        token: Redacted.make(token),
        apiBaseUrl: normalizeBaseUrl(baseUrl),
      })),
    ),
    (config) =>
      Effect.map(checkBaseUrl("FORGEJO_URL", config.apiBaseUrl), (apiBaseUrl) =>
        Effect.succeed({ ...config, apiBaseUrl }),
      ),
  ),
);

/**
 * Convenience layer from a redacted token and the instance origin (or API root).
 */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly baseUrl: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(checkBaseUrl("Forgejo baseUrl", config.baseUrl), (baseUrl) =>
      Effect.succeed({
        token: typeof config.token === "string" ? Redacted.make(config.token) : config.token,
        apiBaseUrl: normalizeBaseUrl(baseUrl),
      }),
    ),
  );
