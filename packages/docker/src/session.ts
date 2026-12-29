/**
 * A live Docker Engine exec or container attachment. One Layer owns the
 * upgraded HTTP connection; ordinary operations use the session it provides.
 */

import * as API from "@distilled.cloud/core/api";
import { ConfigError } from "@distilled.cloud/core/config";
import { DEFAULT_MAX_MESSAGE_BYTES } from "@distilled.cloud/core/max-message-bytes";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import { loadModule, SdkError } from "@distilled.cloud/core/sdk-error";
import { execute, withoutCredentials } from "@distilled.cloud/core/send";
import * as Arr from "effect/Array";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Url from "effect/http/Url";
import * as Layer from "effect/Layer";
import * as Num from "effect/Number";
import * as Option from "effect/Option";
import * as Pull from "effect/Pull";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Semaphore from "effect/Semaphore";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as Str from "effect/String";
import * as Retry from "./retry.ts";
import type {
  AttachContainerRequest,
  ExecInspectRequest,
  ExecStartRequest,
} from "./services/docker.ts";

/** Bytes from the Engine, with the stdcopy channel or raw TTY output. */
export interface Output {
  readonly channel: "stdin" | "stdout" | "stderr" | "tty";
  readonly bytes: Uint8Array;
}

export class SessionError extends Data.TaggedError("DockerSessionError")<{
  readonly reason:
    | "InvalidUpgrade"
    | "UnexpectedStatus"
    | "InvalidHeader"
    | "FrameTooLarge"
    | "TruncatedFrame"
    | "DaemonError"
    | "OutputAlreadyRead"
    | "StdinClosed"
    | "Running"
    | "InvalidInspection";
  readonly status?: number;
}> {}

export class Session
  extends /*@__PURE__*/ Context.Service<
    Session,
    {
      readonly output: Stream.Stream<Output, SessionError | Socket.SocketError>;
      readonly write: (
        data: string | Uint8Array,
      ) => Effect.Effect<void, SessionError | Socket.SocketError>;
      readonly closeStdin: Effect.Effect<void>;
    }
  >()("DockerSession") {}

// The encoder does not distinguish pre-send failures in its declared error
// channel. Preserve known tags and never put unknown material in an error.
const encodeRequest = <I, O, E, R>(operation: API.OperationMethod<I, O, E, R>, input: I) =>
  API.encodeRequest(operation, input).pipe(
    Effect.mapError((error) => {
      if (error instanceof InvalidInput || error instanceof ConfigError) return error;
      if (HttpClientError.isHttpClientError(error)) return withoutCredentials(error);
      return new SdkError({ message: "Could not encode Docker session request" });
    }),
  );

const openUpgrade = <I, O, E, R>(operation: API.OperationMethod<I, O, E, R>, input: I) =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const scope = yield* Effect.scope;
    const scoped = HttpClient.transformResponse(HttpClient.withScope(client), (response) =>
      Effect.provideService(response, Scope.Scope, scope),
    );
    const request = HttpClientRequest.upgrade(yield* encodeRequest(operation, input), "tcp");
    const url = Url.fromString(request.url);
    if (
      Result.isFailure(url) ||
      (url.success.protocol !== "http:" && url.success.protocol !== "https:") ||
      url.success.username ||
      url.success.password
    ) {
      return yield* new SdkError({ message: "Invalid Docker session endpoint" });
    }
    // The only caller-configured header on these generated requests is the
    // bearer token. Refuse invalid HTTP field bytes before native I/O.
    if (/[^\t\x20-\x7e\x80-\xff]/.test(request.headers.authorization ?? "")) {
      return yield* withoutCredentials(
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.EncodeError({
            request,
            description: "Invalid Docker authorization header",
          }),
        }),
      );
    }
    // Only these generated requests are used here. The caller supplies the
    // native client and it must not independently follow redirects or retry.
    // Keep opt-in tracing but always redact the credential headers.
    const init = Option.getOrElse(
      yield* Effect.serviceOption(FetchHttpClient.RequestInit),
      () => ({}),
    );
    const response = yield* execute(scoped, request).pipe(
      Effect.updateService(Headers.CurrentRedactedNames, (names) => [
        ...names,
        "authorization",
        "proxy-authorization",
        "cookie",
        "set-cookie",
        "x-registry-auth",
        "x-registry-config",
      ]),
      Effect.provideService(FetchHttpClient.RequestInit, {
        ...init,
        headers: undefined,
        redirect: "manual",
      }),
    );
    if (response.status !== 101) {
      return yield* new SessionError({ reason: "UnexpectedStatus", status: response.status });
    }
    const token = (value: string) => Str.toLowerCase(Str.trim(value));
    if (
      !Arr.some(
        Str.split(response.headers.connection ?? "", ","),
        (value) => token(value) === "upgrade",
      ) ||
      token(response.headers.upgrade ?? "") !== "tcp"
    ) {
      return yield* new SessionError({ reason: "InvalidUpgrade", status: response.status });
    }
    return yield* response.upgrade.pipe(Effect.mapError(withoutCredentials));
  });

