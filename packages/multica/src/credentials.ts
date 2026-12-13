/**
 * Multica credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ token, apiBaseUrl, workspaceId }`
 * per request. The token is a personal access token (`mul_...`, Settings >
 * API Token), sent as `Authorization: Bearer <token>`
 * (https://github.com/multica-ai/multica/blob/main/apps/docs/content/docs/auth-tokens.mdx).
 * `apiBaseUrl` is https://api.multica.ai or a self-hosted server's API
 * origin.
 *
 * `workspaceId` is the workspace a call acts on when the call names none:
 * the protocol sends it as `X-Workspace-ID`, and every operation also takes
 * an optional `X-Workspace-ID` member of its own, which wins.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing or malformed token, a base URL that is not an
 * http(s) origin, or a workspace ID that would break the header is a
 * `ConfigError` at setup, and no call fails for it (`AGENTS.md` rule 18).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.multica.ai";

export interface Config {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  /** Default workspace, sent as `X-Workspace-ID` when a call names none. */
  readonly workspaceId?: string | undefined;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "MulticaCredentials",
  ) {}

/** A header value: visible ASCII, no spaces. */
const HEADER_VALUE = /^[\x21-\x7e]+$/;

/**
 * Check `config`: fails with `ConfigError` for a token or workspace ID that
 * cannot go into a header, and for a base URL that is not an http(s) origin.
 * For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  if (!HEADER_VALUE.test(Redacted.value(config.token))) {
    return Effect.fail(
      new ConfigError({
        message: "The Multica token must be a personal access token: printable ASCII, no spaces",
      }),
    );
  }
  if (config.workspaceId !== undefined && !HEADER_VALUE.test(config.workspaceId)) {
    return Effect.fail(
      new ConfigError({
        message: `The Multica workspace ID must be printable ASCII with no spaces, got "${config.workspaceId}"`,
      }),
    );
  }
  const apiBaseUrl = originFromConfig("Multica server URL", config.apiBaseUrl);
  if (typeof apiBaseUrl !== "string") return Effect.fail(apiBaseUrl);
  // The one place that says a Config is checked.
  return Effect.succeed({ ...config, apiBaseUrl } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  token: /*@__PURE__*/ EffectConfig.Redacted("MULTICA_TOKEN"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("MULTICA_SERVER_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  workspaceId: /*@__PURE__*/ EffectConfig.String("MULTICA_WORKSPACE_ID").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(undefined),
  ),
});

/**
 * Credentials from `MULTICA_TOKEN` (required), `MULTICA_SERVER_URL`
 * (optional, default https://api.multica.ai) and `MULTICA_WORKSPACE_ID`
 * (optional). The environment is read, and the values checked, once: when
 * the layer is built.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "MULTICA_TOKEN environment variable is required" }),
    ),
  ),
);

/** Layer from a redacted personal access token + optional server URL and default workspace. */
export const credentials = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly workspaceId?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      token: config.token,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      workspaceId: config.workspaceId,
    }),
  );
