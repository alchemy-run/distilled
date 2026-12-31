import { spawn } from "node:child_process";
import * as http from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import * as Cause from "effect/Cause";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as UrlParams from "effect/http/UrlParams";
import type * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import * as Send from "../src/send.ts";

const token = "fake-token-123";
const organization = "fake-organization-456";
const content = "fake-body-secret-789";

let server: http.Server;
let origin = "";
let refusedOrigin = "";
let received: http.IncomingHttpHeaders = {};
let bodies: Array<string> = [];

const listen = async (listening: http.Server) => {
  await new Promise<void>((resolve) => listening.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(listening.address() as AddressInfo).port}`;
};

const close = (listening: http.Server) =>
  new Promise<void>((resolve) => {
    listening.closeAllConnections();
    listening.close(() => resolve());
  });

beforeAll(async () => {
  server = http.createServer(async (req, res) => {
    received = req.headers;
    let body = "";
    for await (const chunk of req.setEncoding("utf8")) body += chunk;
    bodies.push(body);
    if (req.url === "/ok") {
      res.end("ok");
      return;
    }
    res.writeHead(200, { "content-length": "500" });
    res.write("partial");
    setTimeout(() => req.socket.destroy(), 20);
  });
  origin = await listen(server);
  const unused = http.createServer();
  refusedOrigin = await listen(unused);
  await close(unused);
});

beforeEach(() => {
  bodies = [];
});

afterAll(() => close(server));

const request = (url: string, bearer = token) =>
  HttpClientRequest.get(url).pipe(
    HttpClientRequest.setHeaders({
      authorization: `Bearer ${bearer}`,
      "x-api-key": bearer,
      "x-organization-uuid": organization,
    }),
  );

const run = <A, E>(
  layer: Layer.Layer<HttpClient.HttpClient>,
  sent: HttpClientRequest.HttpClientRequest,
  read: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, E>,
  retry: { times: number; while?: (error: unknown) => boolean } = { times: 0 },
) =>
  Effect.runPromiseExit(
    Effect.gen(function* () {
      const client = yield* HttpClient.HttpClient;
      const context = (yield* Effect.context<never>()) as Context.Context<any>;
      return yield* read(yield* Send.send(context, client, sent));
    }).pipe(Effect.retry(retry), Effect.provide(layer)),
  );

const expectNoCredentials = (printed: string) => {
  expect(printed).not.toContain(token);
  expect(printed).not.toContain(organization);
  expect(printed).not.toContain(content);
};

const reachableText = (root: unknown): string => {
  const seen = new Set<unknown>([globalThis]);
  const pending: Array<unknown> = [root];
  const found: Array<string> = [];
  while (pending.length > 0) {
    const value = pending.pop();
    if (typeof value === "string") found.push(value);
    if ((typeof value !== "object" && typeof value !== "function") || value === null) continue;
    if (seen.has(value)) continue;
    seen.add(value);
    if (ArrayBuffer.isView(value)) {
      found.push(Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString("latin1"));
      continue;
    }
    if (value instanceof Map) pending.push(...value.keys(), ...value.values());
    if (value instanceof Set) pending.push(...value);
    pending.push(Reflect.getPrototypeOf(value));
    for (const key of Reflect.ownKeys(value)) {
      pending.push(Reflect.getOwnPropertyDescriptor(value, key)?.value);
    }
  }
  return found.join("\n");
};

const requestBodies: ReadonlyArray<readonly [string, HttpBody.HttpBody]> = [
  ["text", HttpBody.text(content)],
  ["JSON", HttpBody.jsonUnsafe({ client_secret: content })],
  ["form", HttpBody.urlParams(UrlParams.fromInput({ client_secret: content }))],
  ["raw", HttpBody.raw(content)],
];

const failureOf = <A, E>(exit: Exit.Exit<A, E>) => {
  if (Exit.isSuccess(exit)) throw new Error("the request succeeded");
  const error = Cause.squash(exit.cause);
  expectNoCredentials(inspect(error, { depth: Infinity, customInspect: false }));
  expectNoCredentials(inspect(error, { depth: Infinity }));
  expectNoCredentials(Cause.pretty(exit.cause));
  expectNoCredentials(reachableText(error));
  return error;
};

const clients: ReadonlyArray<readonly [string, Layer.Layer<HttpClient.HttpClient>]> = [
  ["fetch", FetchHttpClient.layer],
  ["node http", NodeHttpClient.layerNodeHttp],
  ["undici", NodeHttpClient.layerUndici],
];

describe.each(clients)("%s client", (_, layer) => {
  test("a successful request sends the real credentials", async () => {
    const exit = await run(layer, request(`${origin}/ok`), (response) => response.text);
    expect(exit).toEqual(Exit.succeed("ok"));
    expect(received).toMatchObject({
      authorization: `Bearer ${token}`,
      "x-api-key": token,
      "x-organization-uuid": organization,
    });
  });

  test("a refused connection fails without the credentials", async () => {
    const exit = await run(layer, request(refusedOrigin), (response) => response.text);
    expect(failureOf(exit)).toMatchObject({ reason: { _tag: "TransportError" } });
  });

  test.each([
    ["stream", (response) => Stream.runDrain(response.stream)],
    ["text", (response) => response.text],
    ["arrayBuffer", (response) => response.arrayBuffer],
    ["json", (response) => response.json],
  ] satisfies ReadonlyArray<
    readonly [
      string,
      (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<unknown, unknown>,
    ]
  >)("a dropped body read as %s fails without the credentials", async (_name, read) => {
    const exit = await run(layer, request(`${origin}/dropped`), read);
    expect(failureOf(exit)).toMatchObject({
      reason: {
        _tag: "DecodeError",
        response: { status: 200, headers: { "content-length": "500" } },
      },
    });
  });

  test.each(requestBodies)(
    "a refused connection fails without its %s body",
    async (_name, body) => {
      const sent = HttpClientRequest.post(refusedOrigin, { body });
      const exit = await run(layer, sent, (response) => response.text);
      expect(failureOf(exit)).toMatchObject({ reason: { _tag: "TransportError" } });
    },
  );

  test.each(requestBodies)("a retry sends the original %s body again", async (_name, body) => {
    const sent = HttpClientRequest.post(`${origin}/dropped`, { body });
    const failures: Array<unknown> = [];
    const exit = await run(layer, sent, (response) => response.text, {
      times: 1,
      while: (error) => failures.push(error) > 0,
    });
    expect(failureOf(exit)).toMatchObject({ reason: { _tag: "DecodeError" } });
    expect(failures).toHaveLength(2);
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toContain(content);
    expect(bodies[1]).toBe(bodies[0]);
  });

  test("a token with a line break fails without the token", async () => {
    const exit = await run(layer, request(`${origin}/ok`, `${token}\nx`), (r) => r.text);
    expect(failureOf(exit)).toMatchObject({ reason: { _tag: "EncodeError" } });
  });

  test.each([
    ["a refused connection", () => refusedOrigin, "TransportError"],
    ["a dropped body", () => origin, "DecodeError"],
  ])("%s fails without the URL's path, query and hash", async (_name, target, tag) => {
    const sent = HttpClientRequest.get(`${target()}/bot${token}/dropped`).pipe(
      HttpClientRequest.setUrlParam("api_key", organization),
      HttpClientRequest.setHash(content),
    );
    const exit = await run(layer, sent, (response) => response.text);
    expect(failureOf(exit)).toMatchObject({
      reason: { _tag: tag, request: { url: `${target()}/<redacted>` } },
    });
  });

  test("a refused connection fails with the operation's path template", async () => {
    const exit = await Effect.runPromiseExit(
      Effect.gen(function* () {
        const client = yield* HttpClient.HttpClient;
        const context = (yield* Effect.context<never>()) as Context.Context<any>;
        const sent = HttpClientRequest.get(`${refusedOrigin}/bot${token}/thing`).pipe(
          HttpClientRequest.setUrlParam("api_key", organization),
        );
        return yield* Send.send(context, client, sent, undefined, "/bot{token}/thing");
      }).pipe(Effect.provide(layer)),
    );
    expect(failureOf(exit)).toMatchObject({
      message: `Transport error (GET ${refusedOrigin}/bot{token}/thing)`,
    });
  });
});

test("fetch still sends a token that ends with a line break", async () => {
  const sent = request(`${origin}/ok`, `${token}\n`);
  const exit = await run(FetchHttpClient.layer, sent, (response) => response.text);
  expect(exit).toEqual(Exit.succeed("ok"));
  expect(received.authorization).toBe(`Bearer ${token}`);
});

test.each([
  ["a refused connection", () => refusedOrigin],
  ["a dropped body", () => `${origin}/dropped`],
])("Node prints %s left unhandled without the credentials", async (_, target) => {
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL("./fixtures/unhandled-send.ts", import.meta.url))],
    {
      env: {
        ...process.env,
        TARGET_URL: target(),
        FAKE_TOKEN: token,
        FAKE_ORGANIZATION: organization,
      },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  let printed = "";
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => (printed += chunk));
  const code = await new Promise((resolve) => child.on("close", resolve));
  expect(code).toBe(1);
  expect(printed).toContain("HttpClientError");
  expect(printed).toContain("<redacted>");
  expectNoCredentials(printed);
});

describe.each(clients.slice(0, 2))("Send.execute on the %s client", (_, layer) => {
  const execute = <A, E>(
    sent: HttpClientRequest.HttpClientRequest,
    read: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, E>,
  ) =>
    Effect.runPromiseExit(
      Effect.flatMap(HttpClient.HttpClient, (client) =>
        Effect.flatMap(Send.execute(client, sent), read),
      ).pipe(Effect.provide(layer)),
    );

  test("a refused connection fails without the credentials", async () => {
    const exit = await execute(request(refusedOrigin), (response) => response.text);
    expect(failureOf(exit)).toMatchObject({ reason: { _tag: "TransportError" } });
  });

  test("a dropped body fails without the credentials", async () => {
    const exit = await execute(request(`${origin}/dropped`), (response) => response.text);
    expect(failureOf(exit)).toMatchObject({ reason: { _tag: "DecodeError" } });
  });

  test("a token with a line break fails without the token", async () => {
    const exit = await execute(request(`${origin}/ok`, `${token}\nx`), (r) => r.text);
    expect(failureOf(exit)).toMatchObject({ reason: { _tag: "EncodeError" } });
  });
});
