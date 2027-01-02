import * as MaxMessageBytes from "@distilled.cloud/core/max-message-bytes";
import * as ResponseValidation from "@distilled.cloud/core/response-validation";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Redacted from "effect/Redacted";
import * as Scheduler from "effect/Scheduler";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { describe, expect, test } from "vitest";
import { fromDeployment } from "../src/credentials.ts";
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
  test.each([
    ["a mismatched starting query set", { querySet: 0 }, {}],
    ["a mismatched starting identity", { identity: 0 }, {}],
    ["a query set moving backwards", {}, { querySet: 0 }],
    ["an identity moving backwards", {}, { identity: 0 }],
    ["a query set the client never sent", {}, { querySet: 2 }],
    ["an identity the client never sent", {}, { identity: 2 }],
  ] as const)("rejects %s", async (_, start, end) => {
    const wire = syncWire();
    const current = { ...transition.endVersion, querySet: 1, identity: 1 };
    const receive = (startVersion: typeof initial, endVersion: typeof initial) =>
      Effect.runPromise(wire.decode(JSON.stringify({ ...transition, startVersion, endVersion })));
    await Effect.runPromise(
      wire.encode({
        _tag: "Notification",
        method: "ModifyQuerySet",
        payload: { modifications: [] },
      }),
    );
    await Effect.runPromise(
      wire.encode({ _tag: "Notification", method: "Authenticate", payload: { tokenType: "None" } }),
    );
    await expect(receive(initial, current)).resolves.toHaveLength(1);
    await expect(receive({ ...current, ...start }, { ...current, ...end })).rejects.toMatchObject({
      reason: "InvalidMessage",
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
      [JSON.stringify({ ...JSON.parse(chunk(0, "")), totalParts: 65_537 })],
      [chunk(0, "{"), chunk(1, "}", "b")],
      [chunk(0, "{"), chunk(1, "bad")],
    ]) {
      const wire = syncWire();
      await expect(Effect.runPromise(Effect.forEach(frames, wire.decode))).rejects.toMatchObject({
        _tag: "SyncError",
      });
    }
  });
  test("rejects malformed server errors without printing the frame", async () => {
    for (const type of ["AuthError", "FatalError"]) {
      const frame = JSON.stringify({ type, error: { value: "raw frame" } });
      const failure = await Effect.runPromise(Effect.flip(syncWire().decode(frame)));
      expect(failure.reason).toBe("InvalidMessage");
      expect(failure.message).toContain(type);
      expect(String(failure)).not.toContain("raw frame");
    }
  });
});

class Peer extends EventTarget implements Socket.WebSocketLike {
  readyState = 1;
  send(_frame: string | Uint8Array) {}
  receive(data: unknown) {
    this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(data) }));
  }
  close(code = 1000, reason = "") {
    this.readyState = 3;
    this.dispatchEvent(Object.assign(new Event("close"), { code, reason }));
  }
}

const session = <A, E>(peer: Peer, program: Effect.Effect<A, E, Sync.SyncConnection>) =>
  program.pipe(
    Effect.provide(Sync.connect({ url: "https://test.convex.cloud" })),
    Effect.provide(ResponseValidation.strict),
    Effect.provideService(Socket.WebSocketConstructor, () => peer),
  );

test("connect uses the deployment URL and starts anonymously even with a deployment key", async () => {
  const peer = new Peer();
  const connections: Array<[string, unknown]> = [];
  const sent: unknown[] = [];
  peer.send = (frame) => sent.push(JSON.parse(String(frame)));
  await Effect.runPromise(
    Effect.void.pipe(
      Effect.provide(Sync.connect()),
      Effect.provide(
        fromDeployment({ url: "https://test.convex.cloud/", token: Redacted.make("key") }),
      ),
      Effect.provideService(Socket.WebSocketConstructor, (url, options) => {
        connections.push([url, options]);
        return peer;
      }),
    ),
  );
  expect(connections).toEqual([["wss://test.convex.cloud/api/1.52.0/sync", undefined]]);
  expect(sent).toEqual([
    {
      type: "Connect",
      sessionId: expect.any(String),
      connectionCount: 0,
      lastCloseReason: null,
      clientTs: expect.any(Number),
    },
  ]);
});

test.each(["single", "split"])("limits a %s transition by its UTF-8 size", async (kind) => {
  const update = {
    type: "QueryUpdated",
    queryId: 0,
    value: "茶".repeat(200),
    logLines: [],
    journal: null,
  };
  const text = JSON.stringify({ ...transition, modifications: [update] });
  const bytes = new TextEncoder().encode(text).length;
  const mid = text.indexOf("茶") + 100;
  const frames =
    kind === "single" ? [text] : [chunk(0, text.slice(0, mid)), chunk(1, text.slice(mid))];
  const read = (limit: number) => {
    const peer = new Peer();
    const program = Effect.gen(function* () {
      for (const data of frames) peer.dispatchEvent(new MessageEvent("message", { data }));
      return yield* Stream.runCollect(Stream.take(Sync.transitions(), 1));
    });
    return Effect.runPromise(
      session(peer, program).pipe(Effect.provide(MaxMessageBytes.of(limit))),
    );
  };
  await expect(read(bytes)).resolves.toMatchObject([{ success: { modifications: [update] } }]);
  await expect(read(bytes - 1)).rejects.toMatchObject({
    reason: "InvalidMessage",
    message: expect.stringContaining(`${bytes - 1} bytes`),
  });
});