const stdcopyChannels = ["stdin", "stdout", "stderr"] as const;

// Read one stdcopy record per pull. Retain at most the current upstream
// batch, eight header bytes and a single capped payload; do not collect
// complete frames while the downstream reader is stopped.
const demultiplex = <E, R>(source: Stream.Stream<Uint8Array, E, R>) =>
  Stream.transformPull(source, (pull) =>
    Effect.sync(() => {
      const header = new Uint8Array(8);
      let headerOffset = 0;
      let payload: Uint8Array | undefined;
      let payloadOffset = 0;
      let type = 0;
      let chunks: ReadonlyArray<Uint8Array> = Arr.empty();
      let chunkIndex = 0;
      let chunkOffset = 0;
      const nextChunks = pull.pipe(
        Pull.catchDone((): Effect.Effect<never, SessionError | Cause.Done> =>
          headerOffset !== 0 || payload !== undefined
            ? Effect.fail(new SessionError({ reason: "TruncatedFrame" }))
            : Cause.done(),
        ),
      );
      return Effect.gen(function* () {
        while (true) {
          if (payload !== undefined && payloadOffset === payload.length) {
            const bytes = payload;
            payload = undefined;
            payloadOffset = 0;
            const channel = stdcopyChannels[type];
            // The header already permits only 0–3; type 3 is a daemon error.
            if (channel === undefined) return yield* new SessionError({ reason: "DaemonError" });
            return Arr.of<Output>({ channel, bytes });
          }
          if (chunkIndex >= chunks.length) {
            chunks = yield* nextChunks;
            chunkIndex = 0;
            chunkOffset = 0;
          }
          const chunk = chunks[chunkIndex]!;
          if (chunkOffset >= chunk.length) {
            chunkIndex++;
            chunkOffset = 0;
            continue;
          }
          if (payload === undefined) {
            const count = Num.min(header.length - headerOffset, chunk.length - chunkOffset);
            header.set(chunk.subarray(chunkOffset, chunkOffset + count), headerOffset);
            headerOffset += count;
            chunkOffset += count;
            if (headerOffset !== header.length) continue;
            type = header[0]!;
            if (type > 3 || header[1] !== 0 || header[2] !== 0 || header[3] !== 0) {
              return yield* new SessionError({ reason: "InvalidHeader" });
            }
            const size = new DataView(header.buffer).getUint32(4, false);
            if (size > DEFAULT_MAX_MESSAGE_BYTES) {
              return yield* new SessionError({ reason: "FrameTooLarge" });
            }
            payload = new Uint8Array(size);
            headerOffset = 0;
          } else {
            const count = Num.min(payload.length - payloadOffset, chunk.length - chunkOffset);
            payload.set(chunk.subarray(chunkOffset, chunkOffset + count), payloadOffset);
            payloadOffset += count;
            chunkOffset += count;
          }
        }
      });
    }),
  );

