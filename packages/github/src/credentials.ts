/**
 * GitHub credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl, userAgent }` per
 * request; the protocol formats the `Authorization: Bearer <token>`
 * header from it.
 *
 * The token may be a personal access token (classic or fine-grained), a
 * GitHub App installation token, or the `GITHUB_TOKEN` an Actions run is
 * handed -- the REST API accepts all of them as bearer tokens. To
 * authenticate as a GitHub App, use `@distilled.cloud/github/App`, which
 * mints, caches and refreshes the App's JWT and installation tokens. To act
 * for a user who signed in with OAuth, use `GithubOAuth.credentials`
 * (`@distilled.cloud/github/OAuth`), which refreshes the user's token.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import type { GithubAppAuthError } from "./errors.ts";

/** github.com's REST API root. */
export const DEFAULT_API_BASE_URL = "https://api.github.com";

/**
 * GitHub requires every request to carry a User-Agent and rejects those
 * that don't (403). Callers on GitHub Enterprise Server point
 * `apiBaseUrl` at `https://HOSTNAME/api/v3`.
 */
export const DEFAULT_USER_AGENT = "distilled.cloud-github";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly userAgent: string;
  /**
   * When `token` was minted, in epoch milliseconds. GitHub can refuse a
   * token it minted a moment ago while the token replicates, so the
   * protocol sends a request that fails with 401 again for up to five
   * seconds after this time. Leave it out for long-lived tokens.
   */
  readonly issuedAt?: number;
}

/** `GithubOAuth.credentials` fails with `TokenError` when it can't get or refresh the user's token. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Config, GithubAppAuthError | TokenError>
  >()("GithubCredentials") {}

/** What resolving the credentials can fail with: declared on {@link Credentials}. */
export type CredentialsError = Effect.Error<(typeof Credentials)["Service"]>;

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // `GITHUB_TOKEN` is what Actions injects; `GH_TOKEN` is the gh CLI's
  // spelling. Either works, GITHUB_TOKEN first.
  token: /*@__PURE__*/ EffectConfig.String("GITHUB_TOKEN").pipe(
    /*@__PURE__*/ EffectConfig.orElse(() => EffectConfig.String("GH_TOKEN")),
  ),
  // Actions sets GITHUB_API_URL; GHES runners set it to their own host.
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("GITHUB_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  userAgent: /*@__PURE__*/ EffectConfig.String("GITHUB_USER_AGENT").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_USER_AGENT),
  ),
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
            message: "GITHUB_TOKEN (or GH_TOKEN) environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(({ token, apiBaseUrl, userAgent }) => ({
        token: Redacted.make(token),
        apiBaseUrl,
        userAgent,
      })),
    ),
    (config) =>
      Effect.map(checkBaseUrl("GITHUB_API_URL", config.apiBaseUrl), (apiBaseUrl) =>
        Effect.succeed({ ...config, apiBaseUrl }),
      ),
  ),
);

/** Convenience layer from a redacted token + optional base URL / User-Agent. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly userAgent?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(
      checkBaseUrl("GitHub apiBaseUrl", config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
      (apiBaseUrl) =>
        Effect.succeed({
          token: config.token,
          apiBaseUrl,
          userAgent: config.userAgent ?? DEFAULT_USER_AGENT,
        }),
    ),
  );
