import * as ResponseValidation from "@distilled.cloud/core/response-validation";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { describe, expect, test } from "vitest";
import { syncWire } from "../src/sync-protocol.ts";
import * as Sync from "../src/sync.ts";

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
    const { type, ...payload } = transition;
    expect(await Effect.runPromise(wire.decode(chunk(1, text.slice(20))))).toEqual([
      { _tag: "Notification", method: type, payload },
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
      expect(result).toMatchObject({ _tag: "SyncError", reason: type });
      expect(String(result)).not.toContain("private value");
    }
  });
});

class Peer extends EventTarget implements Socket.WebSocketLike {
  readyState = 1;
  send(_frame: string | Uint8Array) {}
  receive(data: unknown) {
    this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(data) }));
  }
  close(code = 1000) {
    this.readyState = 3;
    this.dispatchEvent(Object.assign(new Event("close"), { code, reason: "private value" }));
  }
}

const session = <A, E>(peer: Peer, program: Effect.Effect<A, E, Sync.SyncConnection>) =>
  program.pipe(
    Effect.provide(Sync.connect({ url: "https://test.convex.cloud" })),
    Effect.provide(ResponseValidation.strict),
    Effect.provideService(Socket.WebSocketConstructor, () => peer),
  );

test("an unread transition stream fails only that reader, not pending or later calls", async () => {
  const peer = new Peer();
  peer.send = (frame) => {
    const { requestId, type } = JSON.parse(String(frame));
    if (type === "Connect") return;
    peer.receive({ type: type + "Response", requestId, result: null, success: true, logLines: [] });
    peer.receive({ ...transition, endVersion: initial });
  };
  await Effect.runPromise(
    session(
      peer,
      Effect.gen(function* () {
        const input = { udfPath: "todos:clear", args: [{}] };
        for (let i = 0; i < 1500; i++) yield* Sync.mutation(input);
        const overflow = yield* Effect.flip(Stream.runDrain(Sync.transitions()));
        expect(overflow.reason).toBe("Overflow");
        expect((yield* Sync.action(input)).success).toBe(true);
      }),
    ),
  );
});

test("a ping restarts the idle timer and silence fails a pending call", async () => {
  const peer = new Peer();
  const program = Effect.gen(function* () {
    const waiting = yield* Effect.forkChild(
      Effect.flip(Sync.action({ udfPath: "slow", args: [] })),
    );
    yield* TestClock.adjust("45 seconds");
    peer.receive({ type: "Ping" });
    yield* TestClock.adjust("45 seconds");
    expect(waiting.pollUnsafe()).toBeUndefined();
    yield* TestClock.adjust("15 seconds");
    expect(waiting.pollUnsafe()).toBeDefined();
    expect((yield* Fiber.join(waiting)).reason).toBe("Timeout");
  });
  await Effect.runPromise(session(peer, program).pipe(Effect.provide(TestClock.layer())));
});

test("a peer close preserves its code but omits the server's reason", async () => {
  const peer = new Peer();
  peer.send = (frame) => {
    if (JSON.parse(String(frame)).type === "Action") peer.close(4040);
  };
  const error = await Effect.runPromise(
    session(peer, Effect.flip(Sync.action({ udfPath: "todos:export", args: [] }))),
  );
  expect(error).toMatchObject({ _tag: "SyncError", reason: "Closed", closeCode: 4040 });
  expect(String(error)).not.toContain("private value");
});
