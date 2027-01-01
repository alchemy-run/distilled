/**
 * A gRPC method whose request is a stream, as a two-way connection (see
 * `./duplex.ts`). One connection is one call. Its messages are operations a
 * generated module describes:
 *
 *   `write`   sends one message
 *   `output`  the server's messages, for a method that streams its response
 *   `end`     ends our side; the server may go on
 *   `finish`  ends our side and waits for the one response, for a method
 *             that has one
 *
 * The connection ends when the server sends its status; a status other than
 * OK fails the operations with the SDK's typed error. Closing the
 * connection's scope before that cancels the call.
 */

import * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as HttpClientError from "effect/http/HttpClientError";
import * as Queue from "effect/Queue";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as Duplex from "./duplex.ts";
import { decodeMessageOrThrow, encodeMessageOrThrow, frame } from "./protobuf.ts";
import type { GrpcProtocol, GrpcProtocolError } from "./protocol-grpc.ts";
import { InvalidInput } from "./protocol-http.ts";
import type { DeclaredErrorClass } from "./protocol.ts";
import * as S from "./schema-lite.ts";
import { Http } from "./trait.ts";

/** The wire names the generator gives the messages (`packages/dev/src/codegen/proto.ts`). */
const WRITE = "write";
const OUTPUT = "output";

/** Messages waiting for the HTTP/2 stream to take them. */
const SEND_BUFFER = 16;

/** Ends our side. A message is always bytes, so text can't be one. */
const END: string = "end";

export interface OpenOptions<E, R> {
  readonly protocol: GrpcProtocol<E, R>;
  /** The method's path, `/<package>.<Service>/<Method>`. */
  readonly method: string;
  /** The service's error classes, which a status other than OK may become. */
  readonly serviceErrors?: ReadonlyArray<new (props: any) => unknown>;
  /** The `EVENTS` of the generated module, for a method that streams its response. */
  readonly events?: ReadonlyArray<Duplex.Event>;
  /** The failure for a message that does not match its schema. */
  readonly parseError: (info: { readonly body: unknown; readonly cause: unknown }) => E;
}

/** Opens the call in the ambient scope. It does not wait for the server to answer. */
export const open = <E, R>(
  options: OpenOptions<E | GrpcProtocolError, R>,
): Effect.Effect<
  Duplex.Connection<E | GrpcProtocolError>,
  E | GrpcProtocolError,
  Scope.Scope | R
> => {
  type Failure = E | GrpcProtocolError;
  const { protocol, method, parseError } = options;
  const { descriptors } = protocol;
  return Effect.gen(function* () {
    const sending = yield* Queue.bounded<Uint8Array, Cause.Done>(SEND_BUFFER);
    const { request, reply } = yield* protocol.exchange(
      {
        inputAst: S.Struct({}).pipe(Http({ method: "POST", uri: method })).ast,
        outputAst: S.Unknown.ast,
        errors: (options.serviceErrors ?? []) as ReadonlyArray<DeclaredErrorClass>,
        config: { input: S.Unknown, output: S.Unknown } as never,
      },
      Stream.fromQueue(sending).pipe(Stream.ensuring(Queue.shutdown(sending))),
    );
    const [requestType, responseType] = descriptors.methods[method]!;
    const closed = (description = "the call is over"): Failure =>
      new HttpClientError.HttpClientError({
        reason: new HttpClientError.TransportError({ request, description }),
      });
    let ended = false;
    /** How the call ended, or that its one response came. */
    const over = yield* Deferred.make<void, Failure>();
    const finishing = yield* Deferred.make<void>();
    const messages = (yield* Stream.toPull(reply)) as Effect.Effect<
      ReadonlyArray<Uint8Array>,
      Failure | Cause.Done
    >;
    let replyTo: Duplex.MessageId | undefined;
    return yield* Duplex.open<Failure>({
      events: options.events,
      transport: {
        pull: Effect.tapCause(messages, (cause) => {
          const error = Cause.squash(cause);
          return Cause.isDone(error)
            ? Deferred.succeed(over, undefined)
            : Deferred.failCause(over, cause as Cause.Cause<Failure>);
        }).pipe(
          // `finish` may come after the response: keep it until then.
          options.events === undefined
            ? Effect.tap(() =>
                Effect.andThen(Deferred.succeed(over, undefined), Deferred.await(finishing)),
              )
            : (pull) => pull,
        ),
        write: (message) =>
          typeof message === "string"
            ? Effect.suspend(() => {
                ended = true;
                return Effect.asVoid(Queue.end(sending));
              })
            : ended
              ? Effect.fail(closed("our side of the call has ended"))
              : Effect.flatMap(Queue.offer(sending, message), (taken) =>
                  taken
                    ? Effect.void
                    : Effect.flatMap(Deferred.await(over), () => Effect.fail(closed())),
                ),
      },
      wire: {
        encode: (message): Effect.Effect<Duplex.Frame, Failure> => {
          if (message._tag === "Request") {
            replyTo = message.id;
            return Effect.as(Deferred.succeed(finishing, undefined), END);
          }
          if (message._tag === "Answer" || message.method !== WRITE) return Effect.succeed(END);
          return Effect.try({
            try: () => frame(encodeMessageOrThrow(descriptors, requestType, message.payload ?? {})),
            catch: (cause) =>
              new InvalidInput({
                member: requestType,
                message: cause instanceof Error ? cause.message : String(cause),
              }),
          });
        },
        decode: (bytes) =>
          Effect.try({
            try: () => decodeMessageOrThrow(descriptors, responseType, bytes as Uint8Array),
            catch: (cause) => parseError({ body: bytes, cause }),
          }).pipe(
            Effect.map((value): ReadonlyArray<Duplex.IncomingMessage<Failure>> => [
              options.events === undefined
                ? { _tag: "Reply", id: replyTo ?? "", reply: { _tag: "Success", value } }
                : { _tag: "Notification", method: OUTPUT, payload: value },
            ]),
          ),
      },
      onInvalid: parseError,
      onClosed: () => closed(),
    });
  });
};

/** What the generated operations of one connection share. */
export const protocol = <Id, E>(
  connection: Context.Key<Id, Duplex.Connection<E>>,
  parseError: (info: { readonly body: unknown; readonly cause: unknown }) => E,
): Duplex.Protocol<Id, E> => ({
  connection,
  // A refusal is the call's status, which ends the connection.
  refused: ({ body, message }) => parseError({ body, cause: message }),
  timedOut: (type) => parseError({ body: undefined, cause: `${type} got no response in time` }),
});
