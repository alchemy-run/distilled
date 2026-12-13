/**
 * Toolbox calls the REST protocol can't make -- hand-written.
 *
 * The Daytona v2 toolbox (`toolbox-openapi.json`) speaks three things
 * besides JSON over HTTP:
 *
 *   * Server-sent events: followed process logs
 *     (`GET /processes/{id}/logs?follow=true`, {@link streamProcessLogs}) and
 *     directory watches (`GET /files/watch`, {@link watchFiles}).
 *   * A WebSocket: a process's live output and stdin, raw bytes both ways
 *     (`GET /processes/{id}/attach`, {@link attachPty}).
 *   * multipart/form-data: bulk upload (`POST /files/bulk-upload`,
 *     {@link uploadFiles}) and bulk download (`POST /files/bulk-download`,
 *     {@link downloadFiles}), whose 200 carries a file or an error part per
 *     path.
 *
 * Every function here is sandbox-scoped like the generated toolbox
 * operations: configure `sandboxId` on the credentials, or provide
 * `withSandbox` / {@link withSandboxToken}. A toolbox call with no sandbox
 * fails with `ConfigError`. {@link attachPty} also needs a
 * `Socket.WebSocketConstructor` (`Socket.layerWebSocketConstructorGlobal` on
 * any runtime with a global `WebSocket`).
 */

import * as Category from "@distilled.cloud/core/category";
import type { Checked } from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { encodeLabel, InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as Lite from "@distilled.cloud/core/schema-lite-typed";
import { refreshing } from "@distilled.cloud/core/token-cache";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Sse from "effect/encoding/Sse";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import {
  applySandboxScope,
  callTargetsOther,
  checkSandboxScope,
  Credentials,
  type Config,
  type SandboxScope,
} from "./credentials.ts";
import { DaytonaParseError, TokenRequestFailed } from "./errors.ts";
import { requestHeaders, toolboxRoot, withCallSandbox } from "./protocol.ts";
import { resizeProcess, type ProcessDto, type ResizeProcessError } from "./services/processes.ts";
import { mintSandboxAccessToken } from "./services/sandboxes.ts";
import { closeCodeOf, openWebSocket, toWebSocketUrl } from "./websocket.ts";

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/**
 * A toolbox WebSocket failed: the handshake was refused, the connection
 * dropped, or the daemon closed it with an error code (`1008`: the attach
 * cursor is invalid or expired).
 */
export class ToolboxSocketError
  extends /*@__PURE__*/ Lite.TaggedError<ToolboxSocketError>()("ToolboxSocketError", {
    message: Lite.String,
    /** The WebSocket close code, when the daemon closed the socket. */
    closeCode: /*@__PURE__*/ Lite.optional(Lite.Number),
  }).pipe(Category.withServerError) {}

/**
 * A toolbox event stream (SSE) failed: the daemon refused it (`status` and
 * the envelope's `code`, such as `PROCESS_NOT_FOUND`, `INVALID_CURSOR` or
 * `CURSOR_EXPIRED`), answered with something that is not an event stream,
 * dropped the connection, or sent an event this SDK cannot read.
 */
export class ToolboxStreamError
  extends /*@__PURE__*/ Lite.TaggedError<ToolboxStreamError>()("ToolboxStreamError", {
    message: Lite.String,
    /** The HTTP status, when the daemon answered with an error. */
    status: /*@__PURE__*/ Lite.optional(Lite.Number),
    /** The error envelope's `code`, when the daemon sent one. */
    code: /*@__PURE__*/ Lite.optional(Lite.String),
    /** With `CURSOR_EXPIRED`: the first surviving log cursor, to resume from. */
    firstAvailableCursor: /*@__PURE__*/ Lite.optional(Lite.String),
  }).pipe(Category.withServerError) {}

/**
 * A bulk file transfer failed as a whole: a non-2xx answer (with Daytona's
 * `code` and `message`, such as `INVALID_FILE_PATH` or `FILE_ACCESS_DENIED`),
 * or a download whose multipart body is not one or ends early.
 */
export class BulkTransferFailed
  extends /*@__PURE__*/ Lite.TaggedError<BulkTransferFailed>()("BulkTransferFailed", {
    status: Lite.Number,
    message: Lite.String,
    code: /*@__PURE__*/ Lite.optional(Lite.String),
  }).pipe(Category.withServerError) {}

/** What resolving the sandbox's toolbox fails with. */
export type ToolboxSetupError = ConfigError | TokenRequestFailed;

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

const resolveCredentials = Effect.flatten(Credentials);

/** The credentials for a toolbox call, with its own `sandboxId` when it names one. */
const credentialsFor = (sandboxId: string | undefined) => withCallSandbox(sandboxId);

/** The `{ code, message }` of Daytona's error envelope. */
const ErrorEnvelopeFields = /*@__PURE__*/ Schema.Struct({
  code: /*@__PURE__*/ Schema.optional(Schema.String),
  message: /*@__PURE__*/ Schema.optional(Schema.String),
  firstAvailableCursor: /*@__PURE__*/ Schema.optional(Schema.NullOr(Schema.String)),
});

const envelopeOf = (text: string) =>
  Option.getOrUndefined(
    Schema.decodeUnknownOption(Schema.fromJsonString(ErrorEnvelopeFields))(text),
  );

const isOk = (status: number) => status >= 200 && status < 300;

/** A path label, encoded, or the `InvalidInput` that refuses it. */
const label = (member: string, value: string): Effect.Effect<string, InvalidInput> => {
  const encoded = encodeLabel(member, value);
  return encoded instanceof InvalidInput ? Effect.fail(encoded) : Effect.succeed(encoded);
};

/** `params` without the unset members, as URL query parameters. */
const queryOf = (params: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );

/** A non-2xx response's status, envelope `code` and message, and `firstAvailableCursor`. */
const failureOf = (response: HttpClientResponse.HttpClientResponse) =>
  Effect.map(Effect.result(response.text), (text) => {
    if (text._tag === "Failure") {
      return {
        status: response.status,
        message: `HTTP ${response.status} (body unreadable: ${text.failure.message})`,
        code: undefined,
        firstAvailableCursor: undefined,
      };
    }
    const envelope = envelopeOf(text.success);
    return {
      status: response.status,
      message: envelope?.message ?? (text.success || `HTTP ${response.status}`),
      code: envelope?.code,
      firstAvailableCursor: envelope?.firstAvailableCursor ?? undefined,
    };
  });

// ---------------------------------------------------------------------------
// Server-sent events
// ---------------------------------------------------------------------------

/** One dispatched server-sent event. */
export interface SseEvent {
  /** The `event:` name; `message` when the event set none. */
  readonly event: string;
  /** The `data:` lines, joined with `\n`. */
  readonly data: string;
  /** The last `id:` the stream set, at or before this event. */
  readonly id?: string;
  /** The reconnection delay in milliseconds, when a `retry:` line came with this event. */
  readonly retry?: number;
}

/** The default largest pending event a stream may hold: 10 MiB of text. */
export const DEFAULT_MAX_SSE_EVENT_SIZE = 10 * 1024 * 1024;

interface SseStep {
  readonly events: ReadonlyArray<SseEvent>;
  readonly error?: Sse.SseError;
}

/**
 * An incremental SSE parser over Effect's (`effect/encoding/Sse`, the WHATWG
 * algorithm: `\r\n`, `\r` and `\n` line ends, multi-line `data:` joined with
 * `\n`, a blank line dispatches). On top of it: `retry:` attaches to the
 * next dispatched event, a named event with no `data:` still dispatches
 * (Daytona's `start` and `eof` may carry none), and `end` flushes an event
 * the stream did not finish with a blank line.
 */
const makeSseParser = (maxEventSize: number) => {
  let events: Array<SseEvent> = [];
  let retry: number | undefined;
  const parser = Sse.makeParser(
    (parsed) => {
      if (parsed._tag === "Retry") {
        retry = Duration.toMillis(parsed.duration);
        return;
      }
      events.push({
        event: parsed.event,
        data: parsed.data,
        ...(parsed.id !== undefined ? { id: parsed.id } : {}),
        ...(retry !== undefined ? { retry } : {}),
      });
      retry = undefined;
    },
    { maxEventSize, dispatchEmptyNamedEvents: true },
  );
  const step = (error: Sse.SseError | undefined): SseStep => {
    const out = events;
    events = [];
    return error === undefined ? { events: out } : { events: out, error };
  };
  return {
    feed: (text: string): SseStep => step(parser.feed(text)),
    // Ends any open line, then dispatches what it held.
    end: (): SseStep => step(parser.feed("\n\n")),
  };
};

/**
 * Parse a complete server-sent events text into its events, including a
 * last event the text does not end with a blank line.
 */
export const parseSseEvents = (text: string): ReadonlyArray<SseEvent> => {
  // The whole text is in memory already, so no event is too large.
  const parser = makeSseParser(Number.POSITIVE_INFINITY);
  return [...parser.feed(text).events, ...parser.end().events];
};

/**
 * Decode a byte stream of server-sent events. Chunk boundaries may fall
 * anywhere, inside a line or a UTF-8 character. The last event is flushed
 * when the bytes end. An event larger than `maxEventSize` fails the stream
 * with {@link ToolboxStreamError}, after the events before it.
 */
export const decodeSse = <E, R>(
  bytes: Stream.Stream<Uint8Array, E, R>,
  options: { readonly maxEventSize?: number } = {},
): Stream.Stream<SseEvent, E | ToolboxStreamError, R> =>
  Stream.suspend(() => {
    const parser = makeSseParser(options.maxEventSize ?? DEFAULT_MAX_SSE_EVENT_SIZE);
    const emit = (step: SseStep): Stream.Stream<SseEvent, ToolboxStreamError> =>
      step.error === undefined
        ? Stream.fromIterable(step.events)
        : Stream.concat(
            Stream.fromIterable(step.events),
            Stream.fail(new ToolboxStreamError({ message: step.error.message })),
          );
    return bytes.pipe(
      Stream.decodeText(),
      Stream.flatMap((text) => emit(parser.feed(text))),
      Stream.concat(Stream.suspend(() => emit(parser.end()))),
    );
  });

/** Open a toolbox event stream: the 2xx `text/event-stream` body, or why not. */
const openEventStream = (
  path: string,
  query: Record<string, string | undefined>,
  headers: Record<string, string | undefined>,
  sandboxId: string | undefined,
): Effect.Effect<
  Stream.Stream<Uint8Array, ToolboxStreamError>,
  ToolboxStreamError | ToolboxSetupError | InvalidInput,
  Credentials | HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const creds = yield* credentialsFor(sandboxId);
    const root = yield* toolboxRoot(creds);
    const client = yield* HttpClient.HttpClient;
    const transport = (cause: HttpClientError.HttpClientError) =>
      new ToolboxStreamError({ message: `Daytona event stream ${path} failed: ${cause.message}` });
    const response = yield* client
      .execute(
        HttpClientRequest.get(`${root}${path}`).pipe(
          HttpClientRequest.setUrlParams(queryOf(query)),
          HttpClientRequest.setHeaders({
            ...requestHeaders(creds),
            ...queryOf(headers),
            Accept: "text/event-stream",
          }),
        ),
      )
      .pipe(Effect.mapError(transport));
    if (!isOk(response.status)) {
      return yield* new ToolboxStreamError(yield* failureOf(response));
    }
    const contentType = response.headers["content-type"] ?? "";
    if (!contentType.toLowerCase().startsWith("text/event-stream")) {
      return yield* new ToolboxStreamError({
        status: response.status,
        message: `Expected a text/event-stream answer from ${path}, got ${contentType || "no content type"}`,
      });
    }
    return Stream.mapError(response.stream, transport);
  });

