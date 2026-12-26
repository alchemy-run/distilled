/**
 * Requests to a macOS instance's agent over its signaling WebSocket --
 * hand-written.
 *
 * `{apiUrl}/signaling` (also served at `status.endpointWebSocketUrl`) takes
 * JSON text frames `{ type, id, ...params }` and answers each with
 * `{ type: "<type>Result", id, error?, ...result }`, matched by `id`. A reply
 * that carries `error` is a refusal. The instance ignores a `type` it does not
 * know, and may send `{ type: "error", message }` before closing a session it
 * refuses. `keepAlive` messages get no reply. The message set mirrors
 * `MacosClient` in Limrun's TypeScript SDK.
 *
 * {@link connect} is the session, as a layer; every other function is an
 * operation on the session provided to it.
 *
 * @example
 * ```ts
 * import * as Signaling from "@distilled.cloud/limrun/Signaling";
 *
 * const program = Effect.gen(function* () {
 *   const app = yield* Signaling.launchApp({ app: "com.apple.Safari" });
 *   yield* Signaling.typeText({ text: "limrun.com" });
 *   return app.pid;
 * }).pipe(Effect.provide(Signaling.connect()));
 * ```
 */

import * as Duplex from "@distilled.cloud/core/duplex";
import * as CoreSchema from "@distilled.cloud/core/schema-lite-typed";
import * as Context from "effect/Context";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Rpc from "effect/rpc/Rpc";
import * as RpcGroup from "effect/rpc/RpcGroup";
import * as Schema from "effect/Schema";
import { LimrunParseError } from "./errors.ts";
import {
  GuestSocketError,
  openGuestSocket,
  type GuestSocketContext,
  type GuestSocketOpenError,
} from "./guest-socket.ts";

/** The instance answered a request with an error. */
export class SignalingRequestFailed
  extends /*@__PURE__*/ CoreSchema.TaggedError<SignalingRequestFailed>()("SignalingRequestFailed", {
    message: CoreSchema.String,
    type: CoreSchema.String,
  }) {}

/** The instance did not answer a request in time. */
export class SignalingTimeout
  extends /*@__PURE__*/ CoreSchema.TaggedError<SignalingTimeout>()("SignalingTimeout", {
    message: CoreSchema.String,
    type: CoreSchema.String,
  }) {}

/** Why a signaling request failed. */
export type SignalingError =
  | SignalingRequestFailed
  | SignalingTimeout
  | GuestSocketError
  | LimrunParseError;

export const SshAccess = Schema.Struct({
  /** The guest account the key logs in as. */
  user: Schema.String,
  /** The guest port sshd listens on; reach it with a port forward. */
  port: Schema.Number,
});
export type SshAccess = typeof SshAccess.Type;

const ScreenshotResult = Schema.Struct({
  base64: Schema.Uint8ArrayFromBase64,
  width: Schema.Number,
  height: Schema.Number,
});

/** A JPEG of the screen. Its pixels are the coordinates the input requests take. */
export interface Screenshot {
  readonly jpeg: Uint8Array;
  readonly width: number;
  readonly height: number;
}

export const InstalledApp = Schema.Struct({
  bundleId: Schema.String,
  name: Schema.String,
  /** `system` for an app macOS ships, `user` for one installed in the guest. */
  installType: Schema.String,
  /** Present while the app runs. */
  pid: Schema.optional(Schema.Number),
  /** The app icon, a base64-encoded 64px PNG. */
  icon: Schema.optional(Schema.String),
  /** When a user app arrived, in epoch milliseconds. */
  installedAt: Schema.optional(Schema.Number),
});
export type InstalledApp = typeof InstalledApp.Type;

const ListAppsResult = Schema.Struct({
  apps: Schema.fromJsonString(Schema.Array(InstalledApp)),
});

export const LaunchedApp = Schema.Struct({
  bundleId: Schema.String,
  pid: Schema.Number,
  /** False when the app already ran and was brought to the front. */
  launched: Schema.Boolean,
});
export type LaunchedApp = typeof LaunchedApp.Type;

