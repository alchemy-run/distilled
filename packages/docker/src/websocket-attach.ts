/** Docker's raw, non-multiplexed WebSocket attachment. */

import { loadModule, SdkError } from "@distilled.cloud/core/sdk-error";
import {
  closeOf,
  openWebSocket,
  toWebSocketUrl,
  type Frame,
} from "@distilled.cloud/core/websocket";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Headers from "effect/http/Headers";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Rec from "effect/Record";
import * as Ref from "effect/Ref";
import * as Semaphore from "effect/Semaphore";
import type * as Socket from "effect/socket/Socket";
import type { ContainerAttachWebsocketRequest } from "./services/docker.ts";
import { prepareSessionRequest } from "./session-request.ts";

export type { Frame } from "@distilled.cloud/core/websocket";

export class WebSocketAttachError extends Data.TaggedError("DockerWebSocketAttachError")<{
  readonly reason: Socket.SocketErrorReason["_tag"] | "Closed";
  readonly closeCode?: number;
  readonly openKind?: Socket.SocketOpenError["kind"];
}> {}

export class WebSocketAttach
  extends /*@__PURE__*/ Context.Service<
    WebSocketAttach,
    {
      readonly read: Effect.Effect<ReadonlyArray<Frame>, WebSocketAttachError>;
      readonly write: (data: Frame) => Effect.Effect<void, WebSocketAttachError>;
      readonly close: Effect.Effect<void, WebSocketAttachError>;
    }
  >()("DockerWebSocketAttach") {}

// Native handshake errors and peer close reasons can contain credentials.
const socketFailure = (error: Socket.SocketError) =>
  new WebSocketAttachError({
    reason: error.reason._tag,
    closeCode: closeOf(error)?.code,
    openKind: error.reason._tag === "SocketOpenError" ? error.reason.kind : undefined,
  });

/** Open one live WebSocket in the layer scope, using the caller's native
 * WebSocketConstructor. It must honor headers and not follow redirects. */
export const attach = (input: Omit<ContainerAttachWebsocketRequest, "stream">) =>
  Layer.effect(
    WebSocketAttach,
    Effect.gen(function* () {
      const { containerAttachWebsocket } = yield* loadModule(() => import("./services/docker.ts"));
      const { request, url } = yield* prepareSessionRequest(containerAttachWebsocket, {
        ...input,
        stream: true,
      });
      if (url.hash) {
        return yield* new SdkError({ message: "Invalid Docker WebSocket endpoint" });
      }
      // REST response negotiation is irrelevant to the WebSocket handshake.
      // Keep other generated headers, in particular Authorization.
      const headers = Headers.remove(request.headers, "accept");
      if (headers.authorization !== undefined && url.protocol !== "https:") {
        return yield* new SdkError({ message: "Docker WebSocket authorization requires HTTPS" });
      }
      const connection = yield* openWebSocket(toWebSocketUrl(url.href), {
        headers: Rec.isEmptyReadonlyRecord(headers) ? undefined : headers,
      }).pipe(Effect.mapError(socketFailure));
      const reads = yield* Semaphore.make(1);
      const writes = yield* Semaphore.make(1);
      const terminal = yield* Ref.make(Option.none<WebSocketAttachError>());
      // Native WebSocket.send can silently discard data after closing. Keep
      // the first observed failure, replacing a local close with the actual
      // peer error when it arrives. Reads still deliver any buffered prefix.
      const stopWrites = (error: WebSocketAttachError) =>
        Ref.update(terminal, (previous) =>
          previous.pipe(
            Option.filter((failure) => failure.reason !== "Closed"),
            Option.orElse(() => Option.some(error)),
          ),
        );
      const observe = <A>(effect: Effect.Effect<A, Socket.SocketError>) =>
        effect.pipe(Effect.mapError(socketFailure), Effect.tapError(stopWrites));
      return WebSocketAttach.of({
        read: reads.withPermit(observe(connection.pull)),
        write: (data) =>
          writes.withPermit(
            Ref.get(terminal).pipe(
              Effect.flatMap(
                Option.match({
                  onSome: Effect.fail,
                  onNone: () => observe(connection.write(data)),
                }),
              ),
            ),
          ),
        close: writes.withPermit(
          stopWrites(new WebSocketAttachError({ reason: "Closed" })).pipe(
            Effect.andThen(observe(connection.close)),
          ),
        ),
      });
    }),
  );

/** Read the next raw WebSocket frames; close failures retain their code. */
export const read = () => WebSocketAttach.use((connection) => connection.read);

/** Send a binary frame or text. */
export const write = (input: { readonly data: Frame }) =>
  WebSocketAttach.use((connection) => connection.write(input.data));

/** Close the entire WebSocket, not just stdin. */
export const close = () => WebSocketAttach.use((connection) => connection.close);
