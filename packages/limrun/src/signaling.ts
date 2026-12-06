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
 */
import * as CoreSchema from "@distilled.cloud/core/schema-lite-typed";
import * as Deferred from "effect/Deferred";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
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

const Envelope = Schema.Struct({
  type: Schema.String,
  id: Schema.optional(Schema.String),
  error: Schema.optional(Schema.NullOr(Schema.String)),
  message: Schema.optional(Schema.String),
});

const Empty = Schema.Struct({});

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

/** An app archive: a download URL, or an asset the instance's role may read. */
export type AppSource =
  | { readonly url: Redacted.Redacted<string> | string }
  | { readonly assetName: string };

/** A signaling session with one instance. It closes with the scope it was opened in. */
export interface Signaling {
  /**
   * Sends `{ type, id, ...params }` and decodes the reply with `result`.
   * Waits `timeout`, 30 seconds unless given.
   */
  readonly request: <A, I>(
    type: string,
    params: Readonly<Record<string, unknown>>,
    result: Schema.Codec<A, I>,
    options?: { readonly timeout?: Duration.Input },
  ) => Effect.Effect<A, SignalingError>;
  /** Sends an application-level keepAlive; the instance does not answer it. */
  readonly keepAlive: Effect.Effect<void, GuestSocketError>;
  /** Turns on the guest's SSH server for one OpenSSH public key line; password logins stay off. */
  readonly enableSsh: (publicKey: string) => Effect.Effect<SshAccess, SignalingError>;
  readonly screenshot: Effect.Effect<Screenshot, SignalingError>;
  readonly tap: (
    point: Point,
    options?: { readonly button?: "left" | "right" },
  ) => Effect.Effect<void, SignalingError>;
  /** Types text with key presses on the US layout. */
  readonly typeText: (text: string) => Effect.Effect<void, SignalingError>;
  /** Presses one key (`enter`, `tab`, `escape`, `up`, `f5`, `a`, ...) while holding the modifiers. */
  readonly pressKey: (
    key: string,
    modifiers?: ReadonlyArray<Modifier>,
  ) => Effect.Effect<void, SignalingError>;
  /** Scrolls by `dy` (positive is down) and `dx` (positive is right) pixels, over `at` or the pointer. */
  readonly scroll: (options: {
    readonly dx?: number;
    readonly dy?: number;
    readonly at?: Point;
  }) => Effect.Effect<void, SignalingError>;
  /** Presses at `from`, moves to `to` over `durationMs`, and releases. */
  readonly drag: (
    from: Point,
    to: Point,
    options?: { readonly durationMs?: number },
  ) => Effect.Effect<void, SignalingError>;
  /** The apps the guest user can open; running apps carry their pid. */
  readonly listApps: Effect.Effect<ReadonlyArray<InstalledApp>, SignalingError>;
  /** Launches an app by bundle ID, name or path and brings it to the front. */
  readonly launchApp: (
    app: string,
    options?: {
      readonly mode?: LaunchMode;
      readonly arguments?: ReadonlyArray<string>;
      readonly env?: Readonly<Record<string, string | Redacted.Redacted<string>>>;
    },
  ) => Effect.Effect<LaunchedApp, SignalingError>;
  /** Installs a Mac app into `~/Applications` from a tar.gz or zip of one `.app` bundle. */
  readonly installApp: (
    source: AppSource,
    options?: {
      readonly md5?: string;
      readonly launchMode?: LaunchMode;
      readonly timeout?: Duration.Input;
    },
  ) => Effect.Effect<InstalledAppResult, SignalingError>;
  /** Stops every process of an app; succeeds when it does not run. */
  readonly terminateApp: (bundleId: string) => Effect.Effect<void, SignalingError>;
  /** The last `lines` lines of an app's log. */
  readonly appLogTail: (bundleId: string, lines: number) => Effect.Effect<string, SignalingError>;
  /** Starts recording the screen; returns the recording's ID. */
  readonly startRecording: (options?: {
    readonly recordingId?: string;
    readonly quality?: number;
    readonly audio?: boolean;
    readonly persist?: Persist;
  }) => Effect.Effect<string, SignalingError>;
  /**
   * Stops a recording, the latest when `recordingId` is omitted, and returns
   * its ID. The MP4 is then at `{apiUrl}/files?name=recording_<id>.mp4`.
   */
  readonly stopRecording: (options?: {
    readonly recordingId?: string;
    /** An HTTPS presigned PUT URL the instance uploads the MP4 to before answering. */
    readonly presignedUrl?: Redacted.Redacted<string>;
  }) => Effect.Effect<string, SignalingError>;
  /** Starts recording the guest's speaker into a WAV file; returns the recording's ID. */
  readonly startSpeakerRecording: (options?: {
    readonly recordingId?: string;
  }) => Effect.Effect<string, SignalingError>;
  /**
   * Stops a speaker recording, the latest when `recordingId` is omitted, and
   * returns its ID. The WAV is then at `{apiUrl}/files?name=speaker_<id>.wav`.
   */
  readonly stopSpeakerRecording: (recordingId?: string) => Effect.Effect<string, SignalingError>;
  /** Starts capturing an app's logs; one capture runs at a time. */
  readonly startAppLogCapture: (options: {
    readonly bundleId: string;
    readonly persist?: Persist;
  }) => Effect.Effect<string | undefined, SignalingError>;
  readonly stopAppLogCapture: Effect.Effect<void, SignalingError>;
  /** Starts capturing clicks, scrolls and keys sent to the screen. */
  readonly startEventCapture: (options?: {
    readonly persist?: Persist;
  }) => Effect.Effect<string | undefined, SignalingError>;
  readonly stopEventCapture: Effect.Effect<void, SignalingError>;
  /** Starts saving the running apps' performance samples; the capture always persists. */
  readonly startPerformanceCapture: (options?: {
    readonly ttlSeconds?: number;
  }) => Effect.Effect<void, SignalingError>;
  readonly stopPerformanceCapture: Effect.Effect<void, SignalingError>;
}

