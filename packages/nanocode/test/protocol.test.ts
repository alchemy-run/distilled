import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import * as Api from "../src/index.ts";

const session = "team/report";
const body = { request_id: "part/1", prompt: "check", model: "model", provider: "claude" };
const config = { baseUrl: "https://nanocode.example/api/" };
function client(responses: Response[], requests: { url: string; token: string }[] = []) {
  let count = 0;
  return Layer.mergeAll(
    Layer.succeed(
      Api.Credentials,
      Effect.sync(() => ({ ...config, token: Redacted.make(String(++count)) })),
    ),
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => {
          requests.push({ url: request.url, token: request.headers.authorization });
          return HttpClientResponse.fromWeb(request, responses.shift()!);
        }),
      ),
    ),
  );
}
const stream = (data: string) =>
  new Response(data, { headers: { "content-type": "text/event-stream" } });
test("a bound operation resolves fresh credentials and preserves opaque IDs", async () => {
  const requests: { url: string; token: string }[] = [];
  const report = {
    request_id: body.request_id,
    status: "completed",
    ok: { message: "done" },
    usage: { cost: 1 },
  };
  const program = Effect.gen(function* () {
    const get = yield* Api.getTurn;
    const turn = { session, requestId: body.request_id };
    expect(yield* get(turn)).toEqual(report);
    expect(yield* Effect.flip(get(turn))).toMatchObject({
      _tag: "Forbidden",
    });
    expect(yield* Effect.flip(Api.listFiles({ session, path: "../other" }))).toMatchObject({
      _tag: "NanocodeProtocolError",
    });
  });
  await Effect.runPromise(
    program.pipe(
      Effect.provide(
        client([Response.json(report), new Response("denied", { status: 403 })], requests),
      ),
    ),
  );
  const url = config.baseUrl + "sessions/team%2Freport/turns/part%2F1";
  expect(requests).toEqual([
    { url, token: "Bearer 1" },
    { url, token: "Bearer 2" },
  ]);
});
test("event envelopes, queued responses, and failures midway through a stream", async () => {
  const report = { request_id: body.request_id, status: "queued" };
  const program = Effect.gen(function* () {
    const event = yield* Api.streamEvents({ session });
    expect(yield* Stream.runCollect(event)).toEqual([
      { event: "live", id: "12", data: { seq: 12 } },
    ]);
    const queued = yield* Api.streamTurn({ session, body });
    expect(yield* Stream.runCollect(queued)).toEqual([{ event: "report", data: report }]);
    const conflict = yield* Api.streamTurn({ session, body });
    expect(yield* Effect.flip(Stream.runDrain(conflict))).toMatchObject({
      _tag: "Conflict",
      body: "lease moved",
    });
    expect(yield* Effect.flip(Api.listEvents({ session }))).toMatchObject({
      _tag: "NanocodeParseError",
    });
  });
  await Effect.runPromise(
    program.pipe(
      Effect.provide(
        client([
          stream(': keep-alive\n\nid: 12\nevent: live\ndata: {"seq":12}\n\n'),
          Response.json(report, { status: 202 }),
          stream('event: error\ndata: {"status":409,"body":"lease moved"}\n\n'),
          Response.json({ events: [{}] }),
        ]),
      ),
    ),
  );
});

test("only explicit runner conflicts allow a retry or a change in delivery", async () => {
  const input = { session, body };
  const moved = {
    code: "lease_moved",
    request_id: body.request_id,
    error: "session ownership changed",
  };
  const program = Effect.gen(function* () {
    const create = yield* Api.createTurn;
    expect((yield* Effect.flip(create(input)))._tag).toBe("SteeringUnavailable");
    expect((yield* Effect.flip(create(input)))._tag).toBe("RunnerLeaseMoved");
    expect((yield* Effect.flip(create(input)))._tag).toBe("Conflict");
    expect(yield* Effect.flip(create(input))).toMatchObject({
      _tag: "UnknownNanocodeError",
      status: 418,
      body: "unrecognized",
    });
    const events = yield* Api.streamTurn(input);
    expect(yield* Effect.flip(Stream.runDrain(events))).toMatchObject({
      _tag: "RunnerLeaseMoved",
      body: moved,
    });
  });
  await Effect.runPromise(
    program.pipe(
      Effect.provide(
        client([
          Response.json(
            { error: "no running turn takes steering; submit the message as a turn", extra: true },
            { status: 409 },
          ),
          Response.json({ error: "runner lease moved; retry request" }, { status: 409 }),
          Response.json({ error: "session provider is immutable" }, { status: 409 }),
          new Response("unrecognized", { status: 418 }),
          stream(
            "event: error\ndata: " +
              JSON.stringify({ status: 409, body: JSON.stringify(moved) }) +
              "\n\n",
          ),
        ]),
      ),
    ),
  );
});

test("a named hand negotiates the compressed protocol with its own bearer token", async () => {
  const request = await Effect.runPromise(
    Api.attachHand({ session, name: "workspace" }, Effect.succeed).pipe(
      Effect.provide(Api.Credentials.fromConfig({ ...config, token: Redacted.make("hand-token") })),
    ),
  );
  expect(request.url).toBe(config.baseUrl + "sessions/team%2Freport/hands/workspace");
  expect(request.headers.get("authorization")).toBe("Bearer hand-token");
  expect(request.headers.get("upgrade")).toBe("websocket");
  expect(request.headers.get("nanocode-wire")).toBe("zstd-stream");
});
