import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Duplex } from "node:stream";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import * as API from "../src/api.ts";
import { API_ERRORS } from "../src/errors.ts";
import { restProtocol } from "../src/protocol-rest.ts";
import * as T from "../src/trait.ts";
import * as Upgrade from "../src/upgrade.ts";

class Session extends Context.Service<Session, Upgrade.Connection<Uint8Array>>()("test/Session") {}

const collect = Upgrade.output(Session)().pipe(
  Stream.runCollect,
  Effect.map((chunks) => Buffer.concat(chunks).toString()),
);

/** Runs `program` on a connection that `answer` and then `peer` serve. */
const run = async <A, E>(
  program: Effect.Effect<A, E, Session>,
  answer: string,
  peer: (socket: Duplex, body: string) => void = (socket) => socket.end(),
) => {
  const server = createServer();
  server.on("upgrade", (request, socket) => {
    socket.write(`HTTP/1.1 ${answer}`);
    peer(socket, `${request.method} ${request.url} ${request.headers.upgrade}`);
  });
  await once(server.listen(0, "127.0.0.1"), "listening");
  const { port } = server.address() as AddressInfo;
  const start = API.make(() => ({
    input: Schema.Struct({
      id: Schema.String.pipe(T.Label("id")),
      detach: Schema.Boolean.pipe(T.Query("detach")),
    }).pipe(T.Http({ method: "POST", uri: "/exec/{id}" })),
    output: Schema.Struct({}),
    errors: [],
    serviceErrors: API_ERRORS,
    protocol: restProtocol({
      credentials: Effect.succeed({}),
      baseUrl: () => `http://127.0.0.1:${port}`,
      headers: () => ({}),
      unknownError: (info) => new Upgrade.UpgradeError({ message: info.message }),
      parseError: () => new Upgrade.UpgradeError({ message: "parse" }),
    }),
  }));
  const connect = Upgrade.connect(Session, start as any, {
    protocol: "tcp",
    input: { detach: false },
    framing: (read) => read,
  }) as (input: { id: string }) => Layer.Layer<Session, any, any>;
  return program
    .pipe(
      Effect.provide(connect({ id: "e1" }).pipe(Layer.provide(NodeHttpClient.layerNodeHttp))),
      Effect.result,
      (effect) => Effect.runPromise(effect as Effect.Effect<any>),
    )
    .finally(() => server.close());
};

const SWITCHED = "101 UPGRADED\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n";

test("sends the operation's request, then bytes both ways, and the output outlives stdin", async () => {
  const program = Effect.gen(function* () {
    yield* Upgrade.write(Session)({ data: "hi" });
    yield* Upgrade.closeStdin(Session)();
    const late = yield* Effect.flip(Upgrade.write(Session)({ data: "late" }));
    return [late._tag, yield* collect];
  });
  const result = await run(program, SWITCHED, (socket, request) => {
    let stdin = "";
    socket.on("data", (data) => (stdin += data));
    socket.on("end", () => socket.end(`${request}: ${stdin}`));
  });
  expect(result).toMatchObject({
    success: ["UpgradeError", "POST /exec/e1?detach=false tcp: hi"],
  });
});

test("a refusal is the operation's own typed error", async () => {
  const body = '{"message":"no such exec"}';
  const answer = `404 Not Found\r\nContent-Length: ${body.length}\r\n\r\n${body}`;
  expect(await run(collect, answer)).toMatchObject({
    failure: { _tag: "NotFound", message: "no such exec" },
  });
});

test("an answer that keeps the connection is an error", async () => {
  expect(await run(collect, "200 OK\r\nContent-Length: 0\r\n\r\n")).toMatchObject({
    failure: { _tag: "UpgradeError", message: "the server answered 200, not 101" },
  });
});