export const InstalledAppResult = Schema.Struct({
  bundleId: Schema.String,
  url: Schema.optional(Schema.String),
  assetName: Schema.optional(Schema.String),
});
export type InstalledAppResult = typeof InstalledAppResult.Type;

const LogsResult = Schema.Struct({ logs: Schema.optional(Schema.String) });
const RecordingIdResult = Schema.Struct({ recordingId: Schema.String });
const StoppedRecordingResult = Schema.Struct({ recordingId: Schema.optional(Schema.String) });
const CaptureIdResult = Schema.Struct({ captureId: Schema.optional(Schema.String) });

/** A point on the screen, in pixels of a screenshot, from the top-left corner. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Modifier = "shift" | "control" | "option" | "command";

/** What a launch does to an app that already runs. */
export type LaunchMode = "ForegroundIfRunning" | "RelaunchIfRunning";

/**
 * Whether a capture is uploaded to Limrun's bucket once it stops: `true`
 * keeps it for the server default (72h), `{ ttlSeconds }` for that long.
 */
export type Persist = boolean | { readonly ttlSeconds?: number };

/**
 * An app archive: a download URL (a presigned one, such as an asset's
 * `signedDownloadUrl`, carries its credential, so it is `Redacted`), or an
 * asset the instance's role may read.
 */
export type AppSource =
  | { readonly url: Redacted.Redacted<string> }
  | { readonly assetName: string };

//#region Messages

const PersistFields = {
  persist: Schema.optional(Schema.Boolean),
  ttlSeconds: Schema.optional(Schema.Number),
};

/** A request, refused with the text of the reply's `error`. */
const ask = <
  const Tag extends string,
  Payload extends Schema.Struct.Fields,
  Success extends Schema.Top = Schema.Void,
>(
  type: Tag,
  payload: Payload,
  success?: Success,
) => Rpc.make(type, { payload, success: success as Success, error: Schema.String });

/** The tag of a request whose `type` the caller names ({@link request}). */
const ANY_TYPE = "*";

const requests = /*@__PURE__*/ RpcGroup.make(
  ask(
    ANY_TYPE,
    { type: Schema.String, params: Schema.Record(Schema.String, Schema.Unknown) },
    Schema.Unknown,
  ),
  ask("enableSsh", { publicKey: Schema.String }, SshAccess),
  ask("screenshot", {}, ScreenshotResult),
  ask("tap", {
    x: Schema.Number,
    y: Schema.Number,
    button: Schema.optional(Schema.Literals(["left", "right"])),
  }),
  ask("typeText", { text: Schema.String }),
  ask("pressKey", {
    key: Schema.String,
    modifiers: Schema.optional(Schema.Array(Schema.String)),
  }),
  ask("scroll", {
    dx: Schema.Number,
    dy: Schema.Number,
    coordinate: Schema.optional(Schema.Tuple([Schema.Number, Schema.Number])),
  }),
  ask("drag", {
    fromX: Schema.Number,
    fromY: Schema.Number,
    toX: Schema.Number,
    toY: Schema.Number,
    durationMs: Schema.optional(Schema.Number),
  }),
  ask("listApps", {}, ListAppsResult),
  ask(
    "launchApp",
    {
      bundleId: Schema.String,
      mode: Schema.optional(Schema.String),
      args: Schema.optional(Schema.Array(Schema.String)),
      env: Schema.optional(Schema.Record(Schema.String, Schema.String)),
    },
    LaunchedApp,
  ),
  ask(
    "appInstallation",
    {
      url: Schema.optional(Schema.String),
      assetName: Schema.optional(Schema.String),
      md5: Schema.optional(Schema.String),
      launchMode: Schema.optional(Schema.String),
    },
    InstalledAppResult,
  ),
  ask("terminateApp", { bundleId: Schema.String }),
  ask("appLogTail", { bundleId: Schema.String, lines: Schema.Number }, LogsResult),
  ask(
    "startVideoRecordingSession",
    {
      recordingId: Schema.optional(Schema.String),
      quality: Schema.optional(Schema.Number),
      audio: Schema.optional(Schema.Boolean),
      ...PersistFields,
    },
    RecordingIdResult,
  ),
  ask(
    "stopVideoRecordingSession",
    {
      recordingId: Schema.optional(Schema.String),
      upload: Schema.optional(Schema.Struct({ presignedUrl: Schema.String })),
    },
    StoppedRecordingResult,
  ),
  ask("startSpeakerRecording", { recordingId: Schema.optional(Schema.String) }, RecordingIdResult),
  ask(
    "stopSpeakerRecording",
    { recordingId: Schema.optional(Schema.String) },
    StoppedRecordingResult,
  ),
  ask("startAppLogCapture", { bundleId: Schema.String, ...PersistFields }, CaptureIdResult),
  ask("stopAppLogCapture", {}),
  ask("startEventCapture", PersistFields, CaptureIdResult),
  ask("stopEventCapture", {}),
  ask("startPerformanceCapture", { ttlSeconds: Schema.optional(Schema.Number) }),
  ask("stopPerformanceCapture", {}),
);