const CAPTURE_STOP_TIMEOUT = "5 minutes";
const RECORDING_STOP_TIMEOUT = "3 minutes";
const LAUNCH_APP_TIMEOUT = "90 seconds";
const INSTALL_APP_TIMEOUT = "10 minutes";

const reveal = (value: string | Redacted.Redacted<string>) =>
  Redacted.isRedacted(value) ? Redacted.value(value) : value;

const persistFields = (persist: Persist | undefined) =>
  persist === undefined || persist === false
    ? {}
    : persist === true
      ? { persist: true }
      : {
          persist: true,
          ...(persist.ttlSeconds === undefined ? {} : { ttlSeconds: persist.ttlSeconds }),
        };

const decodeText = new TextDecoder();

type Reply = Deferred.Deferred<
  unknown,
  SignalingRequestFailed | GuestSocketError | LimrunParseError
>;

/**
 * Opens a signaling session with the instance on the fiber's
 * `InstanceConnection`, in the ambient scope. Needs a
 * `Socket.WebSocketConstructor` (`Socket.layerWebSocketConstructorGlobal`
 * on any runtime with a global `WebSocket`).
 */
export const openSignaling = (): Effect.Effect<
  Signaling,
  GuestSocketOpenError,
  Scope.Scope | GuestSocketContext
