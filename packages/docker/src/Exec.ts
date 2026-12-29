/**
 * Scoped attached exec sessions using the generated Engine operations.
 * Creating the exec and starting it detached remain generated calls;
 * disable retry for those non-idempotent operations.
 */

import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { openUpgrade } from "./http.ts";
import * as Retry from "./retry.ts";
import type { ExecInspectRequest, ExecStartRequest } from "./services/docker.ts";

/**
 * Start a previously created exec instance over one TCP upgrade. Tty must
 * match the exec's creation settings. The returned native Socket belongs to
 * the caller's Scope; closing it does not establish remote termination.
 */
export const startAttached = (input: Omit<ExecStartRequest, "Detach">) =>
  Effect.gen(function* () {
    const { execStart } = yield* loadModule(() => import("./services/docker.ts"));
    return yield* openUpgrade(execStart, { ...input, Detach: false });
  });

export class DockerExecError extends Data.TaggedError("DockerExecError")<{
  readonly reason: "Running" | "InvalidInspection";
}> {}

const Inspection = Schema.Struct({
  ID: Schema.String,
  Running: Schema.Boolean,
  ExitCode: Schema.optional(Schema.Number),
});

/**
 * Read one exec inspection and return its observed exit code only when the
 * full exec ID matches and the process is confirmed stopped. Nonzero exit
 * codes are results; a running process or incomplete report is a typed
 * failure. Callers own the deadline and any subsequent inspection.
 */
export const inspectExit = (input: ExecInspectRequest) =>
  Effect.gen(function* () {
    const { execInspect } = yield* loadModule(() => import("./services/docker.ts"));
    const report = yield* execInspect(input).pipe(Retry.none);
    const state = yield* Schema.decodeUnknownEffect(Inspection)(report).pipe(
      Effect.mapError(() => new DockerExecError({ reason: "InvalidInspection" })),
    );
    if (state.ID !== input.id) {
      return yield* new DockerExecError({ reason: "InvalidInspection" });
    }
    if (state.Running) return yield* new DockerExecError({ reason: "Running" });
    if (
      state.ExitCode === undefined ||
      !Number.isSafeInteger(state.ExitCode) ||
      state.ExitCode < 0
    ) {
      return yield* new DockerExecError({ reason: "InvalidInspection" });
    }
    return state.ExitCode;
  });
