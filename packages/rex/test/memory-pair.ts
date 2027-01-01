import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import type { Transport } from "../src/index.ts";

/** The server's end of a {@link memoryPair}. */
export interface ServerEnd {
  /** Sends the stream's texts, then closes the connection. */
  readonly send: (texts: Stream.Stream<string>) => Effect.Effect<void>;
  readonly incoming: Stream.Stream<string>;
}

/** A transport and the server it leads to, in memory. */
export const memoryPair: Effect.Effect<readonly [Transport, ServerEnd]> = Effect.gen(function* () {
  const toServer = yield* Queue.make<string, Cause.Done>();
  const toClient = yield* Queue.make<string, Cause.Done>();
  const client: Transport = {
    pull: Queue.takeAll(toClient),
    write: (frame) => Effect.sync(() => void Queue.offerUnsafe(toServer, String(frame))),
    close: Effect.asVoid(Queue.end(toServer)),
  };
  const server: ServerEnd = {
    send: (texts) =>
      Effect.andThen(
        Stream.runForEach(texts, (text) => Queue.offer(toClient, text)),
        Effect.asVoid(Queue.end(toClient)),
      ),
    incoming: Stream.fromQueue(toServer),
  };
  return [client, server] as const;
});
