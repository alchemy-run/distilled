import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { agentInstance, fromApiKey } from "../src/credentials.ts";
import * as Retry from "../src/retry.ts";
import { createResponse, streamResponse } from "../src/services/agent.ts";

const RESPONSE_ID = "0123456789abcdef0123456789abcdef";
const SESSION_ID = "fedcba9876543210fedcba9876543210";

const sseBody = [
  ":keepalive",
  "",
  "event: response.created",
  `data: ${JSON.stringify({ id: RESPONSE_ID, session_id: SESSION_ID })}`,
  "",
  "event: response.output_text.delta",
  'data: {"text":"Hel"}',
  "",
  "event: response.output_text.delta",
  'data: {"text":"lo"}',
  "",
  "event: response.completed",
  `data: ${JSON.stringify({ output_text: "Hello", usage: null, context: null })}`,
  "",
  "event: response.output_text.delta",
  'data: {"text":"after the end"}',
  "",
  "",
].join("\n");

const respondWith = (
  sent: Array<HttpClientRequest.HttpClientRequest>,
  body: string,
  contentType: string,
) =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => {
          sent.push(request);
          return HttpClientResponse.fromWeb(
            request,
            new Response(body, { status: 200, headers: { "content-type": contentType } }),
          );
        }),
      ),
    ),
    fromApiKey({ apiKey: Redacted.make("sse-test") }),
    agentInstance("ab12cd34ef"),
  );

describe("SSE framing", () => {
  test("emits each event as a typed frame and ends on the terminal event", async () => {
    const sent: Array<HttpClientRequest.HttpClientRequest> = [];
    const frames = await Effect.runPromise(
      streamResponse
        .stream({ id: RESPONSE_ID })
        .pipe(
          Stream.runCollect,
          Effect.provide(respondWith(sent, sseBody, "text/event-stream; charset=utf-8")),
        ),
    );
    expect(frames.map((frame) => frame.event)).toEqual([
      "response.created",
      "response.output_text.delta",
      "response.output_text.delta",
      "response.completed",
    ]);
    const text = frames.flatMap((frame) =>
      frame.event === "response.output_text.delta" ? [frame.data.text] : [],
    );
    expect(text.join("")).toBe("Hello");
    expect(sent[0]?.url).toBe(`https://ab12cd34ef.agent37.app/v1/responses/${RESPONSE_ID}/stream`);
  });

  test("collects the whole stream on a plain call", async () => {
    const output = await Effect.runPromise(
      streamResponse({ id: RESPONSE_ID }).pipe(
        Retry.none,
        Effect.provide(respondWith([], sseBody, "text/event-stream")),
      ),
    );
    expect(output.items.map((frame) => frame.event)).toEqual([
      "response.created",
      "response.output_text.delta",
      "response.output_text.delta",
      "response.completed",
      "response.output_text.delta",
    ]);
  });

  test("sends the key as X-Agent37-Key on a streamed call", async () => {
    const sent: Array<HttpClientRequest.HttpClientRequest> = [];
    const frames = await Effect.runPromise(
      createResponse
        .stream({ input: "hi", stream: true })
        .pipe(Stream.runCollect, Effect.provide(respondWith(sent, sseBody, "text/event-stream"))),
    );
    expect(frames.at(-1)?.event).toBe("response.completed");
    expect(sent[0]?.headers["x-agent37-key"]).toBe("sse-test");
  });
});
