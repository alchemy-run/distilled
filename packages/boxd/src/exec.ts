/**
 * Runs a command in a machine, with its stdin, output and exit code, over one two-way call.
 * {@link connect} opens the call, as a layer -- hand-written. The operations on
 * it are generated from boxd's `api.proto`.
 *
 * It needs a gRPC transport that sends while it receives:
 * `@distilled.cloud/core/grpc-transport-node-http2` in Node and Bun,
 * `@distilled.cloud/core/grpc-transport-cloudflare-http2` in a Worker.
 *
 * @example
 * ```ts
 * import * as Exec from "@distilled.cloud/boxd/Exec";
 *
 * const program = Effect.gen(function* () {
 *   yield* Exec.write({ vmId, command: "wc -c" });
 *   yield* Exec.write({ stdin: true, data: "aGVsbG8=" }); // base64
 *   yield* Exec.end(); // the command reads the end of its stdin
 *   return yield* Exec.output().pipe(Stream.runCollect); // the last message has `exitCode`
 * }).pipe(Effect.provide(Exec.connect()));
 * ```
 */

import type * as Layer from "effect/Layer";
import { connection, ExecConnection } from "./connections.ts";
import type { BoxdOpContext, BoxdOpError } from "./protocol.ts";
import { EVENTS } from "./services/exec.ts";

export * from "./services/exec.ts";

/** One `Exec` call. It opens with the layer, and closing the layer's scope cancels it. */
export const connect = (): Layer.Layer<ExecConnection, BoxdOpError, BoxdOpContext> =>
  connection(ExecConnection, "Exec", EVENTS());
