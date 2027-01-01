import * as fs from "node:fs";
import * as path from "node:path";
import * as Duplex from "@distilled.cloud/core/duplex";
import type * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { generateService } from "../src/codegen/generator.ts";
import { convertMessagesToSmithy, messageEmission } from "../src/codegen/messages.ts";
import { ERROR_MATCHERS_TRAIT, NULLABLE_TRAIT } from "../src/codegen/openapi.ts";
import { privatizeSchemas } from "../src/codegen/privatize.ts";
import { applyOperation } from "../src/json-patch.ts";

const object = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
});
const string = { type: "string" };

const PEER_PROTOCOL = `
import * as Context from "effect/Context";
export class PeerConnection extends Context.Service()("GeneratedMessages/Peer") {}
export const PeerProtocol = {
  connection: PeerConnection,
  refused: ({ message }) => ({ _tag: "Refused", message }),
  timedOut: (type) => ({ _tag: "TimedOut", type }),
};
`;

const dir = path.join(import.meta.dirname, `.generated-${process.pid}`);
let Peer: any;
let PeerConnection: any;

beforeAll(async () => {
  const model = convertMessagesToSmithy(
    {
      messages: [
        {
          name: "Prompt",
          kind: "request",
          type: "session/prompt",
          input: object({ text: string }),
          output: object({ stopReason: string }),
        },
        {
          name: "Cancel",
          kind: "notification",
          type: "session/cancel",
          input: object({ sessionId: string }),
        },
        { name: "Updates", kind: "event", type: "session/update", input: object({ text: string }) },
      ],
    },
    { namespace: "test", serviceName: "Peer" },
  );
  // The ask is in no spec: a patch adds it, with its shapes.
  for (const [name, value] of Object.entries({
    PermissionInput: {
      type: "structure",
      members: {
        tool: { target: "smithy.api#String", traits: { "smithy.api#required": {} } },
      },
    },
    PermissionOutput: {
      type: "structure",
      members: {
        optionId: { target: "smithy.api#String", traits: { "smithy.api#required": {} } },
      },
    },
    RequestPermission: {
      type: "operation",
      input: { target: "test#PermissionInput" },
      output: { target: "test#PermissionOutput" },
      traits: { "com.distilled.duplex#message": { kind: "ask", type: "session/permission" } },
    },
  })) {
    applyOperation(model, { op: "add", path: `/shapes/test#${name}`, value } as never);
  }
  const { code } = generateService(model, {
    nullableTrait: NULLABLE_TRAIT,
    errorMatchersTrait: ERROR_MATCHERS_TRAIT,
    ...messageEmission({
      protocol: "PeerProtocol",
      connection: "PeerConnection",
      commonErrorType: "PeerError",
      from: "./peer-protocol.ts",
    }),
  });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "peer-protocol.ts"), PEER_PROTOCOL);
  fs.writeFileSync(path.join(dir, "peer.ts"), privatizeSchemas(code).code);
  Peer = await import(/* @vite-ignore */ path.join(dir, "peer.ts"));
  ({ PeerConnection } = await import(/* @vite-ignore */ path.join(dir, "peer-protocol.ts")));
});

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

const wires: Record<
  string,
  {
    readonly wire: () => Duplex.Wire<unknown>;
    readonly say: (message: {
      readonly type?: string;
      readonly id?: unknown;
      readonly body: object;
    }) => object;
    readonly read: (frame: any) => { readonly type?: string; readonly id?: unknown; body: any };
  }
> = {
  "JSON-RPC": {
    wire: () => Duplex.jsonRpc({ onUnreadable: (unreadable) => unreadable }),
    say: ({ type, id, body }) => ({
      jsonrpc: "2.0",
      id,
      ...(type === undefined ? { result: body } : { method: type, params: body }),
    }),
    read: ({ method, id, params, result }) => ({ type: method, id, body: params ?? result }),
  },
  "typed JSON": {
    wire: () =>
      Duplex.typedJson<unknown>({
        ids: true,
        onUnreadable: (unreadable) => unreadable,
        write: (message) =>
          message._tag === "Answer" && message.answer._tag === "Success"
            ? { ...(message.answer.value as object), type: "reply", id: message.id }
            : undefined,
        read: ({ type, id, ...body }) =>
          Effect.succeed([
            type === "reply"
              ? { _tag: "Reply", id, reply: { _tag: "Success", value: body } }
              : id === undefined
                ? { _tag: "Notification", method: type, payload: body }
                : { _tag: "Request", id, method: type, payload: body },
          ]),
      }),
    say: ({ type = "reply", id, body }) => ({ ...body, type, id }),
    read: ({ type, id, ...body }) => ({ type: type === "reply" ? undefined : type, id, body }),
  },
};

describe.each(Object.keys(wires))("generated messages over %s", (name) => {
  test("send, receive, ask and answer, in both directions", () =>
    Effect.runPromise(
      Effect.gen(function* () {
        const { wire, say, read } = wires[name]!;
        const sent = yield* Queue.unbounded<string>();
        const inbox = yield* Queue.unbounded<string, Cause.Done>();
        const connection = yield* Duplex.open<unknown>({
          events: Peer.EVENTS(),
          asks: Peer.ASKS(),
          handlers: {
            onRequestPermission: ({ tool }: { tool: string }) =>
              Effect.succeed({ optionId: `allow-${tool}` }),
          },
          wire: wire(),
          transport: {
            pull: Effect.map(Queue.take(inbox), (frame) => [frame]),
            write: (frame) => Effect.asVoid(Queue.offer(sent, String(frame))),
          },
          onInvalid: (invalid) => invalid,
          onClosed: () => "closed",
          onOverflow: () => "overflow",
        });
        const on = (call: any) =>
          Effect.provideService(call, PeerConnection, connection) as Effect.Effect<any, any>;
        const next = Effect.map(Queue.take(sent), (frame) => read(JSON.parse(frame)));
        const peerSays = (message: Parameters<typeof say>[0]) =>
          Queue.offer(inbox, JSON.stringify(say(message)));

        // 1. we send, no answer
        yield* on(Peer.cancel({ sessionId: "s" }));
        expect(yield* next).toEqual({ type: "session/cancel", body: { sessionId: "s" } });

        // 2. they send, not a reply
        yield* peerSays({ type: "session/update", body: { text: "hi" } });
        expect(yield* on(Stream.runCollect(Stream.take(Peer.updates(), 1) as any))).toEqual([
          Result.succeed({ text: "hi" }),
        ]);

        // 3. we ask
        const reply = yield* Effect.forkChild(on(Peer.prompt({ text: "go" })));
        const asked = yield* next;
        expect(asked).toMatchObject({ type: "session/prompt", body: { text: "go" } });

        // 5 and 6. they ask before they reply, and get our handler's answer
        yield* peerSays({ type: "session/permission", id: "p", body: { tool: "ls" } });
        expect(yield* next).toEqual({ id: "p", body: { optionId: "allow-ls" } });

        // 4. they reply
        yield* peerSays({ id: asked.id, body: { stopReason: "end" } });
        expect(yield* Fiber.join(reply)).toEqual({ stopReason: "end" });
      }).pipe(Effect.scoped, Effect.timeout("4 seconds")) as Effect.Effect<void>,
    ));
});
