/**
 * Data connections -- hand-written: the bytes of a block, such as a terminal's
 * output, on a WebSocket of their own.
 *
 * `connect` opens one with the ticket `data.connect` returns, over a socket
 * from `openWebSocket` at `/api/data`. The handshake is one binary frame each
 * way (HELLO or RESUME, then WELCOME or REJECT), and the block's bytes follow.
 * `resume` continues a dropped stream from the bytes already received.
 */

import { fromBase64Url } from "@distilled.cloud/core/base64";
import * as Category from "@distilled.cloud/core/category";
import { hex } from "@distilled.cloud/core/crypto";
import { InvalidInput } from "@distilled.cloud/core/errors";
import { reveal } from "@distilled.cloud/core/redacted";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Option from "effect/Option";
import type * as Pull from "effect/Pull";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import type * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";

export const TerminalSubprotocol = "rex.data.terminal.v1";

const HELLO = 0x01;
const RESUME = 0x02;
const WELCOME = 0x81;
const REJECT = 0x82;
const TOKEN_BYTES = 16;
const WELCOME_BYTES = 32;
const REJECT_BYTES = 2;
const ESC = 0x1b;
const BACKSLASH = 0x5c;

export const RejectReasons = [
  "InvalidTicket",
  "AlreadyConnected",
  "StreamUnavailable",
  "LimitReached",
  "MalformedHandshake",
  "ServerFailed",
  "WrongSubprotocol",
  "Unknown",
] as const;

export type RejectReason = (typeof RejectReasons)[number];

export class DataHandshakeRejected
  extends /*@__PURE__*/ Schema.TaggedError<DataHandshakeRejected>()("DataHandshakeRejected", {
    reason: /*@__PURE__*/ Schema.Literals(RejectReasons),
    code: Schema.Number,
    message: Schema.String,
  }) {}

