/**
 * Carries the bytes of a machine's desktop (xpra), over one two-way call.
 * {@link connect} opens the call, as a layer -- hand-written. The operations on
 * it are generated from boxd's `api.proto`.
 *
 * It needs a gRPC transport that sends while it receives:
 * `@distilled.cloud/core/grpc-transport-node-http2` in Node and Bun,
 * `@distilled.cloud/core/grpc-transport-cloudflare-http2` in a Worker.
 *
 * @example
 * ```ts
 * import * as DesktopTunnel from "@distilled.cloud/boxd/DesktopTunnel";
 *
 * const program = Effect.gen(function* () {
 *   yield* DesktopTunnel.write({ vmId });
 *   yield* DesktopTunnel.output().pipe(Stream.runForEach(onMessage));
 * }).pipe(Effect.provide(DesktopTunnel.connect()));
 * ```
 */

import type * as Layer from "effect/Layer";
import { connection, DesktopTunnelConnection } from "./connections.ts";
import type { BoxdOpContext, BoxdOpError } from "./protocol.ts";
import { EVENTS } from "./services/desktop_tunnel.ts";

export * from "./services/desktop_tunnel.ts";

/** One `DesktopTunnel` call. It opens with the layer, and closing the layer's scope cancels it. */
export const connect = (): Layer.Layer<DesktopTunnelConnection, BoxdOpError, BoxdOpContext> =>
  connection(DesktopTunnelConnection, "DesktopTunnel", EVENTS());
