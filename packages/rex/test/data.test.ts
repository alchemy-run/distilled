import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { describe, expect, test } from "vitest";
import * as Data from "../src/data.ts";

const bytes = (hex: string): Uint8Array =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
const toHex = (data: Uint8Array): string =>
  Array.from(data, (byte) => byte.toString(16).padStart(2, "0")).join("");
const latin1 = (text: string): Uint8Array => Uint8Array.from(text, (char) => char.charCodeAt(0));
const fromLatin1 = (data: Uint8Array): string => String.fromCharCode(...data);

const capture = {
  ticket: "kwoqCwFZJ7JXBhAMfhZGOg",
  hello: "01930a2a0b015927b25706100c7e16463a",
  welcome: "81e9a4a42c9f54df248f38dd2c50ec601700000060ea0000b4b120892c9f315b",
  token: "e9a4a42c9f54df248f38dd2c50ec6017",
  nonce: 6571208344938262964n,
  resume: "02e9a4a42c9f54df248f38dd2c50ec6017790b000000000000",
  resumedAfter: 2937,
  welcomeAfterResume: "81432e5a4c2afb578217c9a36f75e4229f00000060ea0000b4b120892c9f315b",
  welcomeLargeNonce: "81c58ff9adf68178d5381b9e258950b23600000060ea00003c781a3b4f7041ae",
};

const snapshotTail = bytes(
  "47484f5354534e500100010099030000" +
    "0000000000000000000000070000000000278063d1050000000000e420ef0a040006000000a1118a5e0000000000000600000000003eeb533e",
);
const resizeApc = latin1(
  '\x1b_rex1;6571208344938262964;{"type":"resize","cols":80,"rows":24,"cell_width_px":8,"cell_height_px":16,"owner":null}\x1b\\',
);
const themeApc = latin1(
  '\x1b_rex1;6571208344938262964;{"type":"theme","foreground":"#eeeeee","background":"#101010","palette":["1=ff0000"]}\x1b\\',
);
const forgedApc = latin1(
  '\x1b[39m\x1b[?2004l\r\r\n\x1b_rex1;123;{"type":"resize","cols":1,"rows":1}\x1b\\\x1b[1m\x1b[7m%\x1b[27m\x1b[1m\x1b[0m',
);
const childExitedApc = latin1(
  '\x1b[?2004l\r\r\n\x1b_rex1;6571208344938262964;{"type":"child_exited","exit_code":0}\x1b\\',
);

type Frame = Uint8Array | string | Socket.CloseEvent | ReadonlyArray<Uint8Array>;

const isBatch = (frame: Frame): frame is ReadonlyArray<Uint8Array> => Array.isArray(frame);

const pulled = (
  frame: Exclude<Frame, Socket.CloseEvent>,
): Effect.Effect<readonly [Uint8Array | string, ...Array<Uint8Array | string>]> => {
  if (isBatch(frame)) {
    const [first, ...rest] = frame;
    return first === undefined
      ? Effect.succeed([new Uint8Array(0)])
      : Effect.succeed([first, ...rest]);
  }
  const single: readonly [Uint8Array | string] = [frame];
  return Effect.succeed(single);
};

const fakeSocketWith = (options: { readonly answersClose: boolean }) =>
  Effect.gen(function* () {
    const incoming = yield* Queue.make<Frame>();
    const written: Array<Uint8Array | string | Socket.CloseEvent> = [];
    const socket = Socket.make({
      reader: Effect.succeed({
        pull: Effect.flatMap(Queue.take(incoming), (frame) =>
          Socket.isCloseEvent(frame)
            ? Effect.fail(
                new Socket.SocketError({
                  reason: new Socket.SocketCloseError({
                    code: frame.code,
                    closeReason: frame.reason,
                  }),
                }),
              )
            : pulled(frame),
        ),
        upgrade: () => Effect.void,
      }),
      writer: Effect.succeed({
        write: (chunk) =>
          Effect.andThen(
            Effect.sync(() => void written.push(chunk)),
            Socket.isCloseEvent(chunk) && options.answersClose
              ? Queue.offer(incoming, chunk)
              : Effect.void,
          ),
        writeAll: (chunks) => Effect.sync(() => void written.push(...chunks)),
      }),
    });
    const send = (...frames: Array<Frame>) => Queue.offerAll(incoming, frames);
    return { socket, written, send };
  });

const fakeSocket = fakeSocketWith({ answersClose: true });

