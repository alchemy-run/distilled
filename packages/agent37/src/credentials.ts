/**
 * Agent37 credentials -- hand-written.
 *
 * One workspace key (`sk_live_...`) works on both planes:
 *
 *   - the Sandbox API at `apiBaseUrl` (https://api.agent37.com), as
 *     `Authorization: Bearer <key>`;
 *   - the Agent API that agent templates serve on each instance's own host,
 *     `agentBaseUrl` with `{instanceId}` filled in
 *     (https://{instanceId}.agent37.app), as `X-Agent37-Key: <key>`.
 *
 * The instance an Agent API call goes to is the call's own `instanceId`, else
 * the {@link AgentInstance} layer. A call with neither fails with `ConfigError`.
 *
 * A layer here reads and checks its configuration when it is built
 * ({@link check}): a missing key, a base URL that is not an origin, or an
 * instance id that can't be a host label is a `ConfigError` at setup.
 */
import * as EffectConfig from "@distilled.cloud/core/config";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { invalidHostLabelConfig, originFromConfig } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

/** The Sandbox API origin. */
export const DEFAULT_API_BASE_URL = "https://api.agent37.com";

/** The Agent API origin; `{instanceId}` is replaced with the call's instance. */
export const DEFAULT_AGENT_BASE_URL = "https://{instanceId}.agent37.app";

const INSTANCE_PLACEHOLDER = "{instanceId}";

export interface Config {
  readonly apiKey: Redacted.Redacted<string>;
  /** Sandbox API origin, without a trailing slash. */
  readonly apiBaseUrl: string;
  /** Agent API origin template, holding `{instanceId}`. */
  readonly agentBaseUrl: string;
}

/** What the service resolves: a {@link Config} that passed {@link check}. */
export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Checked<Config>>>()(
    "Agent37Credentials",
  ) {}

/**
 * Check `config`: fails with `ConfigError` for an `apiBaseUrl` that is not an
 * origin, or an `agentBaseUrl` that does not hold `{instanceId}` in its host.
 * For a `Credentials` layer of your own.
 */
export const check = (config: Config): Effect.Effect<Checked<Config>, ConfigError> => {
  const api = originFromConfig("Agent37 apiBaseUrl", config.apiBaseUrl);
  if (api instanceof ConfigError) return Effect.fail(api);
  if (!config.agentBaseUrl.includes(INSTANCE_PLACEHOLDER)) {
    return Effect.fail(
      new ConfigError({
        message: `Agent37 agentBaseUrl ${JSON.stringify(config.agentBaseUrl)} must hold ${INSTANCE_PLACEHOLDER} in its host`,
      }),
    );
  }
  const agent = originFromConfig(
    "Agent37 agentBaseUrl",
    config.agentBaseUrl.replace(INSTANCE_PLACEHOLDER, "instance"),
  );
  if (agent instanceof ConfigError) return Effect.fail(agent);
  // The one place that says a Config is checked.
  return Effect.succeed({
    apiKey: config.apiKey,
    apiBaseUrl: api,
    agentBaseUrl: config.agentBaseUrl.replace(/\/+$/, ""),
  } as Checked<Config>);
};

/** A layer that resolves and checks `config` once, when it is built. */
const layer = (config: Effect.Effect<Config, ConfigError>): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(Effect.flatMap(config, check), (checked) => Effect.succeed(checked)),
  );

const envConfig = /*@__PURE__*/ EffectConfig.all({
  apiKey: /*@__PURE__*/ EffectConfig.Redacted("AGENT37_API_KEY"),
  apiBaseUrl: /*@__PURE__*/ EffectConfig.String("AGENT37_API_BASE_URL").pipe(
    /*@__PURE__*/ EffectConfig.withDefault(DEFAULT_API_BASE_URL),
  ),
});

/**
 * Reads `AGENT37_API_KEY` (required) and `AGENT37_API_BASE_URL` (optional),
 * once: when the layer is built. The Agent API host is the default; set
 * another with {@link fromApiKey}.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ layer(
  /*@__PURE__*/ envConfig.pipe(
    /*@__PURE__*/ Effect.map((env) => ({ ...env, agentBaseUrl: DEFAULT_AGENT_BASE_URL })),
    /*@__PURE__*/ Effect.mapError(
      () => new ConfigError({ message: "AGENT37_API_KEY environment variable is required" }),
    ),
  ),
);

/** Credentials from a redacted workspace key and optional base URLs. */
export const fromApiKey = (config: {
  readonly apiKey: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
  readonly agentBaseUrl?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layer(
    Effect.succeed({
      apiKey: config.apiKey,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
      agentBaseUrl: config.agentBaseUrl ?? DEFAULT_AGENT_BASE_URL,
    }),
  );

/** An instance id: 10 lowercase letters and digits, one DNS label of the Agent API host. */
export type InstanceId = string;

/**
 * The instance every Agent API call in a scope goes to, an
 * {@link InstanceId} that passed {@link checkInstance}. Optional, like a
 * region: operations do not list it, and a call's own `instanceId` member
 * takes its place.
 */
export class AgentInstance
  extends /*@__PURE__*/ Context.Service<
    AgentInstance,
    Effect.Effect<Checked<InstanceId>, ConfigError>
  >()("Agent37AgentInstance") {}

/** Check `instanceId`: fails with `ConfigError` when it can't be a host label. */
export const checkInstance = (
  instanceId: InstanceId,
): Effect.Effect<Checked<InstanceId>, ConfigError> => {
  const invalid = invalidHostLabelConfig("Agent37 instance id", instanceId);
  // The one place that says an InstanceId is checked.
  return invalid === undefined
    ? Effect.succeed(instanceId as Checked<InstanceId>)
    : Effect.fail(invalid);
};

/** Send every Agent API call in a scope to one instance, e.g. `Agent37.agentInstance("ab12cd34ef")`. */
export const agentInstance = (instanceId: InstanceId): Layer.Layer<AgentInstance, ConfigError> =>
  Layer.effect(
    AgentInstance,
    Effect.map(checkInstance(instanceId), (checked) => Effect.succeed(checked)),
  );

/**
 * Reads `AGENT37_INSTANCE_ID`, which the platform sets in every instance's
 * container, once: when the layer is built. Without it the layer still
 * builds, and an Agent API call that names no instance fails with
 * `ConfigError`.
 */
export const AgentInstanceFromEnv: Layer.Layer<AgentInstance, ConfigError> =
  /*@__PURE__*/ Layer.effect(
    AgentInstance,
    /*@__PURE__*/ Effect.gen(function* () {
      const instanceId = yield* EffectConfig.String("AGENT37_INSTANCE_ID").pipe(
        EffectConfig.option,
        Effect.mapError(
          () => new ConfigError({ message: "AGENT37_INSTANCE_ID could not be read" }),
        ),
      );
      if (Option.isNone(instanceId)) {
        return Effect.fail(
          new ConfigError({
            message:
              "No Agent37 instance: set the call's `instanceId`, provide `Agent37.agentInstance(id)`, or set AGENT37_INSTANCE_ID",
          }),
        );
      }
      return Effect.succeed(yield* checkInstance(instanceId.value));
    }),
  );
