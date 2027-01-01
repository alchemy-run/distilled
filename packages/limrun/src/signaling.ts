/**
 * Requests to a macOS instance's agent over its signaling WebSocket.
 *
 * {@link connect} is the session, as a layer -- hand-written. The operations
 * on it are generated from `manual-specs/signaling.messages.json` and the
 * patches in `patches/signaling/`.
 *
 * `{apiUrl}/signaling` (also served at `status.endpointWebSocketUrl`) takes
 * JSON text frames `{ type, id, ...params }` and answers each with
 * `{ type: "<type>Result", id, error?, ...result }`, matched by `id`. A reply
 * that carries `error` is a refusal. The instance ignores a `type` it does not
 * know, and may send `{ type: "error", message }` before closing a session it
 * refuses.
 *
 * @example
 * ```ts
 * import * as Signaling from "@distilled.cloud/limrun/Signaling";
 *
 * const program = Effect.gen(function* () {
 *   const app = yield* Signaling.launchApp({ bundleId: "com.apple.Safari" });
 *   yield* Signaling.typeText({ text: "limrun.com" });
 *   return app.pid;
 * }).pipe(Effect.provide(Signaling.connect()));
 * ```
 */

import * as Duplex from "@distilled.cloud/core/duplex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { LimrunParseError } from "./errors.ts";
import {
  GuestSocketError,
  openGuestSocket,
  type GuestSocketContext,
  type GuestSocketOpenError,
} from "./guest-socket.ts";
import { type SignalingOpError, SignalingSession } from "./signaling-protocol.ts";

export * from "./services/signaling.ts";
export { SignalingRequestFailed, SignalingTimeout } from "./signaling-protocol.ts";

/** `onRefusal` hears why the instance is about to close the session. */
const wire = (
  sessionId: string,
  onRefusal: (message: string) => void,
): Duplex.Wire<SignalingOpError> =>
  Duplex.typedJson({
    ids: true,
    surviveUnreadable: true,
    onUnreadable: ({ body, cause }) => new LimrunParseError({ body, cause }),
    write: (message) =>
      message._tag === "Notification" && message.method === "keepAlive"
        ? { type: "keepAlive", sessionId }
        : undefined,
    read: (body) =>
      Effect.sync(() => {
        const { id, type, error, message } = body;
        if (typeof id === "string") {
          return [
            {
              _tag: "Reply",
              id,
              reply: error ? { _tag: "Failure", error } : { _tag: "Success", value: body },
            },
          ];
        }
        if (type === "error" && typeof message === "string") onRefusal(message);
        return [];
      }),
  });

/**
 * A signaling session with the instance on the fiber's `InstanceConnection`.
 * It opens when the layer is built and closes with the layer's scope. Needs a
 * `Socket.WebSocketConstructor` (`Socket.layerWebSocketConstructorGlobal`
 * on any runtime with a global `WebSocket`).
 */
export const connect = (): Layer.Layer<
  SignalingSession,
  GuestSocketOpenError,
  GuestSocketContext
> =>
  Layer.effect(
    SignalingSession,
    Effect.gen(function* () {
      const socket = yield* openGuestSocket("/signaling");
      const sessionId = yield* Effect.sync(() => `distilled-${crypto.randomUUID()}`);
      let refusal: string | undefined;
      const closed = (message: string, closeCode?: number) =>
        new GuestSocketError({ path: socket.path, message, closeCode });
      return yield* Duplex.open<SignalingOpError>({
        wire: wire(sessionId, (message) => {
          refusal = message;
        }),
        transport: {
          pull: Effect.mapError(socket.pull, (error) =>
            refusal === undefined
              ? error
              : closed(`the instance closed the signaling session: ${refusal}`, error.closeCode),
          ),
          write: socket.write,
        },
        requestId: (n) => `distilled-${n}`,
        onInvalid: ({ body, cause }) => new LimrunParseError({ body, cause }),
        onClosed: () => closed("the signaling session is closed"),
        onOverflow: () => closed("the signaling session fell behind"),
      });
    }),
  );