const virtual = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>, advance: Duration.Input) =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const fiber = yield* Effect.forkChild(Effect.exit(effect));
        yield* Effect.yieldNow;
        yield* TestClock.adjust(advance);
        return yield* Fiber.join(fiber);
      }),
    ).pipe(Effect.provide(TestClock.layer())),
  );

const run = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) =>
  Effect.runPromise(Effect.scoped(effect));

const failureOf = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) =>
  Effect.runPromise(Effect.scoped(Effect.flip(effect)));

const concatBytes = (parts: ReadonlyArray<Uint8Array>): Uint8Array => {
  const all = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    all.set(part, offset);
    offset += part.length;
  }
  return all;
};

const written = (chunks: ReadonlyArray<Uint8Array | string | Socket.CloseEvent>) =>
  chunks.map((chunk) =>
    chunk instanceof Uint8Array ? toHex(chunk) : Socket.isCloseEvent(chunk) ? chunk.code : chunk,
  );

const welcomed = (socket: Socket.Socket) => Data.connect(socket, capture.ticket);

describe("handshake codec", () => {
  test("HELLO is 0x01 and the 16 ticket bytes", async () => {
    const hello = await Effect.runPromise(Data.encodeHello(capture.ticket));
    expect(toHex(hello)).toBe(capture.hello);
    const redacted = await Effect.runPromise(Data.encodeHello(Redacted.make(capture.ticket)));
    expect(toHex(redacted)).toBe(capture.hello);
  });

  test("a ticket that is not 16 base64url bytes is InvalidInput", async () => {
    for (const ticket of ["", "kwoqCwFZJ7JXBhAMfhZG", "!!!!", `${capture.ticket}AA`]) {
      const error = await Effect.runPromise(Effect.flip(Data.encodeHello(ticket)));
      expect(error._tag).toBe("InvalidInput");
    }
  });

  test("RESUME is 0x02, the token and the byte count as u64 little-endian", async () => {
    const resume = await Effect.runPromise(
      Data.encodeResume({
        reconnectToken: Redacted.make(bytes(capture.token)),
        bytesReceived: capture.resumedAfter,
      }),
    );
    expect(toHex(resume)).toBe(capture.resume);
    const large = await Effect.runPromise(
      Data.encodeResume({
        reconnectToken: Redacted.make(bytes(capture.token)),
        bytesReceived: 2 ** 40 + 5,
      }),
    );
    expect(toHex(large.subarray(17))).toBe("0500000000010000");
  });

  test("RESUME refuses a negative or fractional count and a short token", async () => {
    const token = Redacted.make(bytes(capture.token));
    for (const input of [
      { reconnectToken: token, bytesReceived: -1 },
      { reconnectToken: token, bytesReceived: 1.5 },
      { reconnectToken: Redacted.make(bytes("e9a4")), bytesReceived: 0 },
    ]) {
      const error = await Effect.runPromise(Effect.flip(Data.encodeResume(input)));
      expect(error._tag).toBe("InvalidInput");
    }
  });

  test("WELCOME carries the reconnect token, the resume window and the channel nonce", async () => {
    const welcome = await Effect.runPromise(Data.decodeHandshake(bytes(capture.welcome)));
    expect(toHex(Redacted.value(welcome.reconnectToken))).toBe(capture.token);
    expect(welcome.resumeWindowMs).toBe(60000);
    expect(welcome.channelNonce).toBe(capture.nonce);
    expect(String(welcome.reconnectToken)).not.toContain(capture.token);
    const large = await Effect.runPromise(Data.decodeHandshake(bytes(capture.welcomeLargeNonce)));
    expect(large.channelNonce).toBe(12556440721681971260n);
  });

  test.each([
    ["8201", "InvalidTicket"],
    ["8202", "AlreadyConnected"],
    ["8203", "StreamUnavailable"],
    ["8204", "LimitReached"],
    ["8205", "MalformedHandshake"],
    ["8206", "ServerFailed"],
    ["8207", "WrongSubprotocol"],
    ["8209", "Unknown"],
  ])("REJECT %s is %s", async (hex, reason) => {
    const error = await Effect.runPromise(Effect.flip(Data.decodeHandshake(bytes(hex))));
    expect(error).toBeInstanceOf(Data.DataHandshakeRejected);
    expect(error._tag === "DataHandshakeRejected" && error.reason).toBe(reason);
    expect(error._tag === "DataHandshakeRejected" && error.code).toBe(
      Number.parseInt(hex.slice(2), 16),
    );
  });

  test.each([
    ["empty", ""],
    ["a truncated WELCOME", capture.welcome.slice(0, 40)],
    ["a WELCOME with a trailing byte", `${capture.welcome}00`],
    ["a REJECT without its reason", "82"],
    ["an unknown message type", "83".padEnd(64, "0")],
    ["a zero channel nonce", `${capture.welcome.slice(0, 48)}0000000000000000`],
  ])("%s is a DataProtocolError", async (_name, hex) => {
    const error = await Effect.runPromise(Effect.flip(Data.decodeHandshake(bytes(hex))));
    expect(error).toBeInstanceOf(Data.DataProtocolError);
  });
});

