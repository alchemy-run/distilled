/**
 * A connection an HTTP request opens with `Connection: Upgrade`, and that
 * carries plain bytes both ways from then on. An SDK gets one from a patch:
 * the generator turns an operation marked `com.distilled.duplex#upgrade` into
 * a layer ({@link connect}), and {@link output}, {@link write} and
 * {@link closeStdin} into operations on it. For messages, see `./duplex.ts`.
 *
 * It needs an `HttpClient` that can upgrade, like the Node one; `fetch` can't.
 */

import * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import type * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Layer from "effect/Layer";
import type * as Pull from "effect/Pull";
import * as Scope from "effect/Scope";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as API from "./api.ts";
import * as Schema from "./schema-lite-typed.ts";
import { execute, withoutCredentials } from "./send.ts";

/** The server did not hand over the connection, or broke off what it sent. */
export class UpgradeError
  extends /*@__PURE__*/ Schema.TaggedError<UpgradeError>()("UpgradeError", {
    message: Schema.String,
  }) {}

/** Why an open connection fails. */
export type ConnectionError = UpgradeError | Socket.SocketError;

/** The next items of a connection, until it ends. */
export type Read<A, E = ConnectionError> = Pull.Pull<readonly [A, ...A[]], E>;

/** Turns the bytes the server sends into its items. `headers` are those of the `101`. */
export type Framing<A> = (read: Read<Uint8Array>, headers: Headers.Headers) => Read<A>;

export interface Connection<A> {
  readonly output: Stream.Stream<A, ConnectionError>;
  readonly write: (data: string | Uint8Array) => Effect.Effect<void, ConnectionError>;
  readonly closeStdin: Effect.Effect<void>;
}

/** The layer that sends `operation` and keeps the connection it opens. */
export const connect =
  <Id, A, I, O, E, R, Fixed extends Partial<NoInfer<I>>>(
    service: Context.Key<Id, Connection<A>>,
    operation: API.OperationMethod<I, O, E, R>,
    options: {
      /** What the `Upgrade` header asks for. */
      readonly protocol: string;
      /** Members every connection sends. */
      readonly input: Fixed;
      readonly framing: Framing<A>;
    },
  ) =>
  (
    input: Omit<I, keyof Fixed>,
  ): Layer.Layer<
    Id,
    E | ConnectionError | HttpClientError.HttpClientError,
    R | HttpClient.HttpClient
  > =>
    Layer.effect(
      service,
      Effect.gen(function* () {
        const scope = yield* Effect.scope;
        const client = HttpClient.transformResponse(
          HttpClient.withScope(yield* HttpClient.HttpClient),
          Effect.provideService(Scope.Scope, scope),
        );
        const request = yield* API.encodeRequest(operation, {
          ...input,
          ...options.input,
        } as unknown as I) as Effect.Effect<HttpClientRequest.HttpClientRequest, E, R>;
        const response = yield* execute(
          client,
          HttpClientRequest.upgrade(request, options.protocol),
        );
        if (response.status >= 400) yield* API.decodeResponse(operation, response);
        if (response.status !== 101) {
          return yield* new UpgradeError({
            message: `the server answered ${response.status}, not 101`,
          });
        }
        const socket = yield* Effect.mapError(response.upgrade, (error) =>
          withoutCredentials(error),
        );
        const pull = yield* Socket.readerBytes(socket);
        const stdin = yield* Scope.fork(scope);
        const writer = yield* Scope.provide(socket.writer, stdin);
        const read = Effect.catchIf(
          pull,
          ({ reason }) => reason._tag === "SocketCloseError" && reason.code === 1000,
          () => Cause.done(),
        );
        let closed = false;
        return {
          output: Stream.fromPull(Effect.succeed(options.framing(read, response.headers))),
          write: (data) =>
            Effect.suspend((): Effect.Effect<void, ConnectionError> =>
              closed
                ? Effect.fail(new UpgradeError({ message: "stdin is closed" }))
                : writer.write(data),
            ),
          closeStdin: Effect.suspend(() => {
            closed = true;
            return Scope.close(stdin, Exit.void);
          }),
        } satisfies Connection<A>;
      }),
    );

/** What the server sends, until it ends the connection. Consume once. */
export const output =
  <Id, A>(service: Context.Key<Id, Connection<A>>) =>
  (): Stream.Stream<A, ConnectionError, Id> =>
    Stream.unwrap(Effect.map(Effect.service(service), (connection) => connection.output));

/** Strings are UTF-8 encoded. */
export const write =
  <Id, A>(service: Context.Key<Id, Connection<A>>) =>
  (input: { readonly data: string | Uint8Array }): Effect.Effect<void, ConnectionError, Id> =>
    Effect.flatMap(Effect.service(service), (connection) => connection.write(input.data));

/** Ends our side; the server may go on. */
export const closeStdin =
  <Id, A>(service: Context.Key<Id, Connection<A>>) =>
  (): Effect.Effect<void, never, Id> =>
    Effect.flatMap(Effect.service(service), (connection) => connection.closeStdin);
