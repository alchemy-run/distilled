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
      _tag: "NanocodeServiceError",
      kind: "forbidden",
      status: 403,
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
      kind: "conflict",
      body: "lease moved",
    });
    expect(yield* Effect.flip(Api.listEvents({ session }))).toMatchObject({
      _tag: "NanocodeProtocolError",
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