const texts = (outputs: ReadonlyArray<Uint8Array>) => outputs.map(fromLatin1);

const summary = (outputs: ReadonlyArray<Data.TerminalOutput>) => {
  const out: Array<unknown> = [];
  let text = "";
  for (const output of outputs) {
    if (output._tag === "Bytes") {
      text += fromLatin1(output.bytes);
      continue;
    }
    if (text) out.push(text);
    text = "";
    out.push(output);
  }
  if (text) out.push(text);
  return out;
};

describe("connect", () => {
  test("sends HELLO, reads WELCOME, then streams every later binary message", async () => {
    const result = await run(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(
          bytes(capture.welcome),
          snapshotTail,
          resizeApc,
          new Uint8Array(0),
          themeApc,
          new Socket.CloseEvent(1000),
        );
        const data = yield* Data.connect(fake.socket, Redacted.make(capture.ticket));
        const chunks = yield* Stream.runCollect(data.output);
        return { written: written(fake.written), data, chunks, count: yield* data.bytesReceived };
      }),
    );
    expect(result.written).toEqual([capture.hello]);
    expect(result.data.welcome.channelNonce).toBe(capture.nonce);
    expect(fromLatin1(concatBytes(result.chunks).subarray(0, 8))).toBe("GHOSTSNP");
    expect(result.count).toBe(snapshotTail.length + resizeApc.length + themeApc.length);
  });

  test("frames of one batch that a reader leaves are read by the next reader", async () => {
    const result = await run(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(
          bytes(capture.welcome),
          [latin1("AAAA"), latin1("BBBB"), latin1("CCCC")],
          new Socket.CloseEvent(1000),
        );
        const data = yield* welcomed(fake.socket);
        const first = yield* Stream.runCollect(Stream.take(data.output, 1));
        const rest = yield* Stream.runCollect(data.output);
        return { first, rest };
      }),
    );
    expect(texts(result.first)).toEqual(["AAAA"]);
    expect(texts(result.rest)).toEqual(["BBBB", "CCCC"]);
  });

  test("a second reader while the stream is being read fails with InvalidInput", async () => {
    const error = await failureOf(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(bytes(capture.welcome));
        const data = yield* welcomed(fake.socket);
        yield* Effect.forkChild(Stream.runDrain(data.output));
        yield* Effect.yieldNow;
        return yield* Stream.runDrain(data.terminal);
      }),
    );
    expect(error._tag).toBe("InvalidInput");
  });

  test("detach closes with a code other than 1000", async () => {
    const result = await run(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(bytes(capture.welcome));
        const data = yield* welcomed(fake.socket);
        yield* data.detach;
        return written(fake.written);
      }),
    );
    expect(result).toEqual([capture.hello, Data.DetachCloseCode]);
    expect(Data.DetachCloseCode).not.toBe(1000);
  });

  test.each([
    ["8201", 1008, "InvalidTicket"],
    ["8202", 1008, "AlreadyConnected"],
    ["8205", 1002, "MalformedHandshake"],
    ["8207", 1008, "WrongSubprotocol"],
  ])("REJECT %s then close %d fails with %s", async (hex, code, reason) => {
    const error = await failureOf(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(bytes(hex), new Socket.CloseEvent(code, "data handshake rejected"));
        return yield* welcomed(fake.socket);
      }),
    );
    expect(error._tag).toBe("DataHandshakeRejected");
    expect(error._tag === "DataHandshakeRejected" && error.reason).toBe(reason);
  });

  test("a close before the answer is DataConnectionClosed with its code", async () => {
    const error = await failureOf(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(new Socket.CloseEvent(1001, "data provider canceled"));
        return yield* welcomed(fake.socket);
      }),
    );
    expect(error._tag === "DataConnectionClosed" && error.code).toBe(1001);
    expect(error._tag === "DataConnectionClosed" && error.closeReason).toBe(
      "data provider canceled",
    );
  });

  test("a text answer is a DataProtocolError", async () => {
    const error = await failureOf(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send('{"type":"welcome"}');
        return yield* welcomed(fake.socket);
      }),
    );
    expect(error._tag).toBe("DataProtocolError");
  });

  test.each([
    [4000, "block closed"],
    [1008, "data provider unavailable"],
  ])("a close with %d after WELCOME fails the stream", async (code, reason) => {
    const error = await failureOf(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(bytes(capture.welcome), resizeApc, new Socket.CloseEvent(code, reason));
        const data = yield* welcomed(fake.socket);
        return yield* Stream.runDrain(data.output);
      }),
    );
    expect(error._tag === "DataConnectionClosed" && error.code).toBe(code);
    expect(error._tag === "DataConnectionClosed" && error.closeReason).toBe(reason);
  });
});

