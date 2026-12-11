/**
 * Guest connections from control-plane results -- hand-written.
 *
 * `createMacosInstance`, `getMacosInstance` and `listMacosInstances` return a
 * ready instance's guest API root (`status.apiUrl`) and control token
 * (`status.token`). {@link instanceConnectionFor} turns them into the
 * {@link InstanceConnection} layer the `macos` guest operations read.
 */

import { ConfigError } from "@distilled.cloud/core/errors";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { InstanceConnection, instanceConnection } from "./credentials.ts";
import type { MacOSInstanceMetadata, MacOSInstanceStatus } from "./services/limrun.ts";

/**
 * Addresses the guest API calls below it to an instance the control plane
 * returned. Fails with `ConfigError` when the layer is built if the instance
 * has no `status.apiUrl` or `status.token`: it is not ready, has ended, or
 * the API key may not control it.
 */
export const instanceConnectionFor = (instance: {
  readonly metadata: Pick<MacOSInstanceMetadata, "id">;
  readonly status: Pick<MacOSInstanceStatus, "state" | "apiUrl" | "token">;
}): Layer.Layer<InstanceConnection, ConfigError> => {
  const { apiUrl, token } = instance.status;
  if (apiUrl === undefined || token === undefined) {
    return Layer.effect(
      InstanceConnection,
      Effect.fail(
        new ConfigError({
          message: `Limrun instance ${instance.metadata.id} (${instance.status.state}) has no ${
            apiUrl === undefined ? "status.apiUrl" : "status.token"
          }`,
        }),
      ),
    );
  }
  return instanceConnection({
    apiUrl,
    token: Redacted.isRedacted(token) ? token : Redacted.make(token),
  });
};
