import * as Duplex from "@distilled.cloud/core/duplex";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import type { StateVersion } from "./unstable-services/syncMessages.ts";

/** A session failure. Convex function failures arrive in the result instead. */
export class SyncError
  extends /*@__PURE__*/ Schema.TaggedError<SyncError>()("SyncError", {
    reason: /*@__PURE__*/ Schema.Literals([
      "AuthError",
      "FatalError",
      "InvalidMessage",
      "Overflow",
      "Timeout",
      "OpenFailed",
      "Closed",
      "Refused",
    ]),
    /** Identity version reported by Convex on an authentication failure. */
    baseVersion: /*@__PURE__*/ Schema.optional(Schema.Number),
    /** True when Convex rejected a new Authenticate message. */
    authUpdateAttempted: /*@__PURE__*/ Schema.optional(Schema.Boolean),
    closeCode: /*@__PURE__*/ Schema.optional(Schema.Number),
    message: Schema.String,
  }) {}

export const syncError = (reason: SyncError["reason"], message: string, closeCode?: number) =>
  new SyncError({ reason, message, closeCode });
export const invalidMessage = (message: string) => syncError("InvalidMessage", message);

export class SyncConnection
  extends /*@__PURE__*/ Context.Service<SyncConnection, Duplex.Connection<SyncError>>()(
    "ConvexSyncConnection",
  ) {}

export const SyncProtocol: Duplex.Protocol<SyncConnection, SyncError> = {
  connection: SyncConnection,
  refused: ({ message }) => syncError("Refused", message),
  timedOut: (type) => syncError("Timeout", "No Convex reply to " + type),
};

// Bound memory during reassembly, including the array of tiny or empty parts.
// These are SDK limits. String length counts UTF-16 code units.
const maxChunkParts = 65_536;
const maxChunkedLength = 64 * 1024 * 1024;

// The query set and identity advance independently. The server may acknowledge
// several changes in one transition, so track sent and received versions separately.
export const syncWire = (): Duplex.Wire<SyncError> => {
  let querySet = 0;
  let identity = 0;
  let version: StateVersion = { querySet: 0, identity: 0, ts: "AAAAAAAAAAA=" };
  let chunks: { id: string; total: number; parts: string[]; size: number } | undefined;
  const json = Duplex.typedJson<SyncError>({
    onUnreadable: ({ body }) =>
      invalidMessage(
        body === undefined
          ? "Cannot encode the outgoing Convex message as JSON"
          : "Expected a Convex JSON message with a type field",
      ),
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
        if (body.type === "AuthError" || body.type === "FatalError") {
          if (typeof body.error !== "string")
            return yield* Effect.fail(
              invalidMessage(`Expected a string in Convex ${body.type}.error`),
            );
          if (body.type === "FatalError")
            return yield* Effect.fail(syncError(body.type, body.error));
          const { baseVersion, authUpdateAttempted } = body;
          if (baseVersion !== undefined && !Number.isSafeInteger(baseVersion))
            return yield* Effect.fail(
              invalidMessage("Expected an integer in Convex AuthError.baseVersion"),
            );
          if (authUpdateAttempted !== undefined && typeof authUpdateAttempted !== "boolean")
            return yield* Effect.fail(
              invalidMessage("Expected a boolean in Convex AuthError.authUpdateAttempted"),
            );
          return yield* Effect.fail(
            new SyncError({
              reason: body.type,
              message: body.error,
              baseVersion,
              authUpdateAttempted,
            }),
          );
        }
        if (body.type === "TransitionChunk") {
          const { transitionId, totalParts, partNumber, chunk } = body;
          if (
            typeof transitionId !== "string" ||
            typeof chunk !== "string" ||
            !Number.isSafeInteger(totalParts) ||
            totalParts < 1
          )
            return yield* Effect.fail(invalidMessage("Invalid Convex transition chunk header"));
          if (totalParts > maxChunkParts)
            return yield* Effect.fail(
              invalidMessage(`Convex transition exceeds ${maxChunkParts} chunks`),
            );
          chunks ??= { id: transitionId, total: totalParts, parts: [], size: 0 };
          if (
            chunks.id !== transitionId ||
            chunks.total !== totalParts ||
            chunks.parts.length !== partNumber
          )
            return yield* Effect.fail(
              invalidMessage("Missing or out-of-order Convex transition chunk"),
            );
          chunks.size += chunk.length;
          if (chunks.size > maxChunkedLength)
            return yield* Effect.fail(
              invalidMessage(`Convex transition exceeds ${maxChunkedLength} UTF-16 code units`),
            );
          chunks.parts.push(chunk);
          if (chunks.parts.length < totalParts) return [];
          const { parts } = chunks;
          chunks = undefined;
          body = yield* Effect.try({
            try: () => JSON.parse(parts.join("")),
            catch: () => invalidMessage("Convex transition chunks did not form valid JSON"),
          });
          if (body?.type !== "Transition")
            return yield* Effect.fail(
              invalidMessage("Expected a Transition after reassembling Convex chunks"),
            );
        }
        if (chunks)
          return yield* Effect.fail(
            invalidMessage("Convex sent a new message before completing the transition"),
          );
        // Core validates the payload. The message type and request ID belong to the wire.
        const { type, ...payload } = body;
        if (type === "ActionResponse" || type === "MutationResponse") {
          const { requestId, ...value } = payload;
          if (
            !Number.isSafeInteger(requestId) ||
            typeof value.success !== "boolean" ||
            !("result" in value)
          )
            return yield* Effect.fail(
              invalidMessage(`Expected requestId, success and result in Convex ${type}`),
            );
          return [{ _tag: "Reply", id: requestId, reply: { _tag: "Success", value } }] as const;
        }
        if (type !== "Transition")
          return yield* Effect.fail(invalidMessage("Unrecognized Convex sync message type"));
        const { startVersion: start, endVersion: end } = payload;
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
          !Array.isArray(payload.modifications)
        )
          return yield* Effect.fail(invalidMessage("Invalid or out-of-order Convex transition"));
        version = end;
        return [{ _tag: "Notification", method: type, payload }] as const;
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