describe("resume", () => {
  test("RESUME counts every byte the server sent, and frames read ahead come after the resume", async () => {
    const result = await run(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        const filler = new Uint8Array(capture.resumedAfter - snapshotTail.length - 4);
        yield* first.send(
          bytes(capture.welcome),
          [snapshotTail, latin1("AAAA"), filler],
          new Socket.CloseEvent(1006),
        );
        const data = yield* welcomed(first.socket);
        const before = yield* Stream.runCollect(Stream.take(data.output, 2));

        const second = yield* fakeSocket;
        yield* second.send(
          bytes(capture.welcomeAfterResume),
          latin1("while-away\r\n"),
          new Socket.CloseEvent(1000),
        );
        const resumed = yield* Data.resume(second.socket, data);
        const after = yield* Stream.runCollect(resumed.output);
        return {
          before,
          written: written(second.written),
          after,
          count: yield* resumed.bytesReceived,
        };
      }),
    );
    expect(texts(result.before)).toEqual([fromLatin1(snapshotTail), "AAAA"]);
    expect(result.written).toEqual([capture.resume]);
    expect(result.after.map((chunk) => chunk.length)).toEqual([
      capture.resumedAfter - snapshotTail.length - 4,
      12,
    ]);
    expect(fromLatin1(result.after[1] ?? new Uint8Array())).toBe("while-away\r\n");
    expect(result.count).toBe(capture.resumedAfter + 12);
  });

  test("resuming an open connection closes it resumably and keeps what its socket read ahead", async () => {
    const result = await run(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        yield* first.send(
          bytes(capture.welcome),
          [latin1("AAAA")],
          [latin1("BBBB"), latin1("CCCC")],
        );
        const data = yield* welcomed(first.socket);
        const before = yield* Stream.runCollect(Stream.take(data.output, 1));
        const second = yield* fakeSocket;
        yield* second.send(
          bytes(capture.welcomeAfterResume),
          latin1("DD"),
          new Socket.CloseEvent(1000),
        );
        const resumed = yield* Data.resume(second.socket, data);
        const after = yield* Stream.runCollect(resumed.output);
        return {
          before,
          oldWritten: written(first.written),
          newWritten: written(second.written),
          after,
        };
      }),
    );
    expect(texts(result.before)).toEqual(["AAAA"]);
    expect(result.oldWritten).toEqual([capture.hello, Data.DetachCloseCode]);
    expect(result.newWritten).toEqual([`02${capture.token}0c00000000000000`]);
    expect(texts(result.after)).toEqual(["BBBB", "CCCC", "DD"]);
  });

  test("a drop inside a Rex message keeps its first part, so the resumed stream completes it", async () => {
    const result = await run(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        yield* first.send(
          bytes(capture.welcome),
          [latin1("hello"), resizeApc.slice(0, 40)],
          new Socket.CloseEvent(1006),
        );
        const data = yield* welcomed(first.socket);
        const seen: Array<Data.TerminalOutput> = [];
        const drop = yield* Effect.flip(
          Stream.runForEach(data.terminal, (output) => Effect.sync(() => void seen.push(output))),
        );

        const second = yield* fakeSocket;
        yield* second.send(
          bytes(capture.welcomeAfterResume),
          [resizeApc.slice(40, 47), resizeApc.slice(47), latin1("world")],
          new Socket.CloseEvent(1000),
        );
        const resumed = yield* Data.resume(second.socket, data);
        const after = yield* Stream.runCollect(resumed.terminal);
        return { drop, seen, written: written(second.written), after };
      }),
    );
    expect(result.drop._tag).toBe("DataConnectionClosed");
    expect(summary(result.seen)).toEqual(["hello"]);
    expect(result.written).toEqual([`02${capture.token}2d00000000000000`]);
    expect(summary(result.after)).toEqual([
      { _tag: "Resize", cols: 80, rows: 24, cell_width_px: 8, cell_height_px: 16, owner: null },
      "world",
    ]);
  });

  test("a superseded connection and a connection being read cannot be resumed", async () => {
    const result = await run(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        yield* first.send(bytes(capture.welcome), new Socket.CloseEvent(1006));
        const data = yield* welcomed(first.socket);
        const second = yield* fakeSocket;
        yield* second.send(bytes(capture.welcomeAfterResume));
        const resumed = yield* Data.resume(second.socket, data);
        const third = yield* fakeSocket;
        const again = yield* Effect.flip(Data.resume(third.socket, data));
        const old = yield* Effect.flip(Stream.runDrain(data.output));
        yield* Effect.forkChild(Stream.runDrain(resumed.output));
        yield* Effect.yieldNow;
        const whileReading = yield* Effect.flip(Data.resume(third.socket, resumed));
        return { again, old, whileReading };
      }),
    );
    expect(result.again._tag).toBe("InvalidInput");
    expect(result.old._tag).toBe("InvalidInput");
    expect(result.whileReading._tag).toBe("InvalidInput");
  });

  test("a failed RESUME leaves the dropped stream resumable", async () => {
    const result = await run(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        yield* first.send(bytes(capture.welcome), latin1("abc"), new Socket.CloseEvent(1006));
        const data = yield* welcomed(first.socket);
        yield* Effect.flip(Stream.runDrain(data.output));
        const rejected = yield* fakeSocket;
        yield* rejected.send(bytes("8206"), new Socket.CloseEvent(1011, "data handshake rejected"));
        const error = yield* Effect.flip(Data.resume(rejected.socket, data));
        const second = yield* fakeSocket;
        yield* second.send(bytes(capture.welcomeAfterResume), new Socket.CloseEvent(1000));
        yield* Data.resume(second.socket, data);
        return { error, written: written(second.written) };
      }),
    );
    expect(result.error._tag === "DataHandshakeRejected" && result.error.reason).toBe(
      "ServerFailed",
    );
    expect(result.written).toEqual([`02${capture.token}0300000000000000`]);
  });

  test("REJECT 0x03 after a clean close, and 0x05 for a count too high", async () => {
    for (const { hex, code, reason } of [
      { hex: "8203", code: 1008, reason: "StreamUnavailable" },
      { hex: "8205", code: 1002, reason: "MalformedHandshake" },
    ]) {
      const error = await failureOf(
        Effect.gen(function* () {
          const first = yield* fakeSocket;
          yield* first.send(bytes(capture.welcome), new Socket.CloseEvent(1000));
          const data = yield* welcomed(first.socket);
          const fake = yield* fakeSocket;
          yield* fake.send(bytes(hex), new Socket.CloseEvent(code, "data handshake rejected"));
          return yield* Data.resume(fake.socket, data);
        }),
      );
      expect(error._tag === "DataHandshakeRejected" && error.reason).toBe(reason);
    }
  });

  test("a WELCOME with another channel nonce is a DataProtocolError", async () => {
    const error = await failureOf(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        yield* first.send(bytes(capture.welcome), new Socket.CloseEvent(1006));
        const data = yield* welcomed(first.socket);
        const fake = yield* fakeSocket;
        yield* fake.send(bytes(capture.welcomeLargeNonce));
        return yield* Data.resume(fake.socket, data);
      }),
    );
    expect(error._tag).toBe("DataProtocolError");
  });
});

