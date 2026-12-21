import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { credentials } from "../src/credentials.ts";
import { BadRequest, Unauthorized } from "../src/errors.ts";
import type { McpOpContext } from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import { DiveNotFound, QueryFailed, query, readDive } from "../src/services/mcp.ts";

interface Sent {
  url: string;
  body: unknown;
}

/** An MCP server that answers every `tools/call` with one canned reply. */
const server = (
  reply: { status?: number; body: string; contentType?: string },
  sent: Sent[] = [],
) =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => {
          const body = request.body._tag === "Uint8Array" ? request.body.body : new Uint8Array();
          sent.push({ url: request.url, body: JSON.parse(new TextDecoder().decode(body)) });
          return HttpClientResponse.fromWeb(
            request,
            new Response(reply.body, {
              status: reply.status ?? 200,
              headers: { "content-type": reply.contentType ?? "application/json" },
            }),
          );
        }),
      ),
    ),
    credentials({ token: Redacted.make("protocol-test"), apiUrl: "https://motherduck.test" }),
  );

const run = <A, E>(
  operation: Effect.Effect<A, E, McpOpContext>,
  layer: ReturnType<typeof server>,
) => Effect.runPromise(operation.pipe(Retry.none, Effect.provide(layer), Effect.result));

const result = (result: unknown) => JSON.stringify({ jsonrpc: "2.0", id: 1, result });

describe("McpProtocol", () => {
  test("sends an operation as a JSON-RPC tools/call to <origin>/mcp", async () => {
    const sent: Sent[] = [];
    await run(
      query({ database: "my_db", sql: "select 1" }),
      server({ body: result({ structuredContent: { success: true } }) }, sent),
    );
    expect(sent).toEqual([
      {
        url: "https://motherduck.test/mcp",
        body: {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "query", arguments: { database: "my_db", sql: "select 1" } },
        },
      },
    ]);
  });

  test("returns the tool's structuredContent", async () => {
    const exit = await run(
      query({ database: "my_db", sql: "select 42" }),
      server({ body: result({ structuredContent: { success: true, rows: [[42]], rowCount: 1 } }) }),
    );
    expect(exit).toMatchObject({ _tag: "Success", success: { rows: [[42]], rowCount: 1 } });
  });

  test("reads a reply sent as an SSE event", async () => {
    const exit = await run(
      query({ database: "my_db", sql: "select 42" }),
      server({
        contentType: "text/event-stream",
        body: `event: message\ndata: ${result({ structuredContent: { rowCount: 1 } })}\n\n`,
      }),
    );
    expect(exit).toMatchObject({ _tag: "Success", success: { rowCount: 1 } });
  });

  test("a failed tool is the error its structuredContent matches", async () => {
    const failed = (error: object) =>
      server({ body: result({ isError: true, structuredContent: { success: false, ...error } }) });
    const sql = await run(
      query({ database: "my_db", sql: "selec" }),
      failed({ errorType: "ParserError", error: 'syntax error at or near "selec"' }),
    );
    expect(sql).toMatchObject({ _tag: "Failure", failure: expect.any(QueryFailed) });
    const dive = await run(
      readDive({ id: "00000000-0000-0000-0000-000000000000" }),
      failed({ errorType: "InvalidError", error: "Could not find Dive" }),
    );
    expect(dive).toMatchObject({ _tag: "Failure", failure: expect.any(DiveNotFound) });
  });

  test("a failed tool with only text, and a JSON-RPC error, are BadRequest", async () => {
    const text = await run(
      readDive({ id: "not-a-uuid" }),
      server({
        body: result({ isError: true, content: [{ type: "text", text: "Invalid arguments" }] }),
      }),
    );
    expect(text).toMatchObject({ _tag: "Failure", failure: expect.any(BadRequest) });
    expect(text).toMatchObject({ failure: { message: "Invalid arguments" } });
    const rpc = await run(
      readDive({ id: "x" }),
      server({
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          error: { code: -32601, message: "Method not found" },
        }),
      }),
    );
    expect(rpc).toMatchObject({ _tag: "Failure", failure: expect.any(BadRequest) });
  });

  test("an HTTP failure is passed through as it arrived", async () => {
    const exit = await run(
      query({ database: "my_db", sql: "select 1" }),
      server({
        status: 401,
        body: JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32001, message: "Authentication required." },
          id: 1,
        }),
      }),
    );
    expect(exit).toMatchObject({ _tag: "Failure", failure: expect.any(Unauthorized) });
  });
});