/** Decode one event's JSON `data` with `schema`, or fail naming the event. */
const decodeEventData =
  <S extends Schema.Top & { readonly DecodingServices: never }>(schema: S) =>
  (event: SseEvent): Effect.Effect<S["Type"], ToolboxStreamError> =>
    Schema.decodeUnknownEffect(Schema.fromJsonString(schema))(event.data).pipe(
      Effect.mapError(
        (cause) =>
          new ToolboxStreamError({
            message: `Daytona sent a malformed \`${event.event}\` event: ${cause.message}`,
          }),
      ),
    );

// ---------------------------------------------------------------------------
// Followed process logs
// ---------------------------------------------------------------------------

/** One log frame (`LogFrameDto`). */
export interface LogFrame {
  /** Cursor naming this frame; resume after it with `cursor` or `lastEventId`. */
  readonly cursor: string;
  /** `stdout`, `stderr`, `pty`, `setup`, `display`, `execute_result`, `error`, ... */
  readonly channel: string;
  /** Unix timestamp in milliseconds. */
  readonly timestamp: number;
  /** The payload in the requested encoding (`text`, or standard padded `base64`). */
  readonly data: string;
}

export const LogFrame: Schema.Codec<LogFrame> = /*@__PURE__*/ Schema.Struct({
  cursor: Schema.String,
  channel: Schema.String,
  timestamp: Schema.Number,
  data: Schema.String,
});

/**
 * The process's state (`ProcessStateEventDto`): the process record
 * (`ProcessDto`) at the stream position `cursor`. `cursor`, `id` and
 * `state` are checked; the other members are as the daemon sent them.
 */