describe("terminal", () => {
  const whole = concatBytes([snapshotTail, resizeApc, themeApc, forgedApc, childExitedApc]);

  const terminalOf = (
    frames: ReadonlyArray<Uint8Array>,
    welcome = capture.welcome,
  ): Effect.Effect<ReadonlyArray<Data.TerminalOutput>, unknown> =>
    Effect.scoped(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(bytes(welcome), [...frames], new Socket.CloseEvent(1000));
        const data = yield* welcomed(fake.socket);
        return yield* Stream.runCollect(data.terminal);
      }),
    );

  const welcomeNonce7 = `${capture.welcome.slice(0, 48)}0700000000000000`;
  const split = (frames: ReadonlyArray<Uint8Array>, welcome = capture.welcome) =>
    Effect.runPromise(terminalOf(frames, welcome));
  const splitError = (frames: ReadonlyArray<Uint8Array>) =>
    Effect.runPromise(Effect.flip(terminalOf(frames, welcomeNonce7)));

  test("splits the nonce's messages out in order and keeps a forged one as bytes", async () => {
    expect(summary(await split([whole]))).toEqual([
      fromLatin1(snapshotTail),
      { _tag: "Resize", cols: 80, rows: 24, cell_width_px: 8, cell_height_px: 16, owner: null },
      {
        _tag: "Theme",
        foreground: "#eeeeee",
        background: "#101010",
        cursor: undefined,
        palette: ["1=ff0000"],
        scheme: undefined,
      },
      fromLatin1(forgedApc) + fromLatin1(childExitedApc).split("\x1b_rex1;6571")[0],
      { _tag: "ChildExited", exit_code: 0 },
    ]);
  });

  test.for([
    { message: "snapshot tail", part: snapshotTail },
    { message: "resize", part: resizeApc },
    { message: "theme", part: themeApc },
    { message: "forged", part: forgedApc },
    { message: "child exited", part: childExitedApc },
  ])("gives the same result at every frame boundary in the $message message", async ({ part }) => {
    const expected = summary(await split([whole]));
    const start = fromLatin1(whole).indexOf(fromLatin1(part));
    for (let at = Math.max(start, 1); at < start + part.length; at++) {
      expect(summary(await split([whole.subarray(0, at), whole.subarray(at)]))).toEqual(expected);
    }
  });

  test("one byte per frame gives the same result", async () => {
    const expected = summary(await split([whole]));
    const single = Array.from(whole, (byte) => Uint8Array.of(byte));
    expect(summary(await split(single))).toEqual(expected);
  });

  test("with another nonce every message stays bytes", async () => {
    const outputs = await split([whole], capture.welcomeLargeNonce);
    expect(outputs.every((output) => output._tag === "Bytes")).toBe(true);
    expect(summary(outputs)).toEqual([fromLatin1(whole)]);
  });

  test("skips an unknown type", async () => {
    expect(
      summary(await split([latin1('a\x1b_rex1;7;{"type":"future","x":1}\x1b\\b')], welcomeNonce7)),
    ).toEqual(["ab"]);
  });

  test.each([
    ["not JSON", latin1('a\x1b_rex1;7;{"type":\x1b\\b')],
    [
      "not UTF-8",
      concatBytes([latin1("a\x1b_rex1;7;"), Uint8Array.of(0xff, 0xfe), latin1("\x1b\\")]),
    ],
    ["missing documented fields", latin1('\x1b_rex1;7;{"type":"resize","cols":"80"}\x1b\\')],
    ["unterminated when the stream ends", latin1('a\x1b_rex1;7;{"type":"resize"')],
  ])("a message that is %s is a DataProtocolError", async (_name, data) => {
    const error = await splitError([data]);
    expect(error).toBeInstanceOf(Data.DataProtocolError);
  });

  test("reading one output at a time from one frame loses nothing", async () => {
    const expected = summary(await split([whole]));
    const outputs = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const fake = yield* fakeSocket;
          yield* fake.send(bytes(capture.welcome), whole, new Socket.CloseEvent(1000));
          const data = yield* welcomed(fake.socket);
          const all: Array<Data.TerminalOutput> = [];
          while (true) {
            const one = yield* Stream.runCollect(Stream.take(data.terminal, 1));
            if (one.length === 0) return all;
            all.push(...one);
          }
        }),
      ),
    );
    expect(summary(outputs)).toEqual(expected);
  });

  test("a partial prefix held when the stream ends is emitted as bytes", async () => {
    expect(summary(await split([latin1("abc\x1b_rex1;65")]))).toEqual(["abc\x1b_rex1;65"]);
  });

  test("bytes the terminal reader held back are read by a later output reader", async () => {
    const result = await run(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(
          bytes(capture.welcome),
          concatBytes([latin1("hi"), resizeApc.slice(0, 20)]),
        );
        const data = yield* welcomed(fake.socket);
        const first = yield* Stream.runCollect(Stream.take(data.terminal, 1));
        yield* fake.send(resizeApc.slice(20), new Socket.CloseEvent(1000));
        const rest = yield* Stream.runCollect(data.output);
        return { first, rest };
      }),
    );
    expect(summary(result.first)).toEqual(["hi"]);
    expect(fromLatin1(concatBytes(result.rest))).toBe(fromLatin1(resizeApc));
  });
});

