/** One Convex sync session. Message definitions follow convex@1.52.0's browser/sync/protocol.ts. */

import * as Duplex from "@distilled.cloud/core/duplex";
import { ConfigError } from "@distilled.cloud/core/errors";
import { openWebSocket, toWebSocketUrl } from "@distilled.cloud/core/websocket";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Credentials } from "./credentials.ts";
import {
  SyncConnection,
  type SyncError,
  syncError,
  invalidMessage,
  syncWire,
} from "./sync-protocol.ts";
import { EVENTS } from "./unstable-services/syncMessages.ts";

export * from "./unstable-services/syncMessages.ts";
export { SyncError } from "./sync-protocol.ts";

/** Open a fresh session for the configured deployment. No implicit authentication or replay. */
export const connect = (options?: { readonly url?: string }) =>
  Layer.effect(
    SyncConnection,
    Effect.gen(function* () {
      const deploymentUrl = options?.url ?? (yield* Effect.flatten(Credentials)).deploymentUrl;
      if (
        !deploymentUrl ||
        !/^https?:\/\//i.test(deploymentUrl) ||
        !URL.canParse(deploymentUrl) ||
        /[?#]/.test(deploymentUrl)
      )
        return yield* Effect.fail(
          new ConfigError({ message: "Convex sync requires an HTTP or HTTPS deployment URL" }),
        );
      const url = toWebSocketUrl(deploymentUrl.replace(/\/+$/, "")) + "/api/1.52.0/sync";
      const closed = () => syncError("Convex sync connection closed");
      const socket = yield* openWebSocket(url).pipe(
        Effect.mapError(() => syncError("Could not open Convex sync connection")),
      );
      const clientTs = yield* Clock.currentTimeMillis;
      const hello = yield* Effect.try({
        try: () =>
          JSON.stringify({
            type: "Connect",
            sessionId: crypto.randomUUID(),
            connectionCount: 0,
            lastCloseReason: null,
            clientTs,
          }),
        catch: invalidMessage,
      });
      yield* socket.write(hello).pipe(Effect.mapError(closed));
      return yield* Duplex.open<SyncError>({
        events: EVENTS(),
        wire: syncWire(),
        transport: {
          pull: Effect.mapError(socket.pull, closed),
          write: (frame) => socket.write(frame).pipe(Effect.mapError(closed)),
          // The session has already ended. A failed close must not mask the original error.
          close: Effect.ignore(socket.close),
        },
        onInvalid: invalidMessage,
        onClosed: closed,
        onOverflow: () => syncError("Convex transition reader fell behind"),
        closeOnOverflow: true,
      });
    }),
  );