const notifications = /*@__PURE__*/ RpcGroup.make(
  Rpc.make("keepAlive", { payload: { sessionId: Schema.String } }),
);

type Requests = RpcGroup.Rpcs<typeof requests>;

const Envelope = Schema.Struct({
  type: Schema.String,
  id: Schema.optional(Schema.String),
  error: Schema.optional(Schema.NullOr(Schema.String)),
  message: Schema.optional(Schema.String),
});

const decodeEnvelope = /*@__PURE__*/ Schema.decodeUnknownEffect(Envelope);
const decodeText = /*@__PURE__*/ new TextDecoder();

type Incoming = Duplex.IncomingMessage<GuestSocketError | LimrunParseError>;

/** `onRefusal` hears why the instance is about to close the session. */
const wire = (
  onRefusal: (message: string) => void,
): Duplex.Wire<GuestSocketError | LimrunParseError> => ({
  encode: (message) => {
    if (message._tag === "Answer") {
      return Effect.fail(
        new LimrunParseError({ body: message, cause: "the instance asks for nothing" }),
      );
    }
    const payload = message.payload as Readonly<Record<string, unknown>>;
    const named =
      message.method === ANY_TYPE
        ? { ...(payload.params as Readonly<Record<string, unknown>>), type: payload.type }
        : { ...payload, type: message.method };
    const body = message._tag === "Request" ? { ...named, id: message.id } : named;
    return Effect.try({
      try: () => JSON.stringify(body),
      catch: (cause) => new LimrunParseError({ body: message.method, cause }),
    });
  },
  decode: (frame) => {
    const text = typeof frame === "string" ? frame : decodeText.decode(frame);
    return Effect.try({
      try: () => JSON.parse(text) as unknown,
      catch: (cause) => new LimrunParseError({ body: text, cause }),
    }).pipe(
      Effect.flatMap((json) =>
        decodeEnvelope(json).pipe(
          Effect.mapError((cause) => new LimrunParseError({ body: json, cause })),
          Effect.map((envelope): ReadonlyArray<Incoming> => {
            if (envelope.id === undefined) {
              if (envelope.type === "error" && envelope.message !== undefined) {
                onRefusal(envelope.message);
              }
              return [];
            }
            return [
              {
                _tag: "Reply",
                id: envelope.id,
                reply: envelope.error
                  ? { _tag: "Failure", error: envelope.error }
                  : { _tag: "Success", value: json },
              },
            ];
          }),
        ),
      ),
      Effect.catch((error) =>
        Effect.succeed<ReadonlyArray<Incoming>>([{ _tag: "Unreadable", error }]),
      ),
    );
  },
});

//#endregion

//#region Session

/** A signaling session with one instance; {@link connect} opens it. */
export class SignalingSession
  extends /*@__PURE__*/ Context.Service<
    SignalingSession,
    Duplex.Connection<
      Requests,
      RpcGroup.Rpcs<typeof notifications>,
      never,
      GuestSocketError | LimrunParseError
    > & { readonly sessionId: string }
  >()("LimrunSignalingSession") {}

/**
 * A signaling session with the instance on the fiber's `InstanceConnection`.
 * It opens when the layer is built and closes with the layer's scope. Needs a
 * `Socket.WebSocketConstructor` (`Socket.layerWebSocketConstructorGlobal`
 * on any runtime with a global `WebSocket`).
 */