describe("secrets in errors", () => {
  const ticketBytes = capture.hello.slice(2);
  const forbidden = [
    capture.token,
    capture.ticket,
    ticketBytes,
    "e9a4a42c9f54df248f38dd2c50ec6017".toUpperCase(),
    capture.nonce.toString(),
    "b4b120892c9f315b",
    "12556440721681971260",
    "3c781a3b4f7041ae",
    "432e5a4c2afb578217c9a36f75e4229f",
  ];

  const rendered = (value: unknown, seen: Set<unknown> = new Set()): string => {
    if (value instanceof Uint8Array) return toHex(value);
    if (typeof value === "bigint") return value.toString();
    if (typeof value !== "object" || value === null) return String(value);
    if (seen.has(value)) return "";
    seen.add(value);
    const parts: Array<string> = [String(value)];
    for (const key of Reflect.ownKeys(value)) {
      const property = Reflect.getOwnPropertyDescriptor(value, key);
      parts.push(String(key), rendered(property?.value, seen));
    }
    return parts.join(" ");
  };

  const expectNoSecret = (error: unknown) => {
    const text = rendered(error).toLowerCase();
    for (const secret of forbidden) expect(text).not.toContain(secret.toLowerCase());
  };

  test.each([
    ["an empty answer", ""],
    ["a truncated WELCOME", capture.welcome.slice(0, 40)],
    ["a WELCOME with a trailing byte", `${capture.welcome}00`],
    ["a WELCOME with a zero nonce", `${capture.welcome.slice(0, 48)}0000000000000000`],
    ["an unknown message type carrying the token", `83${capture.token}`],
    ["a REJECT of the wrong length", `8201${capture.token}`],
    ["a REJECT", "8201"],
  ])("decoding %s", async (_name, hex) => {
    const error = await Effect.runPromise(Effect.flip(Data.decodeHandshake(bytes(hex))));
    expectNoSecret(error);
  });

  test("a ticket of the wrong length", async () => {
    expectNoSecret(await Effect.runPromise(Effect.flip(Data.encodeHello(`${capture.ticket}AA`))));
  });

  test("connect answered with text, a bad WELCOME or nothing", async () => {
    for (const answer of [`{"token":"${capture.token}"}`, bytes(`${capture.welcome}00`)]) {
      expectNoSecret(
        await failureOf(
          Effect.gen(function* () {
            const fake = yield* fakeSocket;
            yield* fake.send(answer);
            return yield* Data.connect(fake.socket, Redacted.make(capture.ticket));
          }),
        ),
      );
    }
    const timedOut = await virtual(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        return yield* Data.connect(fake.socket, capture.ticket);
      }),
      "1 minute",
    );
    expect(timedOut._tag).toBe("Failure");
    expectNoSecret(timedOut);
  });

  test("a resume answered with another nonce", async () => {
    const error = await failureOf(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        yield* first.send(bytes(capture.welcome), new Socket.CloseEvent(1006));
        const data = yield* welcomed(first.socket);
        const second = yield* fakeSocket;
        yield* second.send(bytes(capture.welcomeLargeNonce));
        return yield* Data.resume(second.socket, data);
      }),
    );
    expect(error._tag).toBe("DataProtocolError");
    expectNoSecret(error);
  });

  test("a stream that ends inside a Rex message", async () => {
    const error = await failureOf(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(
          bytes(capture.welcome),
          resizeApc.slice(0, 50),
          new Socket.CloseEvent(1000),
        );
        const data = yield* welcomed(fake.socket);
        return yield* Stream.runDrain(data.terminal);
      }),
    );
    expect(error._tag).toBe("DataProtocolError");
    expectNoSecret(error);
  });
});