export type ProcessStateEvent = ProcessDto & { readonly cursor: string };

const ProcessStateEventFields = /*@__PURE__*/ Schema.StructWithRest(
  /*@__PURE__*/ Schema.Struct({
    cursor: Schema.String,
    id: Schema.String,
    state: Schema.String,
  }),
  [/*@__PURE__*/ Schema.Record(Schema.String, Schema.Unknown)],
);

/** The requested cursor expired (`ProcessWarningEventDto`); resume from `firstAvailableCursor`. */
export interface ProcessWarningEvent {
  readonly cursor: string;
  readonly message: string;
  readonly firstAvailableCursor: string;
}

export const ProcessWarningEvent: Schema.Codec<ProcessWarningEvent> = /*@__PURE__*/ Schema.Struct({
  cursor: Schema.String,
  message: Schema.String,
  firstAvailableCursor: Schema.String,
});

/** The stream failed at `cursor` (`ProcessErrorEventDto`). */
export interface ProcessErrorEvent {
  readonly cursor: string;
  readonly message: string;
}

export const ProcessErrorEvent: Schema.Codec<ProcessErrorEvent> = /*@__PURE__*/ Schema.Struct({
  cursor: Schema.String,
  message: Schema.String,
});

/** The process's output ended (`ProcessEofEventDto`); `cursor` is the final one. */
export interface ProcessEofEvent {
  readonly cursor: string;
}

export const ProcessEofEvent: Schema.Codec<ProcessEofEvent> = /*@__PURE__*/ Schema.Struct({
  cursor: Schema.String,
});

/** One event of a followed log stream, by its SSE event name. */
export type ProcessLogEvent =
  | { readonly event: "log"; readonly id?: string; readonly data: LogFrame }
  | { readonly event: "state"; readonly id?: string; readonly data: ProcessStateEvent }
  | { readonly event: "warning"; readonly id?: string; readonly data: ProcessWarningEvent }
  | { readonly event: "error"; readonly id?: string; readonly data: ProcessErrorEvent }
  | { readonly event: "eof"; readonly id?: string; readonly data: ProcessEofEvent };

export interface StreamProcessLogsRequest {
  /** Process id or live alias. */
  readonly id: string;
  /** Resume after this cursor; from the beginning when omitted. */
  readonly cursor?: string;
  /** Payload encoding of `log` frames. @default "text" */
  readonly encoding?: "text" | "base64";
  /** Resume after this cursor, as `Last-Event-ID`; wins over `cursor`. */
  readonly lastEventId?: string;
  /** The sandbox this call acts on, in place of the credentials' sandbox. */
  readonly sandboxId?: string;
}

const withId = (event: SseEvent) => (event.id !== undefined ? { id: event.id } : {});

/** The typed event, or none for an event name this SDK does not know. */
const decodeLogEvent = (
  event: SseEvent,
): Effect.Effect<ReadonlyArray<ProcessLogEvent>, ToolboxStreamError> => {
  switch (event.event) {
    case "log":
      return Effect.map(decodeEventData(LogFrame)(event), (data) => [
        { event: "log", ...withId(event), data },
      ]);
    case "state":
      return Effect.map(decodeEventData(ProcessStateEventFields)(event), (data) => [
        // The checked members are the record's; the rest is the daemon's own.
        { event: "state", ...withId(event), data: data as unknown as ProcessStateEvent },
      ]);
    case "warning":
      return Effect.map(decodeEventData(ProcessWarningEvent)(event), (data) => [
        { event: "warning", ...withId(event), data },
      ]);
    case "error":
      return Effect.map(decodeEventData(ProcessErrorEvent)(event), (data) => [
        { event: "error", ...withId(event), data },
      ]);
    case "eof":
      return Effect.map(decodeEventData(ProcessEofEvent)(event), (data) => [
        { event: "eof", ...withId(event), data },
      ]);
    default:
      // SSE receivers ignore event names they do not listen for; Daytona may add some.
      return Effect.succeed([]);
  }
};

/**
 * Follow a process's logs as server-sent events
 * (`GET /processes/{id}/logs?follow=true`): `log` frames, `state` changes,
 * a `warning` when the requested cursor expired, an `error` when the daemon
 * could not read on, and `eof`, after which the stream ends. Resume a
 * dropped stream with the last cursor seen as `lastEventId`.
 */
export const streamProcessLogs = (
  request: StreamProcessLogsRequest,
): Stream.Stream<
  ProcessLogEvent,
  ToolboxStreamError | ToolboxSetupError | InvalidInput,
  Credentials | HttpClient.HttpClient
> =>
  Stream.unwrap(
    Effect.gen(function* () {
      const id = yield* label("id", request.id);
      const body = yield* openEventStream(
        `/processes/${id}/logs`,
        { follow: "true", cursor: request.cursor, encoding: request.encoding },
        { "Last-Event-ID": request.lastEventId },
        request.sandboxId,
      );
      return decodeSse(body).pipe(
        Stream.mapEffect(decodeLogEvent),
        Stream.flattenIterable,
        Stream.takeUntil((event) => event.event === "eof"),
      );
    }),
  );

// ---------------------------------------------------------------------------
// Directory watch
// ---------------------------------------------------------------------------

/** A change in the watched directory (`WatchFsEvent`). */
export interface WatchFsEvent {
  /** `create`, `write`, `remove`, `rename` or `chmod`. */
  readonly type: string;
  /** Path relative to the watched root. */
  readonly name: string;
  readonly isDir: boolean;
  /** Unix epoch milliseconds when the API emitted the event. */
  readonly timestamp: number;
}

export const WatchFsEvent: Schema.Codec<WatchFsEvent> = /*@__PURE__*/ Schema.Struct({
  type: Schema.String,
  name: Schema.String,
  isDir: Schema.Boolean,
  timestamp: Schema.Number,
});

/** The daemon dropped events before it could send them (`WatchOverflowEvent`). */
export interface WatchOverflowEvent {
  readonly dropped: boolean;
}

export const WatchOverflowEvent: Schema.Codec<WatchOverflowEvent> = /*@__PURE__*/ Schema.Struct({
  dropped: Schema.Boolean,
});

/** Daytona's error envelope, as the watch's terminal `error` event carries it. */
export interface ErrorEnvelope {
  readonly code: string;
  readonly message: string;
  readonly source?: string;
  readonly trace_id?: string;
}

export const ErrorEnvelope: Schema.Codec<ErrorEnvelope> = /*@__PURE__*/ Schema.Struct({
  code: Schema.String,
  message: Schema.String,
  source: /*@__PURE__*/ Schema.optional(Schema.String),
  trace_id: /*@__PURE__*/ Schema.optional(Schema.String),
});

