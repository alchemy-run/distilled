import * as ResponseValidation from "@distilled.cloud/core/response-validation";
import type * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import {
  API_REVISION,
  connect,
  type ConnectError,
  type EventStreamError,
  type RequestError,
  type EventFrame,
  RexConnection,
  RexEventDecodeError,
  events,
} from "../src/index.ts";
import { memoryPair } from "./memory-pair.ts";

const SESSION = "session:01a28629-89b5-7158-8748-436f550605ea";
const BLOCK = "block:01a28629-89b5-7245-9b97-881d9a6f44ca";

const sessionCreated = {
  type: "session_created",
  payload: { session: { session_id: SESSION, label: "cap" } },
};
const hostsChanged = {
  type: "hosts_changed",
  payload: { hash: "530125d5d0c85ddb8ef958dd78994deb54a3d0633ad0b745665fb9d1480ad10e" },
};
const sessionEvent = (event: Record<string, unknown>) => ({
  type: "session_event",
  payload: { session_id: SESSION, event },
});
const labelChanged = sessionEvent({
  type: "session_label_changed",
  payload: { label: "cap-renamed" },
});
const blockEvent = (payload: Record<string, unknown>) =>
  sessionEvent({ type: "block_event", payload: { block_id: BLOCK, ...payload } });
const titleChanged = blockEvent({
  creator_name: "com.superlogical.terminal",
  name: "title_changed",
  payload: { title: "cap-title", owner: { pid: 96559, name: "zsh" } },
});
const bell = blockEvent({ creator_name: "com.superlogical.terminal", name: "bell", payload: {} });

const welcome = {
  type: "welcome",
  protocol: "rex.control.v1",
  limits: { max_message_bytes: 1048576 },
  client: { id: "client:0001", reconnect_token: "token-1" },
  features: ["device_policy"],
  api_revision: API_REVISION,
  api_server_revision: API_REVISION,
};

const decodeFrame = Schema.decodeSync(
  Schema.fromJsonString(
    Schema.Struct({ type: Schema.String, id: Schema.optionalKey(Schema.String) }),
  ),
);

const replay = (
  payloads: ReadonlyArray<unknown>,
): Effect.Effect<
  ReadonlyArray<EventFrame>,
  ConnectError | RequestError | EventStreamError,
  Scope.Scope
> =>
  Effect.gen(function* () {
    const [clientEnd, serverEnd] = yield* memoryPair;
    const outbox = yield* Queue.make<string, Cause.Done>();
    yield* Effect.forkScoped(serverEnd.send(Stream.fromQueue(outbox)));
    yield* Effect.forkScoped(
      Stream.runForEach(serverEnd.incoming, (text) =>
        Effect.sync(() => {
          const frame = decodeFrame(text);
          if (frame.type === "hello") {
            Queue.offerUnsafe(outbox, JSON.stringify(welcome));
            return;
          }
          payloads.forEach((payload, index) =>
            Queue.offerUnsafe(outbox, JSON.stringify({ type: "event", seq: index + 1, payload })),
          );
          Queue.offerUnsafe(
            outbox,
            JSON.stringify({ type: "response", id: frame.id, seq: payloads.length, payload: {} }),
          );
        }),
      ),
    );
    const connection = yield* connect(clientEnd);
    const stream = yield* Effect.provideService(events, RexConnection, connection);
    yield* connection.request("server.ping", {});
    return yield* Stream.runCollect(Stream.take(stream, payloads.length));
  });

const run = (
  payloads: ReadonlyArray<unknown>,
  mode: typeof ResponseValidation.lenient = ResponseValidation.lenient,
): Promise<ReadonlyArray<EventFrame>> =>
  Effect.runPromise(Effect.scoped(replay(payloads)).pipe(Effect.provide(mode)));

const decoded = (frames: ReadonlyArray<EventFrame>) =>
  frames.map((frame) => (Result.isSuccess(frame) ? frame.success : frame.failure));

describe("events", () => {
  test("server, session and block events decode into their arms and narrow", async () => {
    const frames = await run([sessionCreated, labelChanged, titleChanged, bell, hostsChanged]);
    expect(decoded(frames)).toEqual([
      { seq: 1, event: sessionCreated },
      { seq: 2, event: labelChanged },
      { seq: 3, event: titleChanged },
      { seq: 4, event: bell },
      { seq: 5, event: hostsChanged },
    ]);
    const titles = frames.flatMap((frame) => {
      if (Result.isFailure(frame) || frame.success.event.type !== "session_event") return [];
      const inner = frame.success.event.payload.event;
      if (inner.type !== "block_event") return [];
      const block = inner.payload;
      return block.creator_name === "com.superlogical.terminal" && block.name === "title_changed"
        ? [block.payload.title]
        : [];
    });
    expect(titles).toEqual(["cap-title"]);
  });

  test("an unknown type at every level decodes into the level's catch-all arm", async () => {
    const unknownServer = { ...hostsChanged, type: "hosts_renamed" };
    const unknownSession = sessionEvent({ type: "session_pinned", payload: { label: "cap" } });
    const unknownCreator = blockEvent({ creator_name: "com.example.chart", name: "bell" });
    const unknownName = blockEvent({
      creator_name: "com.superlogical.terminal",
      name: "title_flashed",
      payload: { title: "cap-title" },
    });
    const frames = await run([unknownServer, unknownSession, unknownCreator, unknownName]);
    expect(decoded(frames)).toEqual([
      { seq: 1, event: unknownServer },
      { seq: 2, event: unknownSession },
      { seq: 3, event: unknownCreator },
      { seq: 4, event: unknownName },
    ]);
  });

  test("an undecodable event is a RexEventDecodeError with its seq, and later events still arrive", async () => {
    const badHash = { ...hostsChanged, payload: { hash: 7 } };
    const frames = await run([sessionCreated, badHash, labelChanged, titleChanged]);
    expect(
      frames.map((frame) => (Result.isSuccess(frame) ? frame.success.seq : frame.failure.seq)),
    ).toEqual([1, 2, 3, 4]);
    const failure = frames[1];
    expect(failure && Result.isFailure(failure) ? failure.failure : undefined).toEqual(
      new RexEventDecodeError({
        seq: 2,
        message: "event 2 does not match RexEvent: Expected a union member, got an object",
        received: badHash,
      }),
    );
    expect(decoded(frames)[2]).toEqual({ seq: 3, event: labelChanged });
  });

  test("an unmodeled key decodes in lenient mode and is a RexEventDecodeError in strict mode", async () => {
    const extra = { ...hostsChanged, payload: { ...hostsChanged.payload, color: "teal" } };
    const lenient = await run([extra, labelChanged]);
    const strict = await run([extra, labelChanged], ResponseValidation.strict);
    expect(decoded(lenient)).toEqual([
      { seq: 1, event: extra },
      { seq: 2, event: labelChanged },
    ]);
    expect(strict.map(Result.isFailure)).toEqual([true, false]);
    expect(decoded(strict)[1]).toEqual({ seq: 2, event: labelChanged });
  });
});