export const connect = (): Layer.Layer<
  SignalingSession,
  GuestSocketOpenError,
  GuestSocketContext
> =>
  Layer.effect(
    SignalingSession,
    Effect.gen(function* () {
      const socket = yield* openGuestSocket("/signaling");
      let refusal: string | undefined;
      const closed = (message: string, closeCode?: number) =>
        new GuestSocketError({ path: socket.path, message, closeCode });
      const connection = yield* Duplex.open({
        protocol: { requests, notifications },
        wire: wire((message) => {
          refusal = message;
        }),
        transport: {
          pull: Effect.mapError(socket.pull, (error) =>
            refusal === undefined
              ? error
              : closed(`the instance closed the signaling session: ${refusal}`, error.closeCode),
          ),
          write: socket.write,
        },
        requestId: (n) => `distilled-${n}`,
        onInvalid: ({ body, cause }) => new LimrunParseError({ body, cause }),
        onClosed: () => closed("the signaling session is closed"),
        onOverflow: () => closed("the signaling session fell behind"),
      });
      const sessionId = yield* Effect.sync(() => `distilled-${crypto.randomUUID()}`);
      return { ...connection, sessionId };
    }),
  );

const CAPTURE_STOP_TIMEOUT = "5 minutes";
const RECORDING_STOP_TIMEOUT = "3 minutes";
const LAUNCH_APP_TIMEOUT = "90 seconds";
const INSTALL_APP_TIMEOUT = "10 minutes";

const call = <const Tag extends Requests["_tag"]>(
  tag: Tag,
  payload: Rpc.Payload<Rpc.ExtractTag<Requests, Tag>>,
  options: { readonly type?: string; readonly timeout?: Duration.Input } = {},
): Effect.Effect<Rpc.Success<Rpc.ExtractTag<Requests, Tag>>, SignalingError, SignalingSession> => {
  const type = options.type ?? tag;
  return SignalingSession.use((session) => session.request(tag, payload)).pipe(
    Effect.mapError((error) =>
      typeof error === "string"
        ? new SignalingRequestFailed({ type, message: error })
        : (error as GuestSocketError | LimrunParseError),
    ),
    Effect.timeoutOrElse({
      duration: options.timeout ?? "30 seconds",
      orElse: () =>
        Effect.fail(
          new SignalingTimeout({ type, message: `the instance did not answer ${type} in time` }),
        ),
    }),
  );
};

//#endregion

//#region Operations

/**
 * Sends `{ type, id, ...params }` and decodes the reply with `result`, for a
 * request this module has no operation for. Waits `timeout`, 30 seconds unless
 * given.
 */
export const request = <A, I>(input: {
  readonly type: string;
  readonly params?: Readonly<Record<string, unknown>>;
  readonly result: Schema.Codec<A, I>;
  readonly timeout?: Duration.Input;
}): Effect.Effect<A, SignalingError, SignalingSession> =>
  call(
    ANY_TYPE,
    { type: input.type, params: input.params ?? {} },
    { type: input.type, timeout: input.timeout },
  ).pipe(
    Effect.flatMap((body) =>
      Schema.decodeUnknownEffect(input.result)(body).pipe(
        Effect.mapError((cause) => new LimrunParseError({ body, cause })),
      ),
    ),
  );

/** Sends an application-level keepAlive; the instance does not answer it. */
export const keepAlive = (): Effect.Effect<
  void,
  GuestSocketError | LimrunParseError,
  SignalingSession
> =>
  SignalingSession.use((session) => session.notify("keepAlive", { sessionId: session.sessionId }));

/** Turns on the guest's SSH server for one OpenSSH public key line; password logins stay off. */
export const enableSsh = (input: {
  readonly publicKey: string;
}): Effect.Effect<SshAccess, SignalingError, SignalingSession> => call("enableSsh", input);

export const screenshot = (): Effect.Effect<Screenshot, SignalingError, SignalingSession> =>
  Effect.map(call("screenshot", {}), (shot) => ({
    jpeg: shot.base64,
    width: shot.width,
    height: shot.height,
  }));

