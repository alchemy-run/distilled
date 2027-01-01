/**
 * Daytona credentials -- hand-written.
 *
 * The `Credentials` service resolves `{ apiKey, apiBaseUrl, analyticsBaseUrl,
 * toolboxBaseUrl, sandboxId?, organizationId? }` per request; the protocol
 * formats the `Authorization: Bearer <apiKey>` header from it. The key is a
 * Daytona API key from https://app.daytona.io/dashboard/keys.
 *
 * Daytona speaks from THREE endpoints:
 *
 *   * Platform  (`https://app.daytona.io/api`) -- sandboxes, orgs, snapshots
 *   * Analytics (`https://analytics.app.daytona.io`) -- telemetry and usage
 *   * Toolbox   (`https://proxy.app.daytona.io/toolbox/{sandboxId}`) --
 *     in-sandbox fs/git/process/computer-use. The sandbox id is part of
 *     the CLIENT configuration, not of any operation input: set `sandboxId`
 *     (or a fully-resolved `toolboxBaseUrl`) to call those services.
 *
 * The protocol picks the endpoint per request from the operation's route
 * (see protocol.ts). `DAYTONA_API_KEY` / `DAYTONA_API_URL` are what the
 * official SDKs read.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { invalidSandboxId } from "./sandbox-id.ts";

/** Daytona Cloud's platform API root. */
export const DEFAULT_API_BASE_URL = "https://app.daytona.io/api";

/** Daytona Cloud's analytics API root. */
export const DEFAULT_ANALYTICS_BASE_URL = "https://analytics.app.daytona.io";

/**
 * Toolbox endpoint template. `{sandboxId}` is replaced with the configured
 * sandbox (the docs' `{toolboxProxyUrl}/{sandboxId}` form). Pass a fully
 * resolved URL -- e.g. a sandbox's `toolboxProxyUrl` -- to skip substitution.
 */
export const DEFAULT_TOOLBOX_BASE_URL = "https://proxy.app.daytona.io/toolbox/{sandboxId}";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
  readonly analyticsBaseUrl: string;
  readonly toolboxBaseUrl: string;
  /**
   * Sandbox scope for the toolbox services. Calling a toolbox operation
   * without a sandbox configured (and with a `{sandboxId}` template still
   * in `toolboxBaseUrl`) fails with `ConfigError`.
   */
  readonly sandboxId?: string;
  /**
   * Sent as `X-Daytona-Organization-ID` when set. Required with JWT auth
   * to pick an organization; API keys already carry one.
   */
  readonly organizationId?: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "DaytonaCredentials",
  ) {}

/** An empty sandbox id counts as unset. */
const checked = (config: Config): Effect.Effect<Effect.Effect<Config>, ConfigError> => {
  const refused = config.sandboxId ? invalidSandboxId(config.sandboxId) : undefined;
  if (refused !== undefined) return Effect.fail(refused);
  return Effect.gen(function* () {
    const apiBaseUrl = yield* checkBaseUrl("Daytona apiBaseUrl", config.apiBaseUrl);
    const analyticsBaseUrl = yield* checkBaseUrl(
      "Daytona analyticsBaseUrl",
      config.analyticsBaseUrl,
    );
    yield* checkBaseUrl(
      "Daytona toolboxBaseUrl",
      config.toolboxBaseUrl.replace("{sandboxId}", "sandboxId"),
    );
    return Effect.succeed({ ...config, apiBaseUrl, analyticsBaseUrl });
  });
};

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("DAYTONA_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("DAYTONA_API_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
  analyticsBaseUrl: /*@__PURE__*/ EffectConfig.String("DAYTONA_ANALYTICS_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_ANALYTICS_BASE_URL),
  ),
  toolboxBaseUrl: /*@__PURE__*/ EffectConfig.String("DAYTONA_TOOLBOX_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_TOOLBOX_BASE_URL),
  ),
  sandboxId: /*@__PURE__*/ EffectConfig.String("DAYTONA_SANDBOX_ID").pipe(EffectConfig.option),
  organizationId: /*@__PURE__*/ EffectConfig.String("DAYTONA_ORGANIZATION_ID").pipe(
    EffectConfig.option,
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
            message: "DAYTONA_API_KEY environment variable is required",
          }),
      ),
      /*@__PURE__*/ Effect.map(
        ({ apiKey, apiBaseUrl, analyticsBaseUrl, toolboxBaseUrl, sandboxId, organizationId }) => ({
          apiKey,
          apiBaseUrl,
          analyticsBaseUrl,
          toolboxBaseUrl,
          sandboxId: sandboxId._tag === "Some" ? sandboxId.value : undefined,
          organizationId: organizationId._tag === "Some" ? organizationId.value : undefined,
        }),
      ),
    ),
    checked,
  ),
);

/**
 * Convenience layer from a redacted API key + optional endpoints/scope. Fails
 * with `ConfigError` when `sandboxId` is not one path segment.
 */
export const credentials = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly analyticsBaseUrl?: string;
  readonly toolboxBaseUrl?: string;
  readonly sandboxId?: string;
  readonly organizationId?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    checked({
      apiKey: config.apiKey,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      analyticsBaseUrl: config.analyticsBaseUrl ?? DEFAULT_ANALYTICS_BASE_URL,
      toolboxBaseUrl: config.toolboxBaseUrl ?? DEFAULT_TOOLBOX_BASE_URL,
      sandboxId: config.sandboxId,
      organizationId: config.organizationId,
    }),
  );