const connect = <I, O, E, R>(operation: API.OperationMethod<I, O, E, R>, input: I, tty: boolean) =>
  Effect.gen(function* () {
    const connectionScope = yield* Scope.fork(yield* Effect.scope);
    return yield* Effect.gen(function* () {
      const socket = yield* openUpgrade(operation, input);
      // Acquire the reader even if the program writes before reading. The
      // native writer relies on the reader having initialized the connection.
      const pull = yield* Socket.readerBytes(socket);
      const writerScope = yield* Scope.fork(connectionScope);
      const writer = yield* Scope.provide(socket.writer, writerScope);
      const writes = yield* Semaphore.make(1);
      let stdinClosed = false;
      let reading = false;
      const bytes = Stream.fromPull(Effect.succeed(pull)).pipe(
        Stream.catchCause((cause) => {
          const reason = cause.reasons[0];
          return cause.reasons.length === 1 &&
            reason !== undefined &&
            Cause.isFailReason(reason) &&
            reason.error.reason._tag === "SocketCloseError" &&
            reason.error.reason.code === 1000
            ? Stream.empty
            : Stream.failCause(cause);
        }),
      );
      const output = tty
        ? Stream.map(bytes, (bytes): Output => ({ channel: "tty", bytes }))
        : demultiplex(bytes);
      return Session.of({
        output: Stream.suspend(() => {
          if (reading) return Stream.fail(new SessionError({ reason: "OutputAlreadyRead" }));
          reading = true;
          return output;
        }),
        write: (data) =>
          writes.withPermit(
            Effect.suspend((): Effect.Effect<void, SessionError | Socket.SocketError> =>
              stdinClosed
                ? Effect.fail(new SessionError({ reason: "StdinClosed" }))
                : writer.write(data),
            ),
          ),
        closeStdin: writes.withPermit(
          Effect.suspend(() => {
            if (stdinClosed) return Effect.void;
            stdinClosed = true;
            return Scope.close(writerScope, Exit.void);
          }),
        ),
      });
    }).pipe(
      Effect.provideService(Scope.Scope, connectionScope),
      Effect.onExit((exit) =>
        Exit.isFailure(exit) ? Scope.close(connectionScope, exit) : Effect.void,
      ),
    );
  });

/** Start an existing exec ID with Detach=false. Tty must match its creation. */
export const exec = (input: Omit<ExecStartRequest, "Detach">) =>
  Layer.effect(
    Session,
    Effect.gen(function* () {
      const { execStart } = yield* loadModule(() => import("./services/docker.ts"));
      return yield* connect(execStart, { ...input, Detach: false }, input.Tty === true);
    }),
  );

/** Open a live attachment; tty must match the container's TTY setting. */
export const attach = ({
  tty,
  ...input
}: Omit<AttachContainerRequest, "stream"> & { readonly tty: boolean }) =>
  Layer.effect(
    Session,
    Effect.gen(function* () {
      const { attachContainer } = yield* loadModule(() => import("./services/docker.ts"));
      return yield* connect(attachContainer, { ...input, stream: true }, tty);
    }),
  );

/** Consume output once. EOF is not evidence of an exec's exit status. */
export const output = () => Stream.unwrap(Session.use((session) => Effect.succeed(session.output)));

/** Write stdin bytes, or a UTF-8 string. */
export const write = (input: { readonly data: string | Uint8Array }) =>
  Session.use((session) => session.write(input.data));

/** Half-close stdin without closing the read side. */
export const closeStdin = () => Session.use((session) => session.closeStdin);

/** Read the exit code of an exact, confirmed stopped exec. Caller owns polling and deadlines. */
export const inspectExit = (input: ExecInspectRequest) =>
  Effect.gen(function* () {
    const { execInspect } = yield* loadModule(() => import("./services/docker.ts"));
    const report = yield* execInspect(input).pipe(Retry.none);
    const state = yield* Schema.decodeUnknownEffect(
      Schema.Struct({
        ID: Schema.String,
        Running: Schema.Boolean,
        ExitCode: Schema.optional(Schema.Number),
      }),
    )(report).pipe(Effect.mapError(() => new SessionError({ reason: "InvalidInspection" })));
    if (state.ID !== input.id) {
      return yield* new SessionError({ reason: "InvalidInspection" });
    }
    if (state.Running) return yield* new SessionError({ reason: "Running" });
    return yield* Schema.decodeUnknownEffect(Schema.Natural)(state.ExitCode).pipe(
      Effect.mapError(() => new SessionError({ reason: "InvalidInspection" })),
    );
  });
