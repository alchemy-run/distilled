import * as Duplex from "@distilled.cloud/core/duplex";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type { StateVersion } from "./unstable-services/syncMessages.ts";

/** A session failure. Convex function failures arrive in the result instead. */
export class SyncError
  extends /*@__PURE__*/ Schema.TaggedError<SyncError>()("SyncError", {
    message: Schema.String,
  }) {}

export class SyncConnection
  extends /*@__PURE__*/ Context.Service<SyncConnection, Duplex.Connection<SyncError>>()(
    "ConvexSyncConnection",
  ) {}

export const SyncProtocol: Duplex.Protocol<SyncConnection, SyncError> = {
  connection: SyncConnection,
  refused: ({ type }) => new SyncError({ message: "Convex refused " + type }),
  timedOut: (type) => new SyncError({ message: "No Convex reply to " + type }),
};

export const syncError = (message: string) => new SyncError({ message });
export const invalidMessage = () => syncError("Invalid Convex sync message");

// The query set and identity advance independently. The server may acknowledge
// several changes in one transition, so track sent and received versions separately.
export const syncWire = (): Duplex.Wire<SyncError> => {
  let querySet = 0;
  let identity = 0;
  let version: StateVersion = { querySet: 0, identity: 0, ts: "AAAAAAAAAAA=" };
  let chunks: { id: string; total: number; parts: string[]; size: number } | undefined;
  const json = Duplex.typedJson<SyncError>({
    onUnreadable: invalidMessage,
    write(message) {
      if (message._tag === "Answer") return;
      const body = { ...(message.payload as object), type: message.method };
      if (message._tag === "Request") return { ...body, requestId: Number(message.id) };
      if (message.method === "Authenticate") return { ...body, baseVersion: identity };
      if (message.method === "ModifyQuerySet")
        return { ...body, baseVersion: querySet, newVersion: querySet + 1 };
      return body;
    },
    read: (body) =>
      Effect.gen(function* () {
        if (body.type === "Ping") return [];
        if (body.type === "AuthError")
          return yield* Effect.fail(syncError("Convex rejected the sync credentials"));
        if (body.type === "FatalError")
          return yield* Effect.fail(syncError("Convex ended the sync session with a fatal error"));
        if (body.type === "TransitionChunk") {
          const { transitionId, totalParts, partNumber, chunk } = body;
          if (
            typeof transitionId !== "string" ||
            typeof chunk !== "string" ||
            !Number.isSafeInteger(totalParts) ||
            totalParts < 1 ||
            totalParts > 65536
          )
            return yield* Effect.fail(invalidMessage());
          chunks ??= { id: transitionId, total: totalParts, parts: [], size: 0 };
          if (
            chunks.id !== transitionId ||
            chunks.total !== totalParts ||
            chunks.parts.length !== partNumber
          )
            return yield* Effect.fail(invalidMessage());
          chunks.size += chunk.length;
          if (chunks.size > 64 * 1024 * 1024)
            return yield* Effect.fail(syncError("Convex transition exceeds 64 Mi characters"));
          chunks.parts.push(chunk);
          if (chunks.parts.length < totalParts) return [];
          const { parts } = chunks;
          chunks = undefined;
          body = yield* Effect.try({
            try: () => JSON.parse(parts.join("")),
            catch: invalidMessage,
          });
          if (body?.type !== "Transition") return yield* Effect.fail(invalidMessage());
        }
        if (chunks) return yield* Effect.fail(invalidMessage());
        if (body.type === "ActionResponse" || body.type === "MutationResponse") {
          if (
            !Number.isSafeInteger(body.requestId) ||
            typeof body.success !== "boolean" ||
            !("result" in body)
          )
            return yield* Effect.fail(invalidMessage());
          return [
            { _tag: "Reply", id: body.requestId, reply: { _tag: "Success", value: body } },
          ] as const;
        }
        if (body.type !== "Transition") return yield* Effect.fail(invalidMessage());
        const { startVersion: start, endVersion: end } = body;
        if (
          start?.ts !== version.ts ||
          start.querySet !== version.querySet ||
          start.identity !== version.identity ||
          typeof end?.ts !== "string" ||
          !Number.isSafeInteger(end.identity) ||
          !Number.isSafeInteger(end.querySet) ||
          end.querySet < start.querySet ||
          end.querySet > querySet ||
          end.identity < start.identity ||
          end.identity > identity ||
          !Array.isArray(body.modifications)
        )
          return yield* Effect.fail(syncError("Invalid or out-of-order Convex transition"));
        version = end;
        return [{ _tag: "Notification", method: "Transition", payload: body }] as const;
      }),
  });
  return {
    decode: json.decode,
    encode: (message) =>
      json.encode(message).pipe(
        Effect.map((frame) => {
          if (message._tag !== "Notification") return frame;
          if (message.method === "Authenticate") identity++;
          if (message.method === "ModifyQuerySet") querySet++;
          return frame;
        }),
      ),
  };
};