> =>
  Effect.gen(function* () {
    const socket = yield* openGuestSocket("/signaling");
    const pending = new Map<string, { readonly type: string; readonly reply: Reply }>();
    let closedWith: GuestSocketError | undefined;
    let refusal: string | undefined;
    let nextId = 1;
    const sessionId = yield* Effect.sync(() => `distilled-${crypto.randomUUID()}`);

    const dispatch = (frame: Uint8Array | string) =>
      Effect.gen(function* () {
        const text = typeof frame === "string" ? frame : decodeText.decode(frame);
        const json = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown))(
          text,
        ).pipe(Effect.mapError((cause) => new LimrunParseError({ body: text, cause })));
        const envelope = yield* Schema.decodeUnknownEffect(Envelope)(json).pipe(
          Effect.mapError((cause) => new LimrunParseError({ body: json, cause })),
        );
        const waiting = envelope.id === undefined ? undefined : pending.get(envelope.id);
        if (waiting === undefined || envelope.id === undefined) {
          if (envelope.type === "error" && envelope.message !== undefined)
            refusal = envelope.message;
          return;
        }
        pending.delete(envelope.id);
        if (envelope.error) {
          yield* Deferred.fail(
            waiting.reply,
            new SignalingRequestFailed({ type: waiting.type, message: envelope.error }),
          );
        } else {
          yield* Deferred.succeed(waiting.reply, json);
        }
      });

    yield* Effect.gen(function* () {
      while (true) {
        const frames = yield* socket.pull;
        for (const frame of frames) {
          yield* dispatch(frame).pipe(
            Effect.catchTag("LimrunParseError", (error) =>
              Effect.forEach([...pending.values()], ({ reply }) => Deferred.fail(reply, error)),
            ),
          );
        }
      }
    }).pipe(
      Effect.catch((error) =>
        Effect.gen(function* () {
          closedWith =
            refusal === undefined
              ? error
              : new GuestSocketError({
                  path: error.path,
                  closeCode: error.closeCode,
                  message: `the instance closed the signaling session: ${refusal}`,
                });
          const waiting = [...pending.values()];
          pending.clear();
          for (const { reply } of waiting) yield* Deferred.fail(reply, closedWith);
        }),
      ),
      Effect.forkScoped,
    );

    const request = <A, I>(
      type: string,
      params: Readonly<Record<string, unknown>>,
      result: Schema.Codec<A, I>,
      options?: { readonly timeout?: Duration.Input },
    ): Effect.Effect<A, SignalingError> =>
      Effect.gen(function* () {
        if (closedWith !== undefined) return yield* Effect.fail(closedWith);
        const id = `distilled-${nextId++}`;
        const reply: Reply = yield* Deferred.make<
          unknown,
          SignalingRequestFailed | GuestSocketError | LimrunParseError
        >();
        pending.set(id, { type, reply });
        // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `params` holds the caller's strings, numbers and booleans, by the types of this connection's methods (a bundle id, launch arguments, recording options): they always serialize
        yield* socket.write(JSON.stringify({ ...params, type, id }));
        const json = yield* Deferred.await(reply).pipe(
          Effect.timeoutOrElse({
            duration: options?.timeout ?? "30 seconds",
            orElse: () =>
              Effect.fail(
                new SignalingTimeout({
                  type,
                  message: `the instance did not answer ${type} in time`,
                }),
              ),
          }),
          Effect.ensuring(Effect.sync(() => pending.delete(id))),
        );
        return yield* Schema.decodeUnknownEffect(result)(json).pipe(
          Effect.mapError((cause) => new LimrunParseError({ body: json, cause })),
        );
      });

    const command = (
      type: string,
      params: Readonly<Record<string, unknown>> = {},
      timeout?: Duration.Input,
    ) => Effect.asVoid(request(type, params, Empty, { timeout }));

    const stoppedRecording = (
      type: string,
      params: Readonly<Record<string, unknown>>,
      requested: string | undefined,
      timeout: Duration.Input | undefined,
    ): Effect.Effect<string, SignalingError> =>
      Effect.flatMap(request(type, params, StoppedRecordingResult, { timeout }), (result) => {
        const stopped = result.recordingId || requested;
        return stopped === undefined
          ? Effect.fail(
              new LimrunParseError({
                body: result,
                cause: `${type} did not name the recording it stopped`,
              }),
            )
          : Effect.succeed(stopped);
      });

    return {
      request,
      // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `sessionId` is the text this function made above (`distilled-<uuid>`)
      keepAlive: socket.write(JSON.stringify({ type: "keepAlive", sessionId })),
      enableSsh: (publicKey) => request("enableSsh", { publicKey }, SshAccess),
      screenshot: Effect.map(request("screenshot", {}, ScreenshotResult), (shot) => ({
        jpeg: shot.base64,
        width: shot.width,
        height: shot.height,
      })),
      tap: (point, options) =>
        command("tap", {
          x: point.x,
          y: point.y,
          ...(options?.button && { button: options.button }),
        }),
      typeText: (text) => command("typeText", { text }),
      pressKey: (key, modifiers) =>
        command("pressKey", { key, ...(modifiers?.length && { modifiers }) }),
      scroll: ({ dx, dy, at }) =>
        command("scroll", { dx: dx ?? 0, dy: dy ?? 0, ...(at && { coordinate: [at.x, at.y] }) }),
      drag: (from, to, options) =>
        command("drag", {
          fromX: from.x,
          fromY: from.y,
          toX: to.x,
          toY: to.y,
          ...(options?.durationMs !== undefined && { durationMs: options.durationMs }),
        }),
      listApps: Effect.map(request("listApps", {}, ListAppsResult), (result) => result.apps),
      launchApp: (app, options) =>
        request(
          "launchApp",
          {
            bundleId: app,
            ...(options?.mode !== undefined && { mode: options.mode }),
            ...(options?.arguments !== undefined && { args: options.arguments }),
            ...(options?.env !== undefined && {
              env: Object.fromEntries(
                Object.entries(options.env).map(([name, value]) => [name, reveal(value)]),
              ),
            }),
          },
          LaunchedApp,
          { timeout: LAUNCH_APP_TIMEOUT },
        ),
      installApp: (source, options) =>
        request(
          "appInstallation",
          {
            ...("url" in source ? { url: reveal(source.url) } : { assetName: source.assetName }),
            ...(options?.md5 !== undefined && { md5: options.md5 }),
            ...(options?.launchMode !== undefined && { launchMode: options.launchMode }),
          },
          InstalledAppResult,
          { timeout: options?.timeout ?? INSTALL_APP_TIMEOUT },
        ),
      terminateApp: (bundleId) => command("terminateApp", { bundleId }),
      appLogTail: (bundleId, lines) =>
        Effect.map(
          request("appLogTail", { bundleId, lines }, LogsResult),
          (result) => result.logs ?? "",
        ),
      startRecording: (options) =>
        Effect.map(
          request(
            "startVideoRecordingSession",
            {
              ...(options?.recordingId !== undefined && { recordingId: options.recordingId }),
              ...(options?.quality !== undefined && { quality: options.quality }),
              ...(options?.audio !== undefined && { audio: options.audio }),
              ...persistFields(options?.persist),
            },
            RecordingIdResult,
          ),
          (result) => result.recordingId,
        ),
      stopRecording: (options) =>
        stoppedRecording(
          "stopVideoRecordingSession",
          {
            ...(options?.recordingId !== undefined && { recordingId: options.recordingId }),
            ...(options?.presignedUrl !== undefined && {
              upload: { presignedUrl: Redacted.value(options.presignedUrl) },
            }),
          },
          options?.recordingId,
          RECORDING_STOP_TIMEOUT,
        ),
      startSpeakerRecording: (options) =>
        Effect.map(
          request(
            "startSpeakerRecording",
            options?.recordingId === undefined ? {} : { recordingId: options.recordingId },
            RecordingIdResult,
          ),
          (result) => result.recordingId,
        ),
      stopSpeakerRecording: (recordingId) =>
        stoppedRecording(
          "stopSpeakerRecording",
          recordingId === undefined ? {} : { recordingId },
          recordingId,
          undefined,
        ),
      startAppLogCapture: ({ bundleId, persist }) =>
        Effect.map(
          request("startAppLogCapture", { bundleId, ...persistFields(persist) }, CaptureIdResult),
          (result) => result.captureId,
        ),
      stopAppLogCapture: command("stopAppLogCapture", {}, CAPTURE_STOP_TIMEOUT),
      startEventCapture: (options) =>
        Effect.map(
          request("startEventCapture", persistFields(options?.persist), CaptureIdResult),
          (result) => result.captureId,
        ),
      stopEventCapture: command("stopEventCapture", {}, CAPTURE_STOP_TIMEOUT),
      startPerformanceCapture: (options) =>
        command(
          "startPerformanceCapture",
          options?.ttlSeconds === undefined ? {} : { ttlSeconds: options.ttlSeconds },
        ),
      stopPerformanceCapture: command("stopPerformanceCapture", {}, CAPTURE_STOP_TIMEOUT),
    } satisfies Signaling;
  });