export const tap = (
  input: Point & { readonly button?: "left" | "right" },
): Effect.Effect<void, SignalingError, SignalingSession> => call("tap", input);

/** Types text with key presses on the US layout. */
export const typeText = (input: {
  readonly text: string;
}): Effect.Effect<void, SignalingError, SignalingSession> => call("typeText", input);

/** Presses one key (`enter`, `tab`, `escape`, `up`, `f5`, `a`, ...) while holding the modifiers. */
export const pressKey = (input: {
  readonly key: string;
  readonly modifiers?: ReadonlyArray<Modifier>;
}): Effect.Effect<void, SignalingError, SignalingSession> =>
  call("pressKey", {
    key: input.key,
    modifiers: input.modifiers?.length ? input.modifiers : undefined,
  });

/** Scrolls by `dy` (positive is down) and `dx` (positive is right) pixels, over `at` or the pointer. */
export const scroll = (input: {
  readonly dx?: number;
  readonly dy?: number;
  readonly at?: Point;
}): Effect.Effect<void, SignalingError, SignalingSession> =>
  call("scroll", {
    dx: input.dx ?? 0,
    dy: input.dy ?? 0,
    coordinate: input.at && [input.at.x, input.at.y],
  });

/** Presses at `from`, moves to `to` over `durationMs`, and releases. */
export const drag = (input: {
  readonly from: Point;
  readonly to: Point;
  readonly durationMs?: number;
}): Effect.Effect<void, SignalingError, SignalingSession> =>
  call("drag", {
    fromX: input.from.x,
    fromY: input.from.y,
    toX: input.to.x,
    toY: input.to.y,
    durationMs: input.durationMs,
  });

/** The apps the guest user can open; running apps carry their pid. */
export const listApps = (): Effect.Effect<
  ReadonlyArray<InstalledApp>,
  SignalingError,
  SignalingSession
> => Effect.map(call("listApps", {}), (result) => result.apps);

/** Launches an app and brings it to the front. */
export const launchApp = (input: {
  /** A bundle ID, name or path. */
  readonly app: string;
  readonly mode?: LaunchMode;
  readonly arguments?: ReadonlyArray<string>;
  readonly env?: Readonly<Record<string, string>>;
}): Effect.Effect<LaunchedApp, SignalingError, SignalingSession> =>
  call(
    "launchApp",
    { bundleId: input.app, mode: input.mode, args: input.arguments, env: input.env },
    { timeout: LAUNCH_APP_TIMEOUT },
  );

/** Installs a Mac app into `~/Applications` from a tar.gz or zip of one `.app` bundle. */
export const installApp = (input: {
  readonly source: AppSource;
  readonly md5?: string;
  readonly launchMode?: LaunchMode;
  /** @default "10 minutes" */
  readonly timeout?: Duration.Input;
}): Effect.Effect<InstalledAppResult, SignalingError, SignalingSession> =>
  call(
    "appInstallation",
    {
      ...("url" in input.source
        ? { url: Redacted.value(input.source.url) }
        : { assetName: input.source.assetName }),
      md5: input.md5,
      launchMode: input.launchMode,
    },
    { timeout: input.timeout ?? INSTALL_APP_TIMEOUT },
  );

/** Stops every process of an app; succeeds when it does not run. */
export const terminateApp = (input: {
  readonly bundleId: string;
}): Effect.Effect<void, SignalingError, SignalingSession> => call("terminateApp", input);

/** The last `lines` lines of an app's log. */
export const appLogTail = (input: {
  readonly bundleId: string;
  readonly lines: number;
}): Effect.Effect<string, SignalingError, SignalingSession> =>
  Effect.map(call("appLogTail", input), (result) => result.logs ?? "");

const persistFields = (persist: Persist | undefined) =>
  persist === undefined || persist === false
    ? {}
    : persist === true
      ? { persist: true }
      : { persist: true, ttlSeconds: persist.ttlSeconds };

