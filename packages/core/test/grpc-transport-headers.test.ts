import * as http2 from "node:http2";
import type { AddressInfo } from "node:net";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Tracer from "effect/Tracer";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import * as CloudflareHttp2 from "../src/grpc-transport-cloudflare-http2.ts";
import * as CloudflareSockets from "../src/grpc-transport-cloudflare-sockets.ts";
import * as NodeHttp2 from "../src/grpc-transport-node-http2.ts";

const connections = vi.hoisted(() => ({ opened: 0 }));

vi.mock("cloudflare:sockets", () => ({
  connect: () => {
    connections.opened++;
    throw new Error("no connection in this test");
  },
}));

const server = http2.createServer();
server.on("session", () => connections.opened++);
server.on("stream", (stream: http2.ServerHttp2Stream) => {
  stream.respond({ ":status": 200 });
  stream.end();
});

let url = "";
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => void server.close());
beforeEach(() => {
  connections.opened = 0;
});

const failureOf = (client: HttpClient.HttpClient, headers: Record<string, string>) =>
  Effect.runPromise(
    client
      .execute(HttpClientRequest.post(url).pipe(HttpClientRequest.setHeaders(headers)))
      .pipe(Effect.flip, Effect.provideService(Tracer.DisablePropagation, true)),
  );

describe.each([
  ["cloudflare:sockets", CloudflareSockets.client],
  ["HTTP/2 on cloudflare:sockets", CloudflareHttp2.client],
  ["node:http2", NodeHttp2.client],
])("a header that is not one header, over %s", (_name, client) => {
  test.each([
    ["a line break in the value", "x-a", "a\r\nauthorization: b"],
    ["a line break before the value", "x-a", "\r\nauthorization: b"],
    ["a line break after the value", "x-a", "a\n"],
    ["a null character in the value", "x-a", "a\0b"],
    ["a line break in the name", "x-a: 1\r\nauthorization", "b"],
    ["a space in the name", "x a", "b"],
    ["an empty name", "", "b"],
    ["a pseudo-header", ":path", "/other"],
  ])("%s is refused before a connection is opened", async (_case, name, value) => {
    const error = await failureOf(client, { [name]: value });
    expect(error.reason._tag).toBe("EncodeError");
    expect(connections.opened).toBe(0);
  });
});

test("a header node:http2 refuses is a transport error", async () => {
  const error = await failureOf(NodeHttp2.client, { "proxy-connection": "keep-alive" });
  expect(error.reason._tag).toBe("TransportError");
});