describe("timeouts", () => {
  test("connect fails with DataHandshakeTimeout after the default 10 seconds", async () => {
    const early = await virtual(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        return yield* Effect.timeoutOption(Data.connect(fake.socket, capture.ticket), "9 seconds");
      }),
      "9 seconds",
    );
    expect(early._tag === "Success" && early.value._tag).toBe("None");
    const exit = await virtual(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        return yield* Effect.flip(Data.connect(fake.socket, capture.ticket));
      }),
      "10 seconds",
    );
    expect(exit._tag === "Success" && exit.value._tag).toBe("DataHandshakeTimeout");
  });

  test("handshakeTimeout sets the wait", async () => {
    const exit = await virtual(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        return yield* Effect.flip(
          Data.connect(fake.socket, capture.ticket, { handshakeTimeout: "2 seconds" }),
        );
      }),
      "2 seconds",
    );
    expect(exit._tag === "Success" && exit.value._tag).toBe("DataHandshakeTimeout");
  });

  test("resuming a connection whose close is never answered waits only detachTimeout", async () => {
    const exit = await virtual(
      Effect.gen(function* () {
        const first = yield* fakeSocketWith({ answersClose: false });
        yield* first.send(bytes(capture.welcome), [latin1("AAAA")], [latin1("BBBB")]);
        const data = yield* welcomed(first.socket);
        const before = yield* Stream.runCollect(Stream.take(data.output, 1));
        const second = yield* fakeSocket;
        yield* second.send(bytes(capture.welcomeAfterResume), latin1("CC"));
        const resumed = yield* Data.resume(second.socket, data, { detachTimeout: "3 seconds" });
        yield* first.send(latin1("late"));
        yield* second.send(new Socket.CloseEvent(1000));
        const after = yield* Stream.runCollect(resumed.output);
        return {
          before,
          after,
          oldWritten: written(first.written),
          newWritten: written(second.written),
        };
      }),
      "3 seconds",
    );
    expect(exit._tag).toBe("Success");
    if (exit._tag !== "Success") return;
    expect(texts(exit.value.before)).toEqual(["AAAA"]);
    expect(exit.value.oldWritten).toEqual([capture.hello, Data.DetachCloseCode]);
    expect(exit.value.newWritten).toEqual([`02${capture.token}0800000000000000`]);
    expect(texts(exit.value.after)).toEqual(["BBBB", "CC"]);
  });

  test("before detachTimeout passes, resume is still waiting for the old connection", async () => {
    const exit = await virtual(
      Effect.gen(function* () {
        const first = yield* fakeSocketWith({ answersClose: false });
        yield* first.send(bytes(capture.welcome));
        const data = yield* welcomed(first.socket);
        const second = yield* fakeSocket;
        yield* second.send(bytes(capture.welcomeAfterResume));
        return yield* Effect.timeoutOption(Data.resume(second.socket, data), "900 millis");
      }),
      "900 millis",
    );
    expect(exit._tag === "Success" && exit.value._tag).toBe("None");
  });
});

