/** Live container attachment through the generated Engine request. */

import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import { openUpgrade } from "./http.ts";
import type { AttachContainerRequest } from "./services/docker.ts";

/**
 * Open a live attach session (stream: true) over one TCP upgrade. The
 * returned native Socket belongs to the caller's Scope. For logs without
 * live attachment, use the generated containerLogs operation or Streams.
 */
export const open = (input: Omit<AttachContainerRequest, "stream">) =>
  Effect.gen(function* () {
    const { attachContainer } = yield* loadModule(() => import("./services/docker.ts"));
    return yield* openUpgrade(attachContainer, { ...input, stream: true });
  });
