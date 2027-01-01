/**
 * S2 (s2.dev) credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, accountBaseUrl, basin,
 * basinBaseUrl }` per request; the protocol formats the
 * `Authorization: Bearer <token>` header from it. The token is an S2 access
 * token, issued per account via `accessTokens.issueAccessToken` or
 * the S2 dashboard.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing token or a basin that can't be a host name is
 * a `ConfigError` at setup, and no call fails for it.
 *
 * S2 speaks from TWO endpoints: account-level operations (basins, access
 * tokens, locations, metrics) go to `https://a.s2.dev/v1`, while stream and
 * record operations go to the basin's own host,
 * `https://{basin}.b.s2.dev/v1` (the OpenAPI document declares these as
 * per-path `servers` with a `basin` variable). The basin is therefore part
 * of the CLIENT configuration, not of any operation input: set `basin` here
 * to call the streams/records services. The protocol picks the endpoint per
 * request from the operation's route (see protocol.ts).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl, invalidHostLabelConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

/** S2's account-level API root (the spec's top-level `servers` entry). */
export const DEFAULT_ACCOUNT_BASE_URL = "https://a.s2.dev/v1";

/**
 * The basin endpoint template; `{basin}` is replaced with the configured
 * basin name (the spec's per-path `servers` entry for streams/records).
 */
export const DEFAULT_BASIN_BASE_URL = "https://{basin}.b.s2.dev/v1";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly accountBaseUrl: string;
  /**
   * Basin scope for the streams/records services. Calling one of those
   * operations without a basin configured fails with `ConfigError`.
   */
  readonly basin?: string;
  readonly basinBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "S2Credentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for a basin that can't be a
 * label of the basin host name. For a `Credentials` layer of your own, for
 * example one that rotates tokens.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const invalid =
    config.basin === undefined || config.basin === ""
      ? undefined
      : invalidHostLabelConfig("S2 basin", config.basin);
  // The one place that says a Config is checked.
  if (invalid !== undefined) return Effect.fail(invalid);
  return Effect.gen(function* () {
    const accountBaseUrl = yield* checkBaseUrl("S2 accountBaseUrl", config.accountBaseUrl);
    yield* checkBaseUrl("S2 basinBaseUrl", config.basinBaseUrl.replace("{basin}", "basin"));
    return { ...config, accountBaseUrl } as Checked<Config>;
  });
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  // `S2_ACCESS_TOKEN` / `S2_BASIN` are what the official `s2` CLI reads.
  token: /*@__PURE__*/ EffectConfig.Redacted("S2_ACCESS_TOKEN"),
  basin: /*@__PURE__*/ EffectConfig.String("S2_BASIN").pipe(EffectConfig.option),
  accountBaseUrl: /*@__PURE__*/ EffectConfig.String("S2_ACCOUNT_ENDPOINT").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_ACCOUNT_BASE_URL),
  ),
  basinBaseUrl: /*@__PURE__*/ EffectConfig.String("S2_BASIN_ENDPOINT").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_BASIN_BASE_URL),
  ),
});

/**
 * Credentials from `S2_ACCESS_TOKEN`, `S2_BASIN` and the two endpoint
 * variables. The environment is read, and the values checked, once: when
 * the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () =>
        new ConfigError({
          message: "S2_ACCESS_TOKEN environment variable is required",
        }),
    ),
    /*@__PURE__*/ Effect.map(({ token, basin, accountBaseUrl, basinBaseUrl }) => ({
      token,
      basin: basin._tag === "Some" ? basin.value : undefined,
      accountBaseUrl,
      basinBaseUrl,
    })),
  ),
);

/** Convenience layer from a redacted token + optional basin/endpoints. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly basin?: string;
  readonly accountBaseUrl?: string;
  readonly basinBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token: config.token,
      basin: config.basin,
      accountBaseUrl: config.accountBaseUrl ?? DEFAULT_ACCOUNT_BASE_URL,
      basinBaseUrl: config.basinBaseUrl ?? DEFAULT_BASIN_BASE_URL,
    }),
  );