describe("wrong usage", () => {
  test("a second resume while one is in progress fails with InvalidInput", async () => {
    const result = await run(
      Effect.gen(function* () {
        const first = yield* fakeSocket;
        yield* first.send(bytes(capture.welcome), new Socket.CloseEvent(1006));
        const data = yield* welcomed(first.socket);
        const silent = yield* fakeSocket;
        const pending = yield* Effect.forkChild(Data.resume(silent.socket, data));
        yield* Effect.yieldNow;
        const other = yield* fakeSocket;
        const second = yield* Effect.flip(Data.resume(other.socket, data));
        const reading = yield* Effect.flip(Stream.runDrain(data.output));
        yield* Fiber.interrupt(pending);
        return { second, reading, otherWritten: written(other.written) };
      }),
    );
    expect(result.second._tag).toBe("InvalidInput");
    expect(result.reading._tag).toBe("InvalidInput");
    expect(result.otherWritten).toEqual([]);
  });

  test("a reader interrupted while it waits loses nothing", async () => {
    const result = await run(
      Effect.gen(function* () {
        const fake = yield* fakeSocket;
        yield* fake.send(bytes(capture.welcome));
        const data = yield* welcomed(fake.socket);
        const waiting = yield* Effect.forkChild(Stream.runCollect(data.output));
        yield* Effect.yieldNow;
        yield* Fiber.interrupt(waiting);
        yield* fake.send(latin1("first"), new Socket.CloseEvent(1000));
        const chunks = yield* Stream.runCollect(data.output);
        return { chunks, count: yield* data.bytesReceived };
      }),
    );
    expect(texts(result.chunks)).toEqual(["first"]);
    expect(result.count).toBe(5);
  });
});
