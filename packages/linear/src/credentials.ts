/**
 * Linear credentials -- hand-written.
 *
 * Linear's public API is a single GraphQL endpoint. Its two kinds of token
 * share the `Authorization` header but not its format:
 *
 *   * personal API keys  -> `Authorization: <key>`
 *   * OAuth access tokens -> `Authorization: Bearer <token>`
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import type { TokenError } from "@distilled.cloud/core/oauth";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** Default Linear API host. The endpoint path is `/graphql`. */
export const DEFAULT_API_BASE_URL = "https://api.linear.app";

/**
 * Which `Authorization` format carries the token.
 *
 * - `"apiKey"` -- a personal API key from Settings -> Security & access, sent
 *   bare
 * - `"oauth"` -- an OAuth 2.0 access token, sent as `Bearer <token>`
 */
export type TokenKind = "apiKey" | "oauth";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly tokenKind: TokenKind;
  readonly apiBaseUrl: string;
}

/** Build a {@link Config} from a redacted token, filling in the defaults. */
export const toConfig = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly tokenKind?: TokenKind | undefined;
  readonly apiBaseUrl?: string | undefined;
}): Config => ({
  token: config.token,
  tokenKind: config.tokenKind ?? "apiKey",
  apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
});

/**
 * `LinearOAuth.credentials` fails with `TokenError` when it can't get or
 * refresh the user's token; a query then fails with `GraphQLTransportError`
 * whose `cause` is that error.
 */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config, TokenError>>()(
    "LinearCredentials",
  ) {}

const checked = (config: Config): Effect.Effect<Effect.Effect<Config>, ConfigError> =>
  Effect.map(checkBaseUrl("Linear apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
    Effect.succeed({ ...config, apiBaseUrl }),
  );

/** Build {@link Credentials} from an explicit token. */
export const CredentialsFromToken = (config: {
  readonly token: Redacted.Redacted<string>;
  /** Defaults to `"apiKey"` (the bare `Authorization` header). */
  readonly tokenKind?: TokenKind | undefined;
  readonly apiBaseUrl?: string | undefined;
}): Layer.Layer<Credentials, ConfigError> => Layer.effect(Credentials, checked(toConfig(config)));

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.option(/*@__PURE__*/ EffectConfig.String("LINEAR_API_KEY")),
  accessToken: /*@__PURE__*/ EffectConfig.option(
    /*@__PURE__*/ EffectConfig.String("LINEAR_ACCESS_TOKEN"),
  ),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("LINEAR_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

const MISSING_TOKEN = "LINEAR_API_KEY (or LINEAR_ACCESS_TOKEN) environment variable is required";

/**
 * Build {@link Credentials} from environment variables.
 *
 * - `LINEAR_API_KEY` -- a personal API key, sent as `Authorization: <key>`.
 * - `LINEAR_ACCESS_TOKEN` -- an OAuth access token, sent as
 *   `Authorization: Bearer <token>`.
 * - `LINEAR_API_URL` (optional) -- override the host. Defaults to
 *   `https://api.linear.app`.
 *
 * The API key wins when both are set.
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.flatMap(
    /*@__PURE__*/ Effect.gen(function* () {
      const config = yield* envConfig.pipe(
        Effect.mapError(() => new ConfigError({ message: MISSING_TOKEN })),
      );

      const set = (value: Option.Option<string>) =>
        Option.getOrUndefined(Option.filter(value, (s) => s.length > 0));
      const apiKey = set(config.apiKey);
      const token = apiKey ?? set(config.accessToken);

      if (!token) {
        return yield* new ConfigError({ message: MISSING_TOKEN });
      }

      return {
        token: Redacted.make(token),
        tokenKind: apiKey !== undefined ? "apiKey" : "oauth",
        apiBaseUrl: config.apiBaseUrl,
      } satisfies Config;
    }),
    checked,
  ),
);