export class DataConnectionClosed
  extends /*@__PURE__*/ Schema.TaggedError<DataConnectionClosed>()("DataConnectionClosed", {
    code: Schema.Number,
    closeReason: Schema.String,
    message: Schema.String,
    cause: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withNetworkError) {}

export class DataProtocolError
  extends /*@__PURE__*/ Schema.TaggedError<DataProtocolError>()("DataProtocolError", {
    message: Schema.String,
    received: /*@__PURE__*/ Schema.optional(Schema.Unknown),
  }).pipe(Category.withParseError) {}

export class DataHandshakeTimeout
  extends /*@__PURE__*/ Schema.TaggedError<DataHandshakeTimeout>()("DataHandshakeTimeout", {
    message: Schema.String,
  }).pipe(Category.withTimeoutError) {}

export type DataError =
  | DataHandshakeRejected
  | DataHandshakeTimeout
  | DataConnectionClosed
  | DataProtocolError;

export interface DataOptions {
  readonly handshakeTimeout?: Duration.Input;
  readonly detachTimeout?: Duration.Input;
}

export interface Welcome {
  readonly reconnectToken: Redacted.Redacted<Uint8Array>;
  readonly resumeWindowMs: number;
  readonly channelNonce: bigint;
}

export interface ResumePoint {
  readonly reconnectToken: Redacted.Redacted<Uint8Array>;
  readonly bytesReceived: number;
}

export type DataStreamError = DataConnectionClosed | DataProtocolError | InvalidInput;

export interface DataStream {
  readonly welcome: Welcome;
  readonly output: Stream.Stream<Uint8Array, DataStreamError>;
  readonly terminal: Stream.Stream<TerminalOutput, DataStreamError>;
  readonly bytesReceived: Effect.Effect<number>;
  readonly detach: Effect.Effect<void, DataConnectionClosed>;
}

export const DetachCloseCode = 4999;

const rejection = (code: number): DataHandshakeRejected => {
  switch (code) {
    case 0x01:
      return new DataHandshakeRejected({
        reason: "InvalidTicket",
        code,
        message:
          "the ticket or token is unknown, expired, already used, issued to someone else, or its session is gone",
      });
    case 0x02:
      return new DataHandshakeRejected({
        reason: "AlreadyConnected",
        code,
        message: "this client already has a connection to that data source",
      });
    case 0x03:
      return new DataHandshakeRejected({
        reason: "StreamUnavailable",
        code,
        message: "the stream is not available",
      });
    case 0x04:
      return new DataHandshakeRejected({
        reason: "LimitReached",
        code,
        message: "opening the connection would pass a limit",
      });
    case 0x05:
      return new DataHandshakeRejected({
        reason: "MalformedHandshake",
        code,
        message:
          "the handshake was malformed or late, or a RESUME counted more bytes than were sent",
      });
    case 0x06:
      return new DataHandshakeRejected({
        reason: "ServerFailed",
        code,
        message: "the server failed",
      });
    case 0x07:
      return new DataHandshakeRejected({
        reason: "WrongSubprotocol",
        code,
        message: "the ticket or token was issued for a different subprotocol",
      });
    default:
      return new DataHandshakeRejected({
        reason: "Unknown",
        code,
        message: `the server rejected the handshake with unknown reason 0x${code.toString(16).padStart(2, "0")}`,
      });
  }
};

const malformed = (message: string, answer: Uint8Array): DataProtocolError =>
  new DataProtocolError({
    message,
    received: {
      type: answer.length === 0 ? "none" : `0x${(answer[0] ?? 0).toString(16).padStart(2, "0")}`,
      length: answer.length,
    },
  });

export const encodeHello = (
  ticket: string | Redacted.Redacted<string>,
): Effect.Effect<Uint8Array, InvalidInput> => {
  const bytes = fromBase64Url(reveal(ticket));
  if (bytes === undefined || bytes.length !== TOKEN_BYTES) {
    return Effect.fail(
      new InvalidInput({
        member: "ticket",
        message: `a data ticket is ${TOKEN_BYTES} bytes written as base64url`,
      }),
    );
  }
  const message = new Uint8Array(1 + TOKEN_BYTES);
  message[0] = HELLO;
  message.set(bytes, 1);
  return Effect.succeed(message);
};

export const encodeResume = (point: ResumePoint): Effect.Effect<Uint8Array, InvalidInput> => {
  const token = Redacted.value(point.reconnectToken);
  if (token.length !== TOKEN_BYTES) {
    return Effect.fail(
      new InvalidInput({
        member: "reconnectToken",
        message: `a reconnect token is ${TOKEN_BYTES} bytes`,
      }),
    );
  }
  if (!Number.isSafeInteger(point.bytesReceived) || point.bytesReceived < 0) {
    return Effect.fail(
      new InvalidInput({
        member: "bytesReceived",
        message: "bytesReceived is a whole number of bytes, at least 0",
      }),
    );
  }
  const message = new Uint8Array(1 + TOKEN_BYTES + 8);
  const view = new DataView(message.buffer);
  message[0] = RESUME;
  message.set(token, 1);
  view.setUint32(1 + TOKEN_BYTES, point.bytesReceived % 2 ** 32, true);
  view.setUint32(1 + TOKEN_BYTES + 4, Math.floor(point.bytesReceived / 2 ** 32), true);
  return Effect.succeed(message);
};

export const decodeHandshake = (
  message: Uint8Array,
): Effect.Effect<Welcome, DataHandshakeRejected | DataProtocolError> => {
  if (message.length === 0) {
    return Effect.fail(malformed("the server's handshake answer is empty", message));
  }
  if (message[0] === REJECT) {
    return message.length === REJECT_BYTES
      ? Effect.fail(rejection(message[1] ?? 0))
      : Effect.fail(malformed(`a REJECT is ${REJECT_BYTES} bytes, not ${message.length}`, message));
  }
  if (message[0] !== WELCOME) {
    return Effect.fail(malformed("the server's handshake answer is no WELCOME or REJECT", message));
  }
  if (message.length !== WELCOME_BYTES) {
    return Effect.fail(
      malformed(`a WELCOME is ${WELCOME_BYTES} bytes, not ${message.length}`, message),
    );
  }
  const view = new DataView(message.buffer, message.byteOffset, message.byteLength);
  const channelNonce = view.getBigUint64(24, true);
  if (channelNonce === 0n) {
    return Effect.fail(malformed("the WELCOME's channel nonce is 0", message));
  }
  return Effect.succeed({
    reconnectToken: Redacted.make(message.slice(1, 1 + TOKEN_BYTES)),
    resumeWindowMs: view.getUint32(20, true),
    channelNonce,
  });
};

const closedBy = (error: Socket.SocketError): DataConnectionClosed => {
  const reason = error.reason;
  return reason._tag === "SocketCloseError"
    ? new DataConnectionClosed({
        code: reason.code,
        closeReason: reason.closeReason ?? "",
        message: `the data connection closed with ${reason.code}${reason.closeReason ? ` (${reason.closeReason})` : ""}`,
      })
    : new DataConnectionClosed({
        code: 1006,
        closeReason: "",
        message: error.message,
        cause: error,
      });
};

const binaryFramesOf = (
  frames: ReadonlyArray<Uint8Array | string>,
): Array<Uint8Array> | DataProtocolError => {
  const bytes: Array<Uint8Array> = [];
  for (const frame of frames) {
    if (typeof frame === "string") {
      return new DataProtocolError({
        message: "the server sent a text message on a data connection",
        received: { type: "text", length: frame.length },
      });
    }
    if (frame.length > 0) bytes.push(frame);
  }
  return bytes;
};

const binaryFrames = (
  frames: ReadonlyArray<Uint8Array | string>,
): Effect.Effect<Array<Uint8Array>, DataProtocolError> => {
  const bytes = binaryFramesOf(frames);
  return bytes instanceof DataProtocolError ? Effect.fail(bytes) : Effect.succeed(bytes);
};

interface Received {
  bytesReceived: number;
  pending: Array<Uint8Array>;
  held: Uint8Array;
  inMessage: boolean;
  reading: boolean;
  resuming: boolean;
  reconnectToken: Redacted.Redacted<Uint8Array>;
  channelNonce: bigint;
  current: object;
  release: (timeout: Duration.Input) => Effect.Effect<void>;
  abandon: () => void;
}

const received = /*@__PURE__*/ new WeakMap<
  DataStream,
  { readonly state: Received; readonly self: object }
>();

const empty = /*@__PURE__*/ new Uint8Array(0);

const busy = (): InvalidInput =>
  new InvalidInput({
    member: "output",
    message: "a data stream is read by one reader at a time, and not while it resumes",
  });

const superseded = (): InvalidInput =>
  new InvalidInput({
    member: "output",
    message: "this connection was replaced by a resume; read the resumed data stream",
  });

const defaultHandshakeTimeout: Duration.Input = "10 seconds";
const defaultDetachTimeout: Duration.Input = "1 second";

const open = (
  socket: Socket.Socket,
  message: Effect.Effect<Uint8Array, InvalidInput>,
  previous: Received | undefined,
  options: DataOptions | undefined,
): Effect.Effect<DataStream, DataError | InvalidInput, Scope.Scope> =>
  Effect.gen(function* () {
    const reader = yield* Effect.mapError(socket.reader, closedBy);
    const writer = yield* socket.writer;
    const hello = yield* message;
    previous?.abandon();
    yield* Effect.mapError(writer.write(hello), closedBy);
    const [answer, ...early] = yield* Effect.mapError(reader.pull, closedBy).pipe(
      Effect.timeoutOrElse({
        duration: options?.handshakeTimeout ?? defaultHandshakeTimeout,
        orElse: () =>
          Effect.fail(
            new DataHandshakeTimeout({ message: "the server sent no WELCOME or REJECT in time" }),
          ),
      }),
    );
    if (typeof answer === "string") {
      return yield* new DataProtocolError({
        message: "the server answered the handshake with a text message",
        received: { type: "text", length: answer.length },
      });
    }
    const welcome = yield* decodeHandshake(answer);
    if (previous !== undefined && welcome.channelNonce !== previous.channelNonce) {
      return yield* new DataProtocolError({
        message: "the WELCOME after a RESUME carries a different channel nonce",
      });
    }
    const frames = yield* binaryFrames(early);
    const self = {};
    let ended = false;
    let closed = false;
    let abandoned = false;
    let failure: DataConnectionClosed | DataProtocolError | undefined;
    const state: Received = previous ?? {
      bytesReceived: 0,
      pending: [],
      held: empty,
      inMessage: false,
      reading: false,
      resuming: false,
      reconnectToken: welcome.reconnectToken,
      channelNonce: welcome.channelNonce,
      current: self,
      release: () => Effect.void,
      abandon: () => {},
    };
    state.current = self;
    state.reconnectToken = welcome.reconnectToken;
    const take = (more: ReadonlyArray<Uint8Array>) => {
      for (const frame of more) state.bytesReceived += frame.length;
      state.pending.push(...more);
    };
    take(frames);
    const prefix = ascii.encode(`\x1b_rex1;${welcome.channelNonce.toString()};`);

    const account = (exit: Exit.Exit<ReadonlyArray<Uint8Array | string>, Socket.SocketError>) =>
      Effect.sync(() => {
        if (abandoned) return;
        if (Exit.isSuccess(exit)) {
          const frames = binaryFramesOf(exit.value);
          if (frames instanceof DataProtocolError) {
            closed = true;
            failure = frames;
            return;
          }
          take(frames);
          return;
        }
        closed = true;
        const error = Cause.findErrorOption(exit.cause);
        if (Option.isNone(error)) {
          failure = new DataConnectionClosed({
            code: 1006,
            closeReason: "",
            message: "the data connection's reader stopped",
          });
          return;
        }
        if (error.value.reason._tag === "SocketCloseError" && error.value.reason.code === 1000) {
          ended = true;
          return;
        }
        failure = closedBy(error.value);
      });
    const requests = yield* Queue.unbounded<Deferred.Deferred<void>>();
    yield* Effect.forkScoped(
      Effect.forever(
        Effect.flatMap(Queue.take(requests), (done) =>
          Effect.andThen(
            closed || abandoned ? Effect.void : Effect.flatMap(Effect.exit(reader.pull), account),
            Deferred.succeed(done, undefined),
          ),
        ),
      ),
    );
    const pullMore: Effect.Effect<void> = Effect.flatMap(Deferred.make<void>(), (done) =>
      Effect.andThen(Queue.offer(requests, done), Deferred.await(done)),
    );

    const nextFrame: Effect.Effect<Uint8Array | undefined, DataStreamError> = Effect.suspend(() => {
      if (state.current !== self) return Effect.fail(superseded());
      const frame = state.pending.shift();
      if (frame !== undefined) return Effect.succeed(frame);
      if (ended) return Effect.succeed(undefined);
      if (failure !== undefined) return Effect.fail(failure);
      return Effect.andThen(pullMore, nextFrame);
    });

    const rawPull: Pull.Pull<readonly [Uint8Array], DataStreamError> = Effect.suspend(() => {
      if (state.current !== self) return Effect.fail(superseded());
      if (state.held.length > 0) {
        const chunk: readonly [Uint8Array] = [state.held];
        state.held = empty;
        state.inMessage = false;
        return Effect.succeed(chunk);
      }
      return Effect.flatMap(
        nextFrame,
        (frame): Pull.Pull<readonly [Uint8Array], DataStreamError> => {
          if (frame === undefined) return Cause.done();
          const chunk: readonly [Uint8Array] = [frame];
          return Effect.succeed(chunk);
        },
      );
    });

    const terminalPull: Pull.Pull<
      readonly [TerminalOutput, ...Array<TerminalOutput>],
      DataStreamError
    > = Effect.flatMap(
      nextFrame,
      (frame): Pull.Pull<readonly [TerminalOutput, ...Array<TerminalOutput>], DataStreamError> => {
        if (frame === undefined) {
          const tail = splitEnd(state);
          if (tail instanceof DataProtocolError) return Effect.fail(tail);
          state.held = empty;
          return tail === undefined ? Cause.done() : Effect.succeed([tail]);
        }
        const result = splitChunk(prefix, state, frame);
        if (result instanceof DataProtocolError) return Effect.fail(result);
        if (result._tag === "Held") {
          state.held = result.held;
          state.inMessage = result.inMessage;
          return terminalPull;
        }
        state.held = empty;
        state.inMessage = false;
        if (result.rest.length > 0) state.pending.unshift(result.rest);
        return Effect.succeed([result.output]);
      },
    );

    const exclusive = <A>(
      pull: Pull.Pull<readonly [A, ...Array<A>], DataStreamError>,
    ): Stream.Stream<A, DataStreamError> =>
      Stream.suspend((): Stream.Stream<A, DataStreamError> => {
        if (state.current !== self) return Stream.fail(superseded());
        if (state.reading || state.resuming) return Stream.fail(busy());
        state.reading = true;
        return Stream.ensuring(
          Stream.fromPull(Effect.succeed(pull)),
          Effect.sync(() => {
            state.reading = false;
          }),
        );
      });

    const detach = writer.write(new Socket.CloseEvent(DetachCloseCode, "detach"));
    const drain: Effect.Effect<void> = Effect.suspend(() =>
      closed || abandoned ? Effect.void : Effect.andThen(pullMore, drain),
    );
    state.release = (timeout) =>
      Effect.suspend(() =>
        closed
          ? Effect.void
          : Effect.andThen(Effect.exit(detach), Effect.timeoutOption(drain, timeout)),
      );
    state.abandon = () => {
      abandoned = true;
    };

    const stream: DataStream = {
      welcome,
      output: exclusive(rawPull),
      terminal: exclusive(terminalPull),
      bytesReceived: Effect.sync(() => state.bytesReceived),
      detach: Effect.mapError(detach, closedBy),
    };
    received.set(stream, { state, self });
    return stream;
  });

export const connect = (
  socket: Socket.Socket,
  ticket: string | Redacted.Redacted<string>,
  options?: DataOptions,
): Effect.Effect<DataStream, DataError | InvalidInput, Scope.Scope> =>
  open(socket, encodeHello(ticket), undefined, options);

const wrongUsage = (message: string): InvalidInput =>
  new InvalidInput({ member: "previous", message });

export const resume = (
  socket: Socket.Socket,
  previous: DataStream,
  options?: DataOptions,
): Effect.Effect<DataStream, DataError | InvalidInput, Scope.Scope> =>
  Effect.suspend(() => {
    const known = received.get(previous);
    if (known === undefined || known.state.current !== known.self) {
      return Effect.fail(
        wrongUsage("resume the latest data stream that connect or resume returned"),
      );
    }
    const state = known.state;
    if (state.reading) {
      return Effect.fail(wrongUsage("stop reading the dropped connection before resuming it"));
    }
    if (state.resuming) {
      return Effect.fail(wrongUsage("this data stream is already being resumed"));
    }
    state.resuming = true;
    return state.release(options?.detachTimeout ?? defaultDetachTimeout).pipe(
      Effect.andThen(
        open(
          socket,
          Effect.suspend(() =>
            encodeResume({
              reconnectToken: state.reconnectToken,
              bytesReceived: state.bytesReceived,
            }),
          ),
          state,
          options,
        ),
      ),
      Effect.ensuring(
        Effect.sync(() => {
          state.resuming = false;
        }),
      ),
    );
  });

export interface TerminalBytes {
  readonly _tag: "Bytes";
  readonly bytes: Uint8Array;
}

export interface TerminalResize {
  readonly _tag: "Resize";
  readonly cols: number;
  readonly rows: number;
  readonly cell_width_px: number;
  readonly cell_height_px: number;
  readonly owner: unknown;
}

export interface TerminalTheme {
  readonly _tag: "Theme";
  readonly foreground?: string | undefined;
  readonly background?: string | undefined;
  readonly cursor?: string | undefined;
  readonly palette?: ReadonlyArray<string> | undefined;
  readonly scheme?: string | undefined;
}

export interface TerminalChildExited {
  readonly _tag: "ChildExited";
  readonly exit_code: number;
}

export type TerminalOutput = TerminalBytes | TerminalResize | TerminalTheme | TerminalChildExited;

const isRecord = (value: unknown): value is { readonly [key: string]: unknown } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const optionalString = (value: unknown): value is string | undefined =>
  value === undefined || typeof value === "string";

const optionalStrings = (value: unknown): value is ReadonlyArray<string> | undefined =>
  value === undefined ||
  (Array.isArray(value) && value.every((item: unknown) => typeof item === "string"));

const utf8 = /*@__PURE__*/ new TextDecoder("utf-8", { fatal: true });
const ascii = /*@__PURE__*/ new TextEncoder();

const decodeRexMessage = (payload: Uint8Array): TerminalOutput | undefined | DataProtocolError => {
  let text: string;
  let json: unknown;
  try {
    text = utf8.decode(payload);
  } catch (cause) {
    return new DataProtocolError({
      message: `a Rex terminal message is not UTF-8: ${String(cause)}`,
      received: hex(payload),
    });
  }
  try {
    json = JSON.parse(text);
  } catch (cause) {
    return new DataProtocolError({
      message: `a Rex terminal message is not JSON: ${String(cause)}`,
      received: text,
    });
  }
  const invalid = new DataProtocolError({
    message: "a Rex terminal message does not have its documented fields",
    received: text,
  });
  if (!isRecord(json)) return invalid;
  switch (json.type) {
    case "resize": {
      const { cols, rows, cell_width_px, cell_height_px, owner } = json;
      return typeof cols === "number" &&
        typeof rows === "number" &&
        typeof cell_width_px === "number" &&
        typeof cell_height_px === "number"
        ? {
            _tag: "Resize",
            cols,
            rows,
            cell_width_px,
            cell_height_px,
            owner: owner ?? null,
          }
        : invalid;
    }
    case "theme": {
      const { foreground, background, cursor, palette, scheme } = json;
      return optionalString(foreground) &&
        optionalString(background) &&
        optionalString(cursor) &&
        optionalStrings(palette) &&
        optionalString(scheme)
        ? { _tag: "Theme", foreground, background, cursor, palette, scheme }
        : invalid;
    }
    case "child_exited": {
      const { exit_code } = json;
      return typeof exit_code === "number" ? { _tag: "ChildExited", exit_code } : invalid;
    }
    default:
      return undefined;
  }
};

interface SplitState {
  readonly held: Uint8Array;
  readonly inMessage: boolean;
}

type Split =
  | { readonly _tag: "Output"; readonly output: TerminalOutput; readonly rest: Uint8Array }
  | { readonly _tag: "Held"; readonly held: Uint8Array; readonly inMessage: boolean };

const prefixAt = (
  bytes: Uint8Array,
  at: number,
  prefix: Uint8Array,
): "match" | "partial" | "none" => {
  for (let i = 0; i < prefix.length; i++) {
    if (at + i >= bytes.length) return "partial";
    if (bytes[at + i] !== prefix[i]) return "none";
  }
  return "match";
};

const terminatorAt = (bytes: Uint8Array, from: number): number => {
  for (let i = from; i < bytes.length - 1; i++) {
    if (bytes[i] === ESC && bytes[i + 1] === BACKSLASH) return i;
  }
  return -1;
};

const joined = (held: Uint8Array, chunk: Uint8Array): Uint8Array => {
  if (held.length === 0) return chunk;
  const bytes = new Uint8Array(held.length + chunk.length);
  bytes.set(held);
  bytes.set(chunk, held.length);
  return bytes;
};

const splitChunk = (
  prefix: Uint8Array,
  state: SplitState,
  chunk: Uint8Array,
): Split | DataProtocolError => {
  const bytes = joined(state.held, chunk);
  const text = (from: number, to: number): Split => ({
    _tag: "Output",
    output: {
      _tag: "Bytes",
      bytes: from === 0 && to === bytes.length ? bytes : bytes.slice(from, to),
    },
    rest: bytes.subarray(to),
  });
  let scan = 0;
  let message = state.inMessage ? 0 : -1;
  while (true) {
    if (message >= 0) {
      const end = terminatorAt(bytes, message + prefix.length);
      if (end === -1) return { _tag: "Held", held: bytes.slice(message), inMessage: true };
      const decoded = decodeRexMessage(bytes.subarray(message + prefix.length, end));
      if (decoded instanceof DataProtocolError) return decoded;
      if (decoded !== undefined) {
        return { _tag: "Output", output: decoded, rest: bytes.subarray(end + 2) };
      }
      return end + 2 < bytes.length
        ? splitChunk(prefix, { held: empty, inMessage: false }, bytes.subarray(end + 2))
        : { _tag: "Held", held: empty, inMessage: false };
    }
    const esc = bytes.indexOf(ESC, scan);
    if (esc === -1) return text(0, bytes.length);
    const found = prefixAt(bytes, esc, prefix);
    if (found === "none") {
      scan = esc + 1;
      continue;
    }
    if (esc > 0) return text(0, esc);
    if (found === "partial") return { _tag: "Held", held: bytes.slice(esc), inMessage: false };
    message = esc;
  }
};

const splitEnd = (state: SplitState): TerminalBytes | undefined | DataProtocolError => {
  if (state.inMessage) {
    return new DataProtocolError({
      message: "the stream ended inside a Rex terminal message",
      received: { length: state.held.length },
    });
  }
  return state.held.length > 0 ? { _tag: "Bytes", bytes: state.held } : undefined;
};
