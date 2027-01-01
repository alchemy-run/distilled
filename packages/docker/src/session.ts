/**
 * A live process in a container -- hand-written.
 *
 * {@link exec} and {@link attach} open the connection, as layers;
 * {@link output}, {@link write} and {@link closeStdin} are operations on it.
 * The HTTP client must support upgrades, like the Node one; `fetch` does not.
 * The exit code is `ExitCode` of `Docker.execInspect`, once the output ends.
 *
 * @example
 * ```ts
 * import * as Session from "@distilled.cloud/docker/Session";
 *
 * const program = Effect.gen(function* () {
 *   yield* Session.write({ data: "hello\n" });
 *   yield* Session.closeStdin();
 *   yield* Session.output().pipe(Stream.runForEach((o) => Console.log(o.stream, o.data)));
 * }).pipe(Effect.provide(Session.exec({ id: execId })));
 * ```
 */

import * as API from "@distilled.cloud/core/api";
import type { DecodeArgs } from "@distilled.cloud/core/protocol";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { withoutCredentials } from "@distilled.cloud/core/send";
import * as Arr from "effect/Array";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import * as Pull from "effect/Pull";
import * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import { type DockerOpContext, DockerProtocol } from "./protocol.ts";
import {
  attachContainer,
  type AttachContainerRequest,
  execStart,
  type ExecStartRequest,
} from "./services/docker.ts";

/** Output as it arrives. A TTY has one stream, `stdout`. */
export interface Output {
  readonly stream: "stdout" | "stderr";
  readonly data: Uint8Array;
}

/** Docker did not hand over the connection, or broke off its output. */
export class SessionError
  extends /*@__PURE__*/ Schema.TaggedError<SessionError>()("DockerSessionError", {
    message: Schema.String,
  }) {}

/** An open connection to a process; {@link exec} or {@link attach} opens it. */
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

type Read<A, E> = Pull.Pull<Arr.NonEmptyReadonlyArray<A>, E>;

/** Each frame is `[stream, 0, 0, 0, 4-byte BE size][payload]`. Stream 3 is an error of the daemon. */
const demultiplex = <E>(read: Read<Uint8Array, E>): Read<Output, E | SessionError> => {
  const header = new DataView(new ArrayBuffer(8));
  let filled = 0;
  let left = 0;
  let message = "";
  let failed = false;
  const decoder = new TextDecoder();
  const split = (chunk: Uint8Array) => {
    const out: Output[] = [];
    for (let at = 0; !failed && at < chunk.length;) {
      if (left === 0) {
        header.setUint8(filled++, chunk[at++]!);
        if (filled === 8) {
          [filled, left] = [0, header.getUint32(4)];
          failed = header.getUint8(0) === 3 && left === 0;
        }
        continue;
      }
      const data = chunk.subarray(at, at + left);
      at += data.length;
      left -= data.length;
      if (header.getUint8(0) === 3) {
        message += decoder.decode(data, { stream: true });
        failed = left === 0;
        continue;
      }
      out.push({ stream: header.getUint8(0) === 2 ? "stderr" : "stdout", data });
    }
    return out;
  };
  const next: Read<Output, E | SessionError> = Effect.suspend(() =>
    failed
      ? Effect.fail(new SessionError({ message }))
      : Effect.flatMap(read, (chunks) => {
          const out = chunks.flatMap(split);
          return Arr.isArrayNonEmpty(out) ? Effect.succeed(out) : next;
        }),
  );
  return Pull.catchDone(next, (): Effect.Effect<never, SessionError | Cause.Done> =>
    filled + left === 0
      ? Cause.done()
      : Effect.fail(new SessionError({ message: "The output ended inside a frame" })),
  );
};

const open = <I, O, E>(operation: API.OperationMethod<I, O, E, DockerOpContext>, input: I) =>
  Effect.gen(function* () {
    const client = HttpClient.withScope(yield* HttpClient.HttpClient);
    const request = yield* API.encodeRequest(operation, input) as Effect.Effect<
      HttpClientRequest.HttpClientRequest,
      E,
      DockerOpContext
    >;
    const response = yield* client.execute(HttpClientRequest.upgrade(request, "tcp"));
    if (response.status >= 400) {
      yield* DockerProtocol.decode({
        response,
        outputAst: operation.output.ast,
        errors: (operation as unknown as Pick<DecodeArgs, "errors">).errors,
        config: operation,
      }) as Effect.Effect<never, E>;
    }
    if (response.status !== 101) {
      return yield* new SessionError({ message: `Docker answered ${response.status}, not 101` });
    }
    const socket = yield* response.upgrade;
    const pull = yield* Socket.readerBytes(socket);
    const stdin = yield* Scope.fork(yield* Effect.scope);
    const writer = yield* Scope.provide(socket.writer, stdin);
    const read = Effect.catchIf(
      pull,
      ({ reason }) => reason._tag === "SocketCloseError" && reason.code === 1000,
      () => Cause.done(),
    );
    let closed = false;
    const multiplexed = response.headers["content-type"]?.includes("multiplexed-stream");
    return Session.of({
      output: multiplexed
        ? Stream.fromPull(Effect.succeed(demultiplex(read)))
        : Stream.map(Stream.fromPull(Effect.succeed(read)), (data) => ({ stream: "stdout", data })),
      write: (data) =>
        Effect.suspend((): Effect.Effect<void, SessionError | Socket.SocketError> =>
          closed
            ? Effect.fail(new SessionError({ message: "stdin is closed" }))
            : writer.write(data),
        ),
      closeStdin: Effect.suspend(() => {
        closed = true;
        return Scope.close(stdin, Exit.void);
      }),
    });
  }).pipe(
    Effect.mapError((error) =>
      HttpClientError.isHttpClientError(error) ? withoutCredentials(error) : error,
    ),
  );

/** Start an exec made with `Docker.execContainer`. */
export const exec = (input: Omit<ExecStartRequest, "Detach">) =>
  Layer.effect(Session, open(execStart, { ...input, Detach: false }));

/** Connect to a container's main process. */
export const attach = (input: Omit<AttachContainerRequest, "stream">) =>
  Layer.effect(Session, open(attachContainer, { ...input, stream: true }));

/** Output until the process ends. Consume once. */
export const output = () => Stream.unwrap(Session.useSync((session) => session.output));

/** Write to stdin. Strings are UTF-8 encoded. */
export const write = (input: { readonly data: string | Uint8Array }) =>
  Session.use((session) => session.write(input.data));

/** Close stdin; the output goes on. */
export const closeStdin = () => Session.use((session) => session.closeStdin);