/** Starts recording the screen; returns the recording's ID. */
export const startRecording = (
  input: {
    readonly recordingId?: string;
    readonly quality?: number;
    readonly audio?: boolean;
    readonly persist?: Persist;
  } = {},
): Effect.Effect<string, SignalingError, SignalingSession> =>
  Effect.map(
    call("startVideoRecordingSession", {
      recordingId: input.recordingId,
      quality: input.quality,
      audio: input.audio,
      ...persistFields(input.persist),
    }),
    (result) => result.recordingId,
  );

const stoppedRecording =
  (type: string, requested: string | undefined) =>
  (result: typeof StoppedRecordingResult.Type): Effect.Effect<string, LimrunParseError> => {
    const stopped = result.recordingId || requested;
    return stopped === undefined
      ? Effect.fail(
          new LimrunParseError({
            body: result,
            cause: `${type} did not name the recording it stopped`,
          }),
        )
      : Effect.succeed(stopped);
  };

/**
 * Stops a recording, the latest when `recordingId` is omitted, and returns
 * its ID. The MP4 is then at `{apiUrl}/files?name=recording_<id>.mp4`.
 */
export const stopRecording = (
  input: {
    readonly recordingId?: string;
    /** An HTTPS presigned PUT URL the instance uploads the MP4 to before answering. */
    readonly presignedUrl?: Redacted.Redacted<string>;
  } = {},
): Effect.Effect<string, SignalingError, SignalingSession> =>
  call(
    "stopVideoRecordingSession",
    {
      recordingId: input.recordingId,
      upload: input.presignedUrl && { presignedUrl: Redacted.value(input.presignedUrl) },
    },
    { timeout: RECORDING_STOP_TIMEOUT },
  ).pipe(Effect.flatMap(stoppedRecording("stopVideoRecordingSession", input.recordingId)));

/** Starts recording the guest's speaker into a WAV file; returns the recording's ID. */
export const startSpeakerRecording = (
  input: { readonly recordingId?: string } = {},
): Effect.Effect<string, SignalingError, SignalingSession> =>
  Effect.map(call("startSpeakerRecording", input), (result) => result.recordingId);

/**
 * Stops a speaker recording, the latest when `recordingId` is omitted, and
 * returns its ID. The WAV is then at `{apiUrl}/files?name=speaker_<id>.wav`.
 */
export const stopSpeakerRecording = (
  input: { readonly recordingId?: string } = {},
): Effect.Effect<string, SignalingError, SignalingSession> =>
  call("stopSpeakerRecording", input).pipe(
    Effect.flatMap(stoppedRecording("stopSpeakerRecording", input.recordingId)),
  );

/** Starts capturing an app's logs; one capture runs at a time. */
export const startAppLogCapture = (input: {
  readonly bundleId: string;
  readonly persist?: Persist;
}): Effect.Effect<string | undefined, SignalingError, SignalingSession> =>
  Effect.map(
    call("startAppLogCapture", { bundleId: input.bundleId, ...persistFields(input.persist) }),
    (result) => result.captureId,
  );

export const stopAppLogCapture = (): Effect.Effect<void, SignalingError, SignalingSession> =>
  call("stopAppLogCapture", {}, { timeout: CAPTURE_STOP_TIMEOUT });

/** Starts capturing clicks, scrolls and keys sent to the screen. */
export const startEventCapture = (
  input: { readonly persist?: Persist } = {},
): Effect.Effect<string | undefined, SignalingError, SignalingSession> =>
  Effect.map(call("startEventCapture", persistFields(input.persist)), (result) => result.captureId);

export const stopEventCapture = (): Effect.Effect<void, SignalingError, SignalingSession> =>
  call("stopEventCapture", {}, { timeout: CAPTURE_STOP_TIMEOUT });

/** Starts saving the running apps' performance samples; the capture always persists. */
export const startPerformanceCapture = (
  input: { readonly ttlSeconds?: number } = {},
): Effect.Effect<void, SignalingError, SignalingSession> => call("startPerformanceCapture", input);

export const stopPerformanceCapture = (): Effect.Effect<void, SignalingError, SignalingSession> =>
  call("stopPerformanceCapture", {}, { timeout: CAPTURE_STOP_TIMEOUT });

//#endregion