/** One event of a directory watch, by its SSE event name. */
export type WatchFilesEvent =
  | { readonly event: "start" }
  | { readonly event: "fs"; readonly data: WatchFsEvent }
  | { readonly event: "overflow"; readonly data: WatchOverflowEvent }
  | { readonly event: "error"; readonly data: ErrorEnvelope };

export interface WatchFilesRequest {
  /** Absolute directory path to watch. */
  readonly path: string;
  /** Watch nested subdirectories too. */
  readonly recursive?: boolean;
  /** The sandbox this call acts on, in place of the credentials' sandbox. */
  readonly sandboxId?: string;
}

const decodeWatchEvent = (
  event: SseEvent,
): Effect.Effect<ReadonlyArray<WatchFilesEvent>, ToolboxStreamError> => {
  switch (event.event) {
    case "start":
      return Effect.succeed([{ event: "start" }]);
    case "fs":
      return Effect.map(decodeEventData(WatchFsEvent)(event), (data) => [{ event: "fs", data }]);
    case "overflow":
      return Effect.map(decodeEventData(WatchOverflowEvent)(event), (data) => [
        { event: "overflow", data },
      ]);
    case "error":
      return Effect.map(decodeEventData(ErrorEnvelope)(event), (data) => [
        { event: "error", data },
      ]);
    default:
      // SSE receivers ignore event names they do not listen for; Daytona may add some.
      return Effect.succeed([]);
  }
};

/**
 * Watch a directory as server-sent events (`GET /files/watch`): `start`
 * once the watch is in place, then an `fs` event per change and `overflow`
 * when the daemon dropped some. On macOS a permission denial found after the
 * watch started arrives as a terminal `error` event, and the stream ends.
 */
export const watchFiles = (
  request: WatchFilesRequest,
): Stream.Stream<
  WatchFilesEvent,
  ToolboxStreamError | ToolboxSetupError | InvalidInput,
  Credentials | HttpClient.HttpClient
> =>
  Stream.unwrap(
    Effect.map(
      openEventStream(
        "/files/watch",
        {
          path: request.path,
          recursive: request.recursive === undefined ? undefined : String(request.recursive),
        },
        {},
        request.sandboxId,
      ),
      (body) =>
        decodeSse(body).pipe(
          Stream.mapEffect(decodeWatchEvent),
          Stream.flattenIterable,
          Stream.takeUntil((event) => event.event === "error"),
        ),
    ),
  );

// ---------------------------------------------------------------------------
// Process attach (WebSocket)
// ---------------------------------------------------------------------------

export interface AttachPtyRequest {
  /** Process id or live alias. */
  readonly id: string;
  /** Replay the logs after this cursor, through the connection time, before live output. */
  readonly cursor?: string;
  /** The sandbox this call acts on, in place of the credentials' sandbox. */
  readonly sandboxId?: string;
  /**
   * A sandbox access token to attach with, in place of the credentials'
   * token. Pass one only from `Sandboxes.mintSandboxAccessToken`: with
   * `query` auth it travels in the URL.
   */
  readonly token?: Redacted.Redacted<string>;
  /**
   * How the token travels: `query` sends it as `?daytona_token=`, which
   * every `WebSocket` (browsers and workerd included) can do; `header`
   * sends `Authorization: Bearer`, which needs a Node or Bun
   * `WebSocketConstructor`. `?daytona_token=` is for sandbox access tokens
   * only: `query` needs `token`, or credentials from `withSandbox({
   * sandboxToken })` / {@link withSandboxToken}, and fails with
   * `InvalidInput` otherwise, so an API key or platform token never goes in
   * a URL. @default "query" for a sandbox access token, else "header"
   */
  readonly auth?: "query" | "header";
}

/**
 * A live attachment to a process: its output and stdin as raw bytes. It
 * closes with the scope it was opened in; the process keeps running.
 */
export interface PtyAttachment {
  /**
   * Output bytes until the process exits or the socket closes. A close
   * other than `1000` fails it with {@link ToolboxSocketError} carrying the
   * close code (`1008`: the cursor is invalid or expired). Consume it once.
   */
  readonly output: Stream.Stream<Uint8Array, ToolboxSocketError>;
  /** Write to the process's stdin (keystrokes, commands with `\n`, control bytes). */
  readonly write: (data: string | Uint8Array) => Effect.Effect<void, ToolboxSocketError>;
  /** Resize the PTY (`POST /processes/{id}/resize`). */
  readonly resize: (
    cols: number,
    rows: number,
  ) => Effect.Effect<void, ResizeProcessError | ToolboxSetupError>;
  /** Close the attachment (1000) now, before the scope does. */
  readonly close: Effect.Effect<void, ToolboxSocketError>;
}

const textEncoder = /*@__PURE__*/ new TextEncoder();

const bytesOf = (frame: Uint8Array | string): Uint8Array =>
  typeof frame === "string" ? textEncoder.encode(frame) : frame;

const socketFailure = (error: Socket.SocketError, what: string): ToolboxSocketError => {
  const closeCode = closeCodeOf(error);
  return new ToolboxSocketError({
    message:
      closeCode === 1008
        ? `${what} closed by policy (1008): the cursor is invalid or expired`
        : `${what} failed: ${error.message}`,
    ...(closeCode !== undefined ? { closeCode } : {}),
  });
};

/**
 * Attach to a process over a WebSocket (`GET /processes/{id}/attach`): its
 * live output and stdin, raw bytes both ways, with no framing. With
 * `cursor`, the logs after it are replayed first. The socket opens before
 * this succeeds, so a refused handshake fails here.
 */
export const attachPty = (
  request: AttachPtyRequest,
): Effect.Effect<
  PtyAttachment,
  ToolboxSocketError | ToolboxSetupError | InvalidInput,
  Credentials | HttpClient.HttpClient | Socket.WebSocketConstructor | Scope.Scope
