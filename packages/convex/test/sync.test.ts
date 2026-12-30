import * as Effect from "effect/Effect";
import { describe, expect, test } from "vitest";
import { syncWire } from "../src/sync-protocol.ts";

const initial = { querySet: 0, identity: 0, ts: "AAAAAAAAAAA=" };
const transition = {
  type: "Transition",
  startVersion: initial,
  endVersion: { ...initial, ts: "AQAAAAAAAAA=" },
  modifications: [],
};
const chunk = (partNumber: number, text: string, transitionId = "a") =>
  JSON.stringify({ type: "TransitionChunk", transitionId, partNumber, totalParts: 2, chunk: text });

describe("Convex sync session", () => {
  test("tracks identity and query versions independently, only after encoding", async () => {
    const wire = syncWire();
    const send = (method: string, payload: unknown) =>
      Effect.runPromise(wire.encode({ _tag: "Notification", method, payload })).then((frame) =>
        JSON.parse(String(frame)),
      );
    expect(await send("Authenticate", { tokenType: "None" })).toMatchObject({ baseVersion: 0 });
    await expect(send("ModifyQuerySet", { modifications: [1n] })).rejects.toMatchObject({
      _tag: "SyncError",
    });
    expect(await send("ModifyQuerySet", { modifications: [] })).toMatchObject({
      baseVersion: 0,
      newVersion: 1,
    });
    expect(await send("Authenticate", { tokenType: "None" })).toMatchObject({ baseVersion: 1 });
    expect(await send("ModifyQuerySet", { modifications: [] })).toMatchObject({
      baseVersion: 1,
      newVersion: 2,
    });
  });
  test("reassembles split transitions, then refuses a gap in the stream", async () => {
    const wire = syncWire();
    const text = JSON.stringify(transition);
    expect(await Effect.runPromise(wire.decode(chunk(0, text.slice(0, 20))))).toEqual([]);
    expect(await Effect.runPromise(wire.decode(chunk(1, text.slice(20))))).toEqual([
      { _tag: "Notification", method: "Transition", payload: transition },
    ]);
    await expect(Effect.runPromise(wire.decode(text))).rejects.toMatchObject({ _tag: "SyncError" });
  });
  test("rejects missing, mixed or unreadable chunks", async () => {
    for (const frames of [
      [chunk(1, "")],
      [chunk(0, "{"), chunk(1, "}", "b")],
      [chunk(0, "{"), chunk(1, "bad")],
    ]) {
      const wire = syncWire();
      await expect(Effect.runPromise(Effect.forEach(frames, wire.decode))).rejects.toMatchObject({
        _tag: "SyncError",
      });
    }
  });
  test("does not include credentials or server messages in failures", async () => {
    for (const type of ["AuthError", "FatalError"]) {
      const result = await Effect.runPromise(
        Effect.flip(syncWire().decode(JSON.stringify({ type, error: "private value" }))),
      );
      expect(result._tag).toBe("SyncError");
      expect(String(result)).not.toContain("private value");
    }
  });
});
