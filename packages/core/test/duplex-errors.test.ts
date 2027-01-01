import { inspect } from "node:util";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Redacted from "effect/Redacted";
import { expect, test } from "vitest";
import * as Duplex from "../src/duplex.ts";
import { SensitiveValue } from "../src/protocol-rest.ts";
import * as ResponseValidation from "../src/response-validation.ts";
import * as S from "../src/schema-lite.ts";

interface Failure {
  readonly body: unknown;
  readonly cause: unknown;
}

const failure = ({ body, cause }: Failure): Failure => ({ body, cause });

class Peer extends Context.Service<Peer, Duplex.Connection<Failure>>()("DuplexErrorsTest/Peer") {}

const protocol: Duplex.Protocol<Peer, Failure> = {
  connection: Peer,
  refused: ({ body, message }) => ({ body, cause: message }),
  timedOut: () => ({ body: undefined, cause: "timed out" }),
};

const getKey = Duplex.request(() => ({
  protocol,
  type: "key/get",
  input: S.Struct({}),
  output: S.Struct({ key: S.String.pipe(SensitiveValue()), uses: S.Number }),
  errors: [],
}));

const wires: Record<string, Duplex.Wire<Failure>> = {
  jsonRpc: Duplex.jsonRpc({ onUnreadable: failure }),
  typedJson: Duplex.typedJson({
    ids: true,
    surviveUnreadable: true,
    onUnreadable: failure,
    read: ({ id, result }) =>
      Effect.succeed([{ _tag: "Reply", id, reply: { _tag: "Success", value: result } }]),
  }),
};

/** How `getKey` fails when the peer answers it with `frame`. */
const run = (wire: Duplex.Wire<Failure>, frame: string) =>
  Effect.gen(function* () {
    const inbox = yield* Queue.unbounded<string>();
    const connection = yield* Duplex.open<Failure>({
      wire,
      transport: {
        pull: Effect.map(Queue.take(inbox), (next) => [next]),
        write: () => Effect.asVoid(Queue.offer(inbox, frame)),
      },
      onInvalid: failure,
      onClosed: () => ({ body: undefined, cause: "closed" }),
      onOverflow: () => ({ body: undefined, cause: "overflow" }),
    });
    const call: Effect.Effect<unknown, Failure, Peer> = getKey({});
    return yield* Effect.provideService(call, Peer, connection);
  }).pipe(
    Effect.scoped,
    Effect.provide(ResponseValidation.strict),
    Effect.flip,
    Effect.timeout("4 seconds"),
    Effect.runPromise,
  );

const shown = (error: Failure) => `${inspect(error, { depth: 9 })} ${String(error.cause)}`;

const reply = (result: unknown) => JSON.stringify({ jsonrpc: "2.0", type: "reply", id: 1, result });

for (const [name, wire] of Object.entries(wires)) {
  test(`${name}: an unreadable frame is kept, redacted`, async () => {
    for (const frame of [
      reply({ key: "fixture", uses: 1 }).slice(0, -3),
      '{"key":fixture}',
      '["fixture"]',
    ]) {
      const error = await run(wire, frame);
      const body = Redacted.value(error.body as Redacted.Redacted<unknown>);
      expect(body).toEqual(name === "jsonRpc" && frame.startsWith("[") ? "fixture" : frame);
      expect(shown(error)).not.toContain("fixture");
    }
  });

  test(`${name}: a mismatch redacts the sensitive members only`, async () => {
    const error = await run(wire, reply({ key: "fixture", uses: "many" }));
    expect(error.body).toEqual({ key: Redacted.make("fixture"), uses: "many" });
    expect(String(error.cause)).toContain('at ["uses"]');
    expect(shown(error)).not.toContain("fixture");
  });

  test(`${name}: a sensitive member of the wrong type is not quoted`, async () => {
    const error = await run(wire, reply({ key: ["fixture"], uses: 1 }));
    expect(String(error.cause)).toContain('at ["key"]');
    expect(shown(error)).not.toContain("fixture");
  });
}