test.each([
  ["ModifyQuerySet", Sync.modifyQuerySet({ modifications: [] })],
  ["Authenticate", Sync.authenticate({ tokenType: "None" })],
] as const)(
  "%s keeps versions in order during concurrent sends and cancellation",
  async (type, send) => {
    const peer = new Peer();
    const versions: number[] = [];
    peer.send = (frame) => {
      const message = JSON.parse(String(frame));
      if (message.type === type) versions.push(message.baseVersion);
    };
    // Exercise switches between fibers without depending on the default scheduling budget.
    const change = Effect.provideService(send, Scheduler.MaxOpsBeforeYield, 4);
    const program = Effect.gen(function* () {
      yield* Effect.all([change, change, change], { concurrency: "unbounded" });
      expect(versions).toEqual([0, 1, 2]);

      // A cancelled change may already have gone out, but it must never leave a gap.
      for (let turns = 0; turns < 16; turns++) {
        const pending = yield* Effect.forkChild(change, { startImmediately: true });
        for (let i = 0; i < turns; i++) yield* Effect.yieldNow;
        yield* Fiber.interrupt(pending);
      }
      yield* change;
    });
    await Effect.runPromise(session(peer, program));
    expect(versions).toEqual(versions.map((_, index) => index));
  },
);

test("strict validation reports malformed updates and keeps reading transitions", async () => {
  const peer = new Peer();
  const updates = [
    { type: "QueryExploded", queryId: 0 },
    { type: "QueryUpdated", queryId: 0, logLines: [], journal: null },
    { type: "QueryFailed", queryId: 0, logLines: [], journal: null },
    { type: "QueryUpdated", queryId: 0, value: null, logLines: [], journal: null },
    { type: "QueryRemoved", queryId: 0 },
  ];
  peer.send = (frame) => {
    if (JSON.parse(String(frame)).type !== "ModifyQuerySet") return;
    for (const update of updates)
      peer.receive({ ...transition, endVersion: initial, modifications: [update] });
  };
  const results = await Effect.runPromise(
    session(
      peer,
      Effect.gen(function* () {
        yield* Sync.modifyQuerySet({ modifications: [] });
        return yield* Sync.transitions().pipe(Stream.take(updates.length), Stream.runCollect);
      }),
    ),
  );
  expect(results.map((result) => result._tag)).toEqual([
    "Failure",
    "Failure",
    "Failure",
    "Success",
    "Success",
  ]);
});

test("an unread transition stream fails only that reader, not pending or later calls", async () => {
  const peer = new Peer();
  peer.send = (frame) => {
    const { requestId, type } = JSON.parse(String(frame));
    if (type === "Connect") return;
    const ts = type === "Mutation" ? { ts: initial.ts } : {};
    peer.receive({
      type: type + "Response",
      requestId,
      result: null,
      success: true,
      logLines: [],
      ...ts,
    });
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

test("invalid replies identify the call without printing their values", async () => {
  const peer = new Peer();
  peer.send = (frame) => {
    const { requestId, type } = JSON.parse(String(frame));
    if (type === "Action")
      peer.receive({
        type: "ActionResponse",
        requestId,
        success: true,
        result: null,
        logLines: "private",
      });
  };
  const error = await Effect.runPromise(
    session(peer, Effect.flip(Sync.action({ udfPath: "todos:export", args: [] }))),
  );
  expect(error.reason).toBe("InvalidMessage");
  expect(error.message).toContain("Convex Action");
  expect(error.message).not.toContain("private");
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

test.each([
  ["AuthError", "Bad token", 0, true],
  ["AuthError", "JWT expired", null, false],
  ["AuthError", "Login rejected", 1, null],
  ["AuthError", "Token missing", undefined, undefined],
  ["FatalError", "Deployment is disabled", 0, undefined],
])(
  "%s preserves '%s' without attaching the request",
  async (type, message, baseVersion, authUpdateAttempted) => {
    const peer = new Peer();
    peer.send = (frame) => {
      if (JSON.parse(String(frame)).type === "Authenticate") {
        peer.receive({ type, error: message, baseVersion, authUpdateAttempted });
      }
    };
    const error = await Effect.runPromise(
      session(
        peer,
        Effect.gen(function* () {
          yield* Sync.authenticate({ tokenType: "User", value: Redacted.make("test-credential") });
          yield* Stream.runDrain(Sync.transitions());
        }).pipe(Effect.flip),
      ),
    );
    expect(error).toMatchObject({ _tag: "SyncError", reason: type, message });
    expect(error.baseVersion).toBe(type === "AuthError" ? (baseVersion ?? undefined) : undefined);
    expect(error.authUpdateAttempted).toBe(authUpdateAttempted ?? undefined);
    expect(JSON.stringify(error)).not.toContain("test-credential");
  },
);

test("an open failure preserves the transport diagnostic", async () => {
  const error = await Effect.runPromise(
    Effect.void.pipe(
      Effect.provide(Sync.connect({ url: "https://test.convex.cloud" })),
      Effect.provideService(Socket.WebSocketConstructor, () => {
        throw new Error("WebSocket transport unavailable");
      }),
      Effect.flip,
    ),
  );
  expect(error).toMatchObject({ _tag: "SyncError", reason: "OpenFailed" });
  expect(error.message).toContain("WebSocket transport unavailable");
});

test("a peer close preserves the code and the server's reason", async () => {
  const peer = new Peer();
  peer.send = (frame) => {
    if (JSON.parse(String(frame)).type === "Action") peer.close(4040, "Deployment paused");
  };
  const error = await Effect.runPromise(
    session(peer, Effect.flip(Sync.action({ udfPath: "todos:export", args: [] }))),
  );
  expect(error).toMatchObject({ _tag: "SyncError", reason: "Closed", closeCode: 4040 });
  expect(error.message).toContain("Deployment paused");
});
