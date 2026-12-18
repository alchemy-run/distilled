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
interface Sent {
  url: string;
  token: string;
  method: string;
  body?: unknown;
}
function client(responses: Response[], requests: Sent[] = []) {
  let count = 0;
  return Layer.mergeAll(
    Layer.succeed(
      Api.Credentials,
      Effect.sync(() => ({ ...config, token: Redacted.make(String(++count)) })),
    ),
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request, url) =>
        Effect.sync(() => {
          requests.push({
            url: url.href,
            token: request.headers.authorization,
            method: request.method,
            body:
              request.body._tag === "Uint8Array" && request.body.contentType === "application/json"
                ? JSON.parse(new TextDecoder().decode(request.body.body))
                : undefined,
          });
          return HttpClientResponse.fromWeb(request, responses.shift()!);
        }),
      ),
    ),
  );
}
const stream = (data: string) =>
  new Response(data, { headers: { "content-type": "text/event-stream" } });
test("a bound operation resolves fresh credentials and preserves opaque IDs", async () => {
  const requests: Sent[] = [];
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
    { url, method: "GET", token: "Bearer 1" },
    { url, method: "GET", token: "Bearer 2" },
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

const agent = {
  agent_id: 7,
  role: "reader",
  task: "check the report",
  parent_agent_id: null,
  status: { state: "running" },
  reasoning_mode: "standard",
};
const child = { session, agentId: agent.agent_id };

test("directory pages use agent IDs and event pages use the runner's scan cursor", async () => {
  const requests: Sent[] = [];
  const entry = { ...agent, can_manage: true, can_message: true };
  const program = Effect.gen(function* () {
    const page = yield* Api.listSubagents({ session });
    expect(page.agents).toEqual([entry]);
    expect(page.next_after_agent_id).toBe(7);
    const rest = yield* Api.listSubagents({ session, after: page.next_after_agent_id!, limit: 1 });
    expect(rest.next_after_agent_id).toBeNull();
    expect(yield* Api.getSubagent(child)).toEqual(entry);
    const events = yield* Api.listSubagentEvents({ ...child, subtree: true, after: 0, limit: 2 });
    expect(events.events.map((event) => event.seq)).toEqual([5]);
    expect(events.has_more).toBe(true);
    const last = yield* Api.listSubagentEvents({ ...child, after: events.next_cursor });
    expect(last.has_more).toBe(false);
  });
  await Effect.runPromise(
    program.pipe(
      Effect.provide(
        client(
          [
            Response.json({ agents: [entry], next_after_agent_id: 7 }),
            Response.json({ agents: [], next_after_agent_id: null }),
            Response.json(entry),
            Response.json({
              events: [{ seq: 5, request_id: null, created_at: 19, event: { type: "updated" } }],
              next_cursor: 12,
              has_more: true,
            }),
            Response.json({ events: [], next_cursor: 12, has_more: false }),
          ],
          requests,
        ),
      ),
    ),
  );
  expect(
    requests.map(({ method, url }) => method + " " + url.slice(config.baseUrl.length)),
  ).toEqual([
    "GET sessions/team%2Freport/subagents?limit=100",
    "GET sessions/team%2Freport/subagents?after=7&limit=1",
    "GET sessions/team%2Freport/subagents/7",
    "GET sessions/team%2Freport/subagents/7/events?after=0&limit=2&subtree=1",
    "GET sessions/team%2Freport/subagents/7/events?after=12",
  ]);
});

test("questions, message receipts and management requests retain the addressed session and agent", async () => {
  const requests: Sent[] = [];
  const receipt = {
    disposition: "queued",
    from: { kind: "user" },
    message_id: 9,
    thread_id: 2,
    to_agent_id: 7,
  };
  const program = Effect.gen(function* () {
    expect((yield* Api.askSideQuestion({ session, question: "Progress?" })).text).toBe("review");
    expect((yield* Api.askSubagentSideQuestion({ ...child, question: "Ready?" })).text).toBe("yes");
    expect(
      yield* Api.sendSubagentMessage({ ...child, message: "pause", priority: "urgent" }),
    ).toEqual(receipt);
    expect((yield* Api.setSubagentBudget({ ...child, budgetUsd: null })).agent).toEqual(agent);
    expect((yield* Api.interruptSubagent(child)).agents[0].status.state).toBe("interrupted");
    expect((yield* Api.closeSubagent(child)).agents[0].status.state).toBe("closed");
  });
  await Effect.runPromise(
    program.pipe(
      Effect.provide(
        client(
          [
            Response.json({ text: "review", usage: null }),
            Response.json({ text: "yes", usage: { tokens: 3 } }),
            Response.json(receipt, { status: 202 }),
            Response.json({ agent }),
            Response.json({ agents: [{ ...agent, status: { state: "interrupted" } }] }),
            Response.json({ agents: [{ ...agent, status: { state: "closed" } }] }),
          ],
          requests,
        ),
      ),
    ),
  );
  const root = config.baseUrl + "sessions/team%2Freport";
  expect(requests.map(({ method, url, body }) => [method, url, body])).toEqual([
    ["POST", root + "/side_question", { question: "Progress?" }],
    ["POST", root + "/subagents/7/side_question", { question: "Ready?" }],
    ["POST", root + "/subagents/7/messages", { message: "pause", priority: "urgent" }],
    ["POST", root + "/subagents/7/budget", { budget_usd: null }],
    ["POST", root + "/subagents/7/interrupt", undefined],
    ["POST", root + "/subagents/7/close", undefined],
  ]);
});

test("invalid inputs fail before sending and runner refusals stay typed", async () => {
  const program = Effect.gen(function* () {
    for (const budgetUsd of [0, -1, NaN, Infinity]) {
      expect((yield* Effect.flip(Api.setSubagentBudget({ ...child, budgetUsd })))._tag).toBe(
        "NanocodeProtocolError",
      );
    }
    expect((yield* Effect.flip(Api.listSubagents({ session, limit: 0 })))._tag).toBe(
      "NanocodeProtocolError",
    );
    expect((yield* Effect.flip(Api.getSubagent({ session, agentId: -1 })))._tag).toBe(
      "NanocodeProtocolError",
    );
    expect((yield* Effect.flip(Api.getSubagent(child)))._tag).toBe("NotFound");
    expect((yield* Effect.flip(Api.sendSubagentMessage({ ...child, message: "start" })))._tag).toBe(
      "Forbidden",
    );
    expect((yield* Effect.flip(Api.askSideQuestion({ session, question: "Progress?" })))._tag).toBe(
      "Conflict",
    );
    expect((yield* Effect.flip(Api.getSubagent(child)))._tag).toBe("NanocodeParseError");
  });
  await Effect.runPromise(
    program.pipe(
      Effect.provide(
        client([
          Response.json({ error: "subagent not found" }, { status: 404 }),
          Response.json({ error: "session access is read-only" }, { status: 403 }),
          Response.json(
            { error: "the session has no conversation to ask about yet" },
            { status: 409 },
          ),
          Response.json(agent),
        ]),
      ),
    ),
  );
});