> =>
  Effect.gen(function* () {
    const id = yield* label("id", request.id);
    const services = yield* Effect.context<Credentials | HttpClient.HttpClient>();
    const creds = yield* credentialsFor(request.sandboxId);
    const root = yield* toolboxRoot(creds);
    const token = request.token ?? creds.token;
    // Only a sandbox access token may go in the URL.
    const sandboxToken = request.token !== undefined || creds.isSandboxToken === true;
    if (request.auth === "query" && !sandboxToken) {
      return yield* new InvalidInput({
        member: "auth",
        message:
          "attachPty auth `query` sends the token as ?daytona_token=, which is for sandbox access tokens only: pass `token`, provide withSandbox({ sandboxToken }) or withSandboxToken, or use auth `header`",
      });
    }
    const auth = request.auth ?? (sandboxToken ? "query" : "header");
    const params = new URLSearchParams(queryOf({ cursor: request.cursor }));
    if (auth === "query") params.set("daytona_token", Redacted.value(token));
    const query = params.toString();
    const what = `Daytona process ${request.id} attachment`;
    const socket = yield* openWebSocket(
      `${toWebSocketUrl(root)}/processes/${id}/attach${query === "" ? "" : `?${query}`}`,
      auth === "header" ? { headers: requestHeaders({ ...creds, token }) } : {},
    );
    // The reader dials, and waits for the socket to open.
    const reader = yield* Effect.mapError(socket.reader, (error) => socketFailure(error, what));
    const writer = yield* socket.writer;
    const output = Stream.callback<Uint8Array, ToolboxSocketError>((queue) =>
      Effect.gen(function* () {
        while (true) {
          const pulled = yield* Effect.result(reader.pull);
          if (pulled._tag === "Failure") {
            const code = closeCodeOf(pulled.failure);
            // The daemon closes an attach socket with an empty close frame
            // (RFC 6455 1005) or 1000 when the PTY process exits cleanly.
            return yield* code === 1000 || code === 1005
              ? Queue.end(queue)
              : Queue.fail(queue, socketFailure(pulled.failure, what));
          }
          yield* Queue.offerAll(queue, pulled.success.map(bytesOf));
        }
      }),
    );
    return {
      output,
      write: (data: string | Uint8Array) =>
        writer.write(bytesOf(data)).pipe(Effect.mapError((error) => socketFailure(error, what))),
      resize: (cols: number, rows: number) =>
        resizeProcess({ id: request.id, cols, rows, sandboxId: request.sandboxId }).pipe(
          Effect.asVoid,
          // An explicit attach token authorizes the resize too; otherwise the
          // layer's credentials resolve (and refresh) as for any call.
          request.token === undefined
            ? (effect) => effect
            : Effect.provideService(
                Credentials,
                Effect.succeed({ ...creds, token: request.token, isSandboxToken: true }),
              ),
          Effect.provideContext(services),
        ),
      close: writer
        .write(new Socket.CloseEvent(1000))
        .pipe(Effect.mapError((error) => socketFailure(error, what))),
    } satisfies PtyAttachment;
  });

// ---------------------------------------------------------------------------
// Bulk file transfer
// ---------------------------------------------------------------------------

/** One file to upload. */
export interface UploadFileEntry {
  /** Absolute destination path; parent directories are created. */
  readonly path: string;
  /** File contents; a string is sent as UTF-8. */
  readonly content: string | Uint8Array | Blob;
}

export interface UploadFilesRequest {
  readonly files: ReadonlyArray<UploadFileEntry>;
  /** Replace each destination atomically; a file whose replacement can't be atomic fails alone. */
  readonly atomic?: boolean;
  /** The sandbox this call acts on, in place of the credentials' sandbox. */
  readonly sandboxId?: string;
}

/** One file {@link uploadFiles} wrote (`UploadedFile`). */
export interface UploadedFile {
  /** Absolute destination path the API wrote. */
  readonly path: string;
  /** Number of bytes written. */
  readonly bytes: number;
}

/**
 * What {@link uploadFiles} did (`BulkUploadResponse`): the files written,
 * and a human-readable line per part that failed. Earlier uploads are not
 * rolled back.
 */
export interface BulkUploadResponse {
  readonly files: ReadonlyArray<UploadedFile>;
  readonly errors: ReadonlyArray<string>;
}

export const BulkUploadResponse: Schema.Codec<BulkUploadResponse> = /*@__PURE__*/ Schema.Struct({
  files: /*@__PURE__*/ Schema.Array(
    /*@__PURE__*/ Schema.Struct({ path: Schema.String, bytes: Schema.Number }),
  ),
  errors: /*@__PURE__*/ Schema.Array(Schema.String),
});

/** A file {@link downloadFiles} read. */
export interface DownloadedFile {
  readonly path: string;
  readonly data: Uint8Array;
}

/** A file {@link downloadFiles} could not read, with the daemon's error envelope. */
export interface DownloadFileError {
  readonly path: string;
  /** The envelope's message (the part's text when it is not an envelope). */
  readonly error: string;
  /** Daytona's error code, e.g. `FILE_NOT_FOUND`. */
  readonly code?: string;
}

export type DownloadFileResult = DownloadedFile | DownloadFileError;

export type BulkTransferError =
  | BulkTransferFailed
  | DaytonaParseError
  | ToolboxSetupError
  | InvalidInput
  | HttpClientError.HttpClientError;

/** The boundary Daytona's bulk download always uses. */
export const DAYTONA_FILE_BOUNDARY = "DAYTONA-FILE-BOUNDARY";

const bulkRequest = (
  path: string,
  query: Record<string, string | undefined>,
  body: HttpBody.HttpBody,
  sandboxId: string | undefined,
): Effect.Effect<
  HttpClientResponse.HttpClientResponse,
  BulkTransferFailed | ToolboxSetupError | InvalidInput | HttpClientError.HttpClientError,
  Credentials | HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const creds = yield* credentialsFor(sandboxId);
    const root = yield* toolboxRoot(creds);
    const client = yield* HttpClient.HttpClient;
    const response = yield* client.execute(
      HttpClientRequest.post(`${root}${path}`).pipe(
        HttpClientRequest.setUrlParams(queryOf(query)),
        HttpClientRequest.setHeaders(requestHeaders(creds)),
        HttpClientRequest.setBody(body),
      ),
    );
    if (!isOk(response.status)) {
      const failure = yield* failureOf(response);
      return yield* new BulkTransferFailed({
        status: failure.status,
        message: failure.message,
        ...(failure.code !== undefined ? { code: failure.code } : {}),
      });
    }
    return response;
  });

/**
 * Upload several files in one request (`POST /files/bulk-upload`), as
 * paired `files[i].path` and `files[i].file` parts. A file that fails is
 * reported in `errors` beside the files written; a refused request
 * (`INVALID_FILE_PATH`, `FILE_ACCESS_DENIED`) fails with
 * {@link BulkTransferFailed}.
 */
export const uploadFiles = (
  request: UploadFilesRequest,
): Effect.Effect<BulkUploadResponse, BulkTransferError, Credentials | HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const form = new FormData();
    request.files.forEach((file, i) => {
      form.append(`files[${i}].path`, file.path);
      const blob =
        file.content instanceof Blob
          ? file.content
          : new Blob([typeof file.content === "string" ? file.content : file.content.slice()]);
      form.append(`files[${i}].file`, blob, file.path);
    });
    const response = yield* bulkRequest(
      "/files/bulk-upload",
      { atomic: request.atomic === undefined ? undefined : String(request.atomic) },
      HttpBody.formData(form),
      request.sandboxId,
    );
    const body = yield* response.json;
    return yield* Schema.decodeUnknownEffect(BulkUploadResponse)(body).pipe(
      Effect.mapError((cause) => new DaytonaParseError({ body, cause })),
    );
  });

