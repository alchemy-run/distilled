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

const decoder = /*@__PURE__*/ new TextDecoder();

/** `onRefusal` hears why the instance is about to close the session. */
const wire = (
  sessionId: string,
  onRefusal: (message: string) => void,
): Duplex.Wire<SignalingOpError> => ({
  encode: (message) =>
    Effect.try({
      try: () =>
        JSON.stringify(
          message._tag === "Answer"
            ? { id: message.id }
            : {
                ...(message.payload as object | null),
                ...(message.method === "keepAlive" ? { sessionId } : {}),
                type: message.method,
                ...(message._tag === "Request" ? { id: message.id } : {}),
              },
        ),
      catch: (cause) => new LimrunParseError({ body: undefined, cause }),
    }),
  decode: (frame) => {
    const text = typeof frame === "string" ? frame : decoder.decode(frame);
    const unreadable = (cause: unknown) => [
      { _tag: "Unreadable" as const, error: new LimrunParseError({ body: text, cause }) },
    ];
    return Effect.try({ try: () => JSON.parse(text) as unknown, catch: (cause) => cause }).pipe(
      Effect.match({
        onFailure: unreadable,
        onSuccess: (json): ReadonlyArray<Duplex.IncomingMessage<SignalingOpError>> => {
          if (typeof json !== "object" || json === null) return unreadable("not a JSON object");
          const { id, type, error, message } = json as Readonly<Record<string, unknown>>;
          if (typeof id === "string") {
            return [
              {
                _tag: "Reply",
                id,
                reply: error ? { _tag: "Failure", error } : { _tag: "Success", value: json },
              },
            ];
          }
          if (type === "error" && typeof message === "string") onRefusal(message);
          return [];
        },
      }),
    );
  },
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
