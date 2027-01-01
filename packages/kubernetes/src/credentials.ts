/**
 * Kubernetes credentials -- hand-written.
 *
 * API-compatible port of the distilled v0 Kubernetes credentials module: the
 * `Credentials` service holds an *effect* that resolves the current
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

export interface Config {
  /**
   * Bearer token for authenticating to the Kubernetes API server.
   * This can be a service account token, an OIDC token, an EKS
   * presigned STS token, or any token accepted by the cluster's
   * authentication layer.
   */
  readonly token: Redacted.Redacted<string>;

  /**
   * Base URL of the Kubernetes API server.
   *
   * There is no default -- the URL must always be provided explicitly
   * because it varies per cluster (e.g. EKS endpoint, GKE endpoint,
   * `https://localhost:6443`, etc.).
   */
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "KubernetesCredentials",
  ) {}

/** Layer from a redacted bearer token + API server URL. */
export const fromToken = (config: {
  readonly token: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(checkBaseUrl("Kubernetes apiBaseUrl", config.apiBaseUrl), (apiBaseUrl) =>
      Effect.succeed({
        token: config.token,
        apiBaseUrl,
      }),
    ),
  );

/**
 * Build a credentials layer from environment variables.
 *
 * | Variable | Required | Description |
 * |---|---|---|
 * | `KUBERNETES_TOKEN` | yes | Bearer token for authentication |
 * | `KUBERNETES_API_URL` | yes | API server URL (e.g. from `kubectl cluster-info`) |
 *
 * Its configuration is read and checked once, when the layer is built: a
 * problem there fails the layer with `ConfigError`.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(
    /*@__PURE__*/ Effect.gen(function* () {
      const token = yield* EffectConfig.get("KUBERNETES_TOKEN");
      const apiBaseUrl = yield* EffectConfig.get("KUBERNETES_API_URL");

      if (!token || !apiBaseUrl) {
        return yield* new ConfigError({
          message:
            "KUBERNETES_TOKEN and KUBERNETES_API_URL environment variables are required. " +
            "Set KUBERNETES_TOKEN to a bearer token for your Kubernetes cluster, " +
            "and KUBERNETES_API_URL to the API server URL (e.g. from `kubectl cluster-info` " +
            "or the EKS cluster endpoint).",
        });
      }

      return {
        token: Redacted.make(token),
        apiBaseUrl: yield* checkBaseUrl("KUBERNETES_API_URL", apiBaseUrl),
      };
    }),
    (config) => Effect.succeed(config),
  ),
);