/** One part of a multipart body. */
export interface MultipartPart {
  /** The `Content-Disposition` `name`. */
  readonly name?: string;
  /** The `Content-Disposition` `filename` (`filename*` wins). */
  readonly filename?: string;
  /** The part's headers, lower-cased names. */
  readonly headers: Readonly<Record<string, string>>;
  readonly data: Uint8Array;
}

/** The `boundary` parameter of a `multipart/*` content type. */
export const extractBoundary = (contentType: string | undefined): string | undefined => {
  if (contentType === undefined || !/^\s*multipart\//i.test(contentType)) return undefined;
  const match = /;\s*boundary=(?:"([^"]+)"|([^\s;]+))/i.exec(contentType);
  return match?.[1] ?? match?.[2];
};

const indexOf = (haystack: Uint8Array, needle: Uint8Array, from: number): number => {
  outer: for (let i = from; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
};

const PERCENT_ENCODED = /^(?:[^%]|%[0-9A-Fa-f]{2})*$/;

const dispositionParam = (disposition: string, name: string): string | undefined => {
  // RFC 5987 `name*=utf-8''...` wins over the plain parameter.
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `name` is a parameter name this file writes out ("name", "filename"), never the provider's value
  const extended = new RegExp(`(?:^|;)\\s*${name}\\*=([^']*)'[^']*'([^;]+)`, "i").exec(disposition);
  const encoded = extended?.[2]?.trim();
  if (encoded !== undefined && PERCENT_ENCODED.test(encoded)) {
    const decoded = decodeUtf8Percent(encoded);
    if (decoded !== undefined) return decoded;
  }
  // A quoted value may hold `\"` and `\\` (RFC 9110 quoted-string).
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `name` is a parameter name this file writes out ("name", "filename"), never the provider's value
  const plain = new RegExp(
    `(?:^|;)\\s*${name}="((?:\\\\.|[^"\\\\])*)"|(?:^|;)\\s*${name}=([^;]+)`,
    "i",
  ).exec(disposition);
  if (!plain) return undefined;
  return plain[1] !== undefined ? plain[1].replace(/\\(.)/gs, "$1") : plain[2]?.trim();
};

/** Percent-decoded UTF-8, or `undefined` when the bytes are not UTF-8. */
const decodeUtf8Percent = (encoded: string): string | undefined => {
  const bytes: Array<number> = [];
  for (let i = 0; i < encoded.length; i++) {
    if (encoded[i] === "%") {
      bytes.push(Number.parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(...textEncoder.encode(encoded[i]!));
    }
  }
  // Invalid UTF-8 decodes to U+FFFD, which does not encode back to the same bytes.
  const decoded = new TextDecoder().decode(new Uint8Array(bytes));
  const roundTrip = textEncoder.encode(decoded);
  return roundTrip.length === bytes.length && roundTrip.every((byte, i) => byte === bytes[i])
    ? decoded
    : undefined;
};

const CR = 0x0d;
const LF = 0x0a;
const HEADERS_END = /*@__PURE__*/ new Uint8Array([CR, LF, CR, LF]);
const LF_HEADERS_END = /*@__PURE__*/ new Uint8Array([LF, LF]);
const isPadding = (byte: number | undefined) => byte === 0x20 || byte === 0x09;

/** Line-ending convention locked from the body's opening delimiter. */
type LineEnding = "crlf" | "lf";

/** One boundary delimiter line of a multipart body. */
interface Delimiter {
  /** Where the data before it ends: the line break that precedes the delimiter. */
  readonly dataEnd: number;
  /** Where what follows it starts: after its line end. */
  readonly end: number;
  /** `close` for `--boundary--`, which ends the body. */
  readonly kind: "part" | "close";
  /** The framing line ending observed on this delimiter. */
  readonly style: LineEnding | undefined;
}

/** The line end at `at` (`\r\n` or `\n`): its length, or 0. */
const lineEndAt = (body: Uint8Array, at: number, style?: LineEnding): number => {
  if (body[at] === CR && body[at + 1] === LF) return style === "lf" ? 0 : 2;
  if (body[at] === LF) return style === "crlf" ? 0 : 1;
  return 0;
};

/**
 * The next delimiter (RFC 2046 section 5.1.1) at or after `from`: `--boundary`
 * at the start of the body or after a line break matching `style`, then either
 * `--` (a close, which transport padding and a matching line end or the end of
 * the body may follow) or transport padding and a matching line end. Once the
 * opening delimiter locks `crlf`, bare LF lines inside file data cannot split
 * or close a part.
 */
const nextDelimiter = (
  body: Uint8Array,
  dash: Uint8Array,
  from: number,
  style?: LineEnding,
): Delimiter | undefined => {
  for (let i = indexOf(body, dash, from); i >= 0; i = indexOf(body, dash, i + 1)) {
    let requiredStyle = style;
    let dataEnd = 0;
    if (i > 0) {
      if (body[i - 1] !== LF) continue;
      const isCrlf = i >= 2 && body[i - 2] === CR;
      if (style === "crlf" && !isCrlf) continue;
      requiredStyle ??= isCrlf ? "crlf" : "lf";
      dataEnd = style === "lf" ? i - 1 : isCrlf ? i - 2 : i - 1;
    }
    let p = i + dash.length;
    if (body[p] === 0x2d && body[p + 1] === 0x2d) {
      p += 2;
      while (isPadding(body[p])) p++;
      const eol = lineEndAt(body, p, requiredStyle);
      if (eol > 0 || p === body.length) {
        return {
          dataEnd,
          end: p + eol,
          kind: "close",
          style: requiredStyle ?? (eol === 2 ? "crlf" : eol === 1 ? "lf" : undefined),
        };
      }
      continue;
    }
    while (isPadding(body[p])) p++;
    const eol = lineEndAt(body, p, requiredStyle);
    if (eol > 0) {
      return {
        dataEnd,
        end: p + eol,
        kind: "part",
        style: requiredStyle ?? (eol === 2 ? "crlf" : "lf"),
      };
    }
  }
  return undefined;
};

/** A part's headers and data: the headers end at the first blank line. */
const partOf = (content: Uint8Array): MultipartPart | undefined => {
  let headerEnd: number;
  let dataStart: number;
  const eol = lineEndAt(content, 0);
  if (eol > 0) {
    // A part with no headers starts with its blank line.
    headerEnd = 0;
    dataStart = eol;
  } else {
    const crlf = indexOf(content, HEADERS_END, 0);
    const lf = indexOf(content, LF_HEADERS_END, 0);
    if (crlf < 0 && lf < 0) return undefined;
    const useCrlf = crlf >= 0 && (lf < 0 || crlf <= lf);
    headerEnd = useCrlf ? crlf : lf;
    dataStart = headerEnd + (useCrlf ? HEADERS_END.length : LF_HEADERS_END.length);
  }
  const headers: Record<string, string> = {};
  for (const line of new TextDecoder().decode(content.subarray(0, headerEnd)).split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon > 0)
      headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
  }
  const disposition = headers["content-disposition"] ?? "";
  const name = dispositionParam(disposition, "name");
  const filename = dispositionParam(disposition, "filename");
  return {
    ...(name !== undefined ? { name } : {}),
    ...(filename !== undefined ? { filename } : {}),
    headers,
    data: content.slice(dataStart),
  };
};

/**
 * Split a multipart body into its parts. A part starts after a
 * `--boundary` delimiter line at the start of the body or of a line, and its
 * data ends at the line break before the next delimiter; `--boundary--`
 * closes the body. A `--boundary` followed by anything but transport padding
 * and a line end, or `--`, is data (RFC 2046). A body that ends without the
 * closing delimiter yields the parts before the cut
 * ({@link isMultipartComplete} tells).
 */
export const parseMultipart = (body: Uint8Array, boundary: string): Array<MultipartPart> => {
  const dash = textEncoder.encode(`--${boundary}`);
  const parts: Array<MultipartPart> = [];
  let delimiter = nextDelimiter(body, dash, 0);
  const style = delimiter?.style;
  while (delimiter !== undefined && delimiter.kind === "part") {
    const next = nextDelimiter(body, dash, delimiter.end, style);
    if (next === undefined) break;
    const part = partOf(body.subarray(delimiter.end, Math.max(delimiter.end, next.dataEnd)));
    if (part !== undefined) parts.push(part);
    delimiter = next;
  }
  return parts;
};

/** Whether a multipart body holds its closing `--boundary--` delimiter. */
export const isMultipartComplete = (body: Uint8Array, boundary: string): boolean => {
  const dash = textEncoder.encode(`--${boundary}`);
  let delimiter = nextDelimiter(body, dash, 0);
  const style = delimiter?.style;
  while (delimiter !== undefined) {
    if (delimiter.kind === "close") return true;
    delimiter = nextDelimiter(body, dash, delimiter.end, style);
  }
  return false;
};

const PartErrorEnvelope = /*@__PURE__*/ Schema.Struct({
  code: /*@__PURE__*/ Schema.optional(Schema.String),
  message: /*@__PURE__*/ Schema.optional(Schema.String),
  path: /*@__PURE__*/ Schema.optional(Schema.String),
});

/** A multipart part as a per-file result: an `error` part's envelope, or a file's bytes. */
const downloadResultOf = (part: MultipartPart): DownloadFileResult => {
  const path = part.filename ?? "";
  if (part.name !== "error") return { path, data: part.data };
  const text = new TextDecoder().decode(part.data);
  const envelope = Option.getOrUndefined(
    Schema.decodeUnknownOption(Schema.fromJsonString(PartErrorEnvelope))(text),
  );
  return {
    path: envelope?.path ?? path,
    error: envelope?.message ?? text,
    ...(envelope?.code !== undefined ? { code: envelope.code } : {}),
  };
};

/**
 * Download several files in one request (`POST /files/bulk-download`). The
 * answer holds a result per path, in the daemon's order: the file's bytes,
 * or the error that file met (`{ path, error, code }`), so one missing file
 * does not fail the others. A request the daemon refuses as a whole
 * (`INVALID_FILE_PATH`, `FILE_ACCESS_DENIED`), or a multipart body that ends
 * early, fails with {@link BulkTransferFailed}.
 */
export const downloadFiles = (request: {
  readonly paths: ReadonlyArray<string>;
  /** The sandbox this call acts on, in place of the credentials' sandbox. */
  readonly sandboxId?: string;
}): Effect.Effect<
  ReadonlyArray<DownloadFileResult>,
  BulkTransferError,
  Credentials | HttpClient.HttpClient
> =>
  Effect.gen(function* () {
    const response = yield* bulkRequest(
      "/files/bulk-download",
      {},
      HttpBody.jsonUnsafe({ paths: [...request.paths] }),
      request.sandboxId,
    );
    const contentType = response.headers["content-type"];
    const boundary =
      extractBoundary(contentType) ??
      (contentType === undefined || /^\s*multipart\//i.test(contentType)
        ? DAYTONA_FILE_BOUNDARY
        : undefined);
    if (boundary === undefined) {
      return yield* new BulkTransferFailed({
        status: response.status,
        message: `Expected a multipart answer, got ${contentType}`,
      });
    }
    const body = new Uint8Array(yield* response.arrayBuffer);
    if (!isMultipartComplete(body, boundary)) {
      return yield* new BulkTransferFailed({
        status: response.status,
        message: "The bulk download's multipart body ended before its closing boundary",
      });
    }
    return parseMultipart(body, boundary).map(downloadResultOf);
  });

// ---------------------------------------------------------------------------
// Sandbox access tokens
// ---------------------------------------------------------------------------

export interface SandboxTokenScope {
  /** The sandbox the toolbox services act on, and the token is minted for. */
  readonly sandboxId: string;
  /** The sandbox's toolbox URL (`toolbox_proxy_url`), in place of the credentials'. */
  readonly toolboxProxyUrl?: string;
  /** The operations the token grants (`toolbox`, `toolbox:exec`, ...); all the minter may grant when omitted. */
  readonly operations?: ReadonlyArray<string>;
  /** The private-preview ports the token may reach; all when omitted, none for `[]`. */
  readonly ports?: ReadonlyArray<number>;
  /** The token's lifetime in seconds; the deployment default (3600) when omitted. */
  readonly ttlSeconds?: number;
}

/** Mint again this long before the sandbox token expires. */
const SANDBOX_TOKEN_REFRESH_WINDOW_MS = 60_000;

/**
 * Time limit of one mint: the generated call retries a throttled or
 * unavailable answer, honouring `Retry-After` up to 60 s, so it can run past
 * the cache's default limit.
 */
const SANDBOX_TOKEN_MINT_TIMEOUT_MS = 150_000;

/**
 * The deployment has no sandbox access tokens: the minting route answered
 * 405 or 501. A misrouted request (`WorkloadPlaneElsewhere`,
 * `ManagementPlaneElsewhere`) is a failed mint, not a missing route.
 */
const NOT_SERVED: ReadonlySet<string> = /*@__PURE__*/ new Set([
  "MethodNotAllowed",
  "NotImplemented",
]);

const checkScopeLists = (scope: SandboxTokenScope): Effect.Effect<void, ConfigError> => {
  const invalid = (message: string) => Effect.fail(new ConfigError({ message }));
  if (
    scope.ttlSeconds !== undefined &&
    (!Number.isSafeInteger(scope.ttlSeconds) || scope.ttlSeconds <= 0)
  ) {
    return invalid(`Daytona ttlSeconds must be a positive integer, got ${scope.ttlSeconds}`);
  }
  if (scope.ports?.some((port) => !Number.isInteger(port) || port < 1 || port > 65535)) {
    return invalid(`Daytona sandbox token ports must be integers in 1..65535`);
  }
  if (scope.operations?.some((operation) => operation.trim() === "")) {
    return invalid(`Daytona sandbox token operations must not be empty`);
  }
  return Effect.void;
};

/** The minted token, or none when the deployment does not mint them. */
interface MintedToken {
  readonly token: Option.Option<Redacted.Redacted<string>>;
  readonly refreshAt: number;
}

/** Maximum distinct outer credential identities cached per `withSandboxToken` layer value. */
const SANDBOX_TOKEN_CACHE_CAP = 16;

/**
 * Scope the `Credentials` below it to one sandbox, as `withSandbox` does,
 * and send a sandbox access token minted for it
 * (`Sandboxes.mintSandboxAccessToken`) in place of the credentials' token.
 * The token is minted on first use with the outer credentials, reused until
 * 60 seconds before its `expires_at`, and concurrent calls on a cold or
 * stale token share one mint (core `refreshing`). A failed mint fails the
 * call with `TokenRequestFailed`. A deployment that does not mint sandbox
 * tokens (the route answers 405 or 501) keeps the outer token, as Daytona's
 * own SDKs do. The scope is checked when the layer is built.
 */
export const withSandboxToken = (
  scope: SandboxTokenScope,
): Layer.Layer<Credentials, ConfigError, Credentials | HttpClient.HttpClient> => {
  // Created once per layer value (rule 16) and keyed by outer `(apiBaseUrl, token)`,
  // so repeated `Effect.provide(layer)` calls with the same credentials share one
  // `refreshing` cache while distinct tenants/endpoints never share a token.
  const mint = Effect.gen(function* () {
    const result = yield* Effect.result(
      mintSandboxAccessToken({
        sandbox_id: scope.sandboxId,
        body: {
          ...(scope.operations !== undefined ? { operations: [...scope.operations] } : {}),
          ...(scope.ports !== undefined ? { ports: [...scope.ports] } : {}),
          ...(scope.ttlSeconds !== undefined ? { ttl_seconds: scope.ttlSeconds } : {}),
        },
      }),
    );
    if (result._tag === "Failure") {
      const error = result.failure;
      if (NOT_SERVED.has(error._tag)) {
        return {
          token: Option.none(),
          refreshAt: Number.POSITIVE_INFINITY,
        } satisfies MintedToken;
      }
      if (error._tag === "TokenRequestFailed") return yield* error;
      return yield* new TokenRequestFailed({
        message: `Daytona sandbox access token mint for ${scope.sandboxId} failed: ${error._tag}: ${error.message}`,
      });
    }
    const minted = result.success;
    const expiresAt = Date.parse(minted.expires_at);
    if (Number.isNaN(expiresAt)) {
      return yield* new TokenRequestFailed({
        message: `Daytona sandbox access token mint for ${scope.sandboxId} answered an invalid expires_at`,
      });
    }
    const now = Date.now();
    const token =
      typeof minted.access_token === "string"
        ? Redacted.make(minted.access_token)
        : minted.access_token;
    return {
      token: Option.some(token),
      // 60 s before expiry, but at least half the lifetime, so a short-lived
      // token is not minted on every call.
      refreshAt: Math.max(expiresAt - SANDBOX_TOKEN_REFRESH_WINDOW_MS, now + (expiresAt - now) / 2),
    } satisfies MintedToken;
  });

  const caches = new Map<
    string,
    Effect.Effect<MintedToken, TokenRequestFailed, Credentials | HttpClient.HttpClient>
  >();

  const cacheFor = (key: string) => {
    let entry = caches.get(key);
    if (entry === undefined) {
      if (caches.size >= SANDBOX_TOKEN_CACHE_CAP) {
        const oldest = caches.keys().next().value;
        if (oldest !== undefined) caches.delete(oldest);
      }
      entry = refreshing(mint, (value) => value.refreshAt, {
        timeoutMs: SANDBOX_TOKEN_MINT_TIMEOUT_MS,
        onTimeout: (timeoutMs) =>
          new TokenRequestFailed({
            message: `Daytona sandbox access token mint timed out after ${timeoutMs / 1000} s`,
          }),
      });
      caches.set(key, entry);
    }
    return entry;
  };

  // `Layer.fresh` prevents Effect from memoizing one build across distinct
  // tenant branches in a merged layer graph; sharing for the same outer
  // credentials happens through `caches` above.
  return Layer.fresh(
    Layer.effect(
      Credentials,
      Effect.gen(function* () {
        yield* checkScopeLists(scope);
        const checked = yield* checkSandboxScope({
          sandboxId: scope.sandboxId,
          ...(scope.toolboxProxyUrl !== undefined
            ? { toolboxProxyUrl: scope.toolboxProxyUrl }
            : {}),
        } satisfies SandboxScope);
        // The mint goes through the outer credentials, not the scoped ones.
        const outer = yield* Effect.context<Credentials | HttpClient.HttpClient>();
        const resolveOuter = Effect.provideContext(resolveCredentials, outer);
        return Effect.gen(function* () {
          const config = yield* resolveOuter;
          // A call to another sandbox goes through the outer credentials, unminted.
          if (yield* callTargetsOther(checked.sandboxId)) return config;
          const key = `${config.apiBaseUrl}\0${Redacted.value(config.token)}`;
          // Pin the mint to the exact credentials snapshot that produced `key`,
          // so rotating outer credentials cannot store a token under the wrong key.
          const minted = yield* cacheFor(key).pipe(
            Effect.provideService(Credentials, Effect.succeed(config)),
            Effect.provideContext(outer),
          );
          const scoped = applySandboxScope(config, checked);
          // A minted token is a sandbox access token; without one the outer token's kind stays.
          return Option.isSome(minted.token)
            ? ({ ...scoped, token: minted.token.value, isSandboxToken: true } as Checked<Config>)
            : scoped;
        }) satisfies Effect.Effect<Checked<Config>, TokenRequestFailed>;
      }),
    ),
  );
};
