import * as API from "@distilled.cloud/core/api";
import * as Category from "@distilled.cloud/core/category";
import * as S from "@distilled.cloud/core/schema";
import * as T from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { expect, expectTypeOf, test } from "vitest";
import { fromApiKey, fromSessionAccessToken, type SessionCredentials } from "../src/credentials.ts";
import { InstaboxServiceErrors } from "../src/errors.ts";
import {
  InstaboxProtocol,
  InstaboxPublicProtocol,
  InstaboxSessionProtocol,
} from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import { execSse } from "../src/traits.ts";

const decoy = "fixture-only-secret";
const creds = fromApiKey({ apiKey: Redacted.make(decoy) });
const input = S.Struct({}).pipe(T.Http({ method: "GET", uri: "/v1/fixture" }));
const output = S.Struct({ ok: S.Boolean });

const operation = API.make(() => ({
  input,
  output,
  errors: [],
  serviceErrors: InstaboxServiceErrors,
  protocol: InstaboxProtocol,
  retry: Retry.Retry,
}));

const stream = API.makeStreaming(() => ({
  input,
  output: S.Struct({ items: S.Array(S.Struct({ event: S.String, data: S.Unknown })) }),
  errors: [],
  serviceErrors: InstaboxServiceErrors,
  protocol: InstaboxProtocol,
  framing: execSse,
  retry: Retry.Retry,
}));

const reply = (code: string, retryable: boolean, status: number) =>
  Response.json(
    { error: { code, retryable, requestId: "request-fixture", operationId: null, message: decoy } },
    { status, headers: { "retry-after": "0" } },
  );

const client = (...responses: Response[]) => {
  const seen: { url: string; key: string | undefined }[] = [];
  const layer = Layer.mergeAll(
    creds,
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => {
          seen.push({ url: request.url, key: request.headers["x-api-key"] });
          return HttpClientResponse.fromWeb(
            request,
            responses[seen.length - 1] ?? Response.json({ ok: true }),
          );
        }),
      ),
    ),
  );
  return { seen, layer };
};

test.each([429, 503])("does not replay an explicitly nonretryable %s failure", async (status) => {
  const { layer, seen } = client(reply("host_unavailable", false, status));
  const e = await Effect.runPromise(Effect.flip(operation({}).pipe(Effect.provide(layer))));
  expect(e).toMatchObject({
    _tag: "InstaboxRequestRejected",
    status,
    retryable: false,
    requestId: "request-fixture",
    operationId: null,
  });
  expect(Category.isTransientError(e)).toBe(false);
  expect(String(e)).not.toContain(decoy);
  expect(JSON.stringify(e)).not.toContain(decoy);
  expect(seen).toHaveLength(1);
});

test("retries the documented conditional conflict through Core, carrying the caller's key", async () => {
  const { layer, seen } = client(
    reply("operation_conflict", true, 409),
    Response.json({ ok: true }),
  );
  expect(await Effect.runPromise(operation({}).pipe(Effect.provide(layer)))).toEqual({ ok: true });
  expect(seen).toHaveLength(2);
  expect(seen.every((x) => x.key === decoy && x.url === "https://api.instabox.sh/v1/fixture")).toBe(
    true,
  );
});

test("does not infer a retry from a different conflict code", async () => {
  const { layer, seen } = client(reply("idempotency_conflict", true, 409));
  const error = await Effect.runPromise(Effect.flip(operation({}).pipe(Effect.provide(layer))));
  expect(error._tag).toBe("Conflict");
  expect(seen).toHaveLength(1);
});

test("retains status-based errors when the explicit flag is not present", async () => {
  const { layer } = client(
    Response.json({ error: { code: "not_found", message: "missing" } }, { status: 404 }),
  );
  const error = await Effect.runPromise(Effect.flip(operation({}).pipe(Effect.provide(layer))));
  expect(error).toMatchObject({ _tag: "NotFound", message: "missing" });
});

test("drops the API key on a cross-origin redirect using Core Send", async () => {
  const { layer, seen } = client(
    new Response(null, {
      status: 302,
      headers: { location: "https://other.example.test/fixture" },
    }),
    Response.json({ ok: true }),
  );
  expect(await Effect.runPromise(operation({}).pipe(Effect.provide(layer)))).toEqual({ ok: true });
  expect(seen.map((x) => x.key)).toEqual([decoy, undefined]);
});

test.each([
  { data: `event: error\ndata: ${decoy}\n\n`, tag: "UnknownInstaboxError" },
  { data: `event: stdout\ndata: ${decoy}\n\n`, tag: "InstaboxParseError" },
])("fails a malformed stream event without exposing its raw data", async ({ data, tag }) => {
  const { layer } = client(
    new Response(data, { headers: { "content-type": "text/event-stream" } }),
  );
  const e = await Effect.runPromise(
    Effect.flip(Stream.runCollect(stream({})).pipe(Effect.provide(layer))),
  );
  expect(e._tag).toBe(tag);
  expect(JSON.stringify(e)).not.toContain(decoy);
  expect(String(e)).not.toContain(decoy);
});

const sessionLayer = fromSessionAccessToken({ accessToken: Redacted.make(decoy) });
const sessionOperation = API.make(() => ({
  input: S.Struct({ content: S.String }).pipe(
    T.Http({ method: "POST", uri: "/v1/session-fixture" }),
  ),
  output,
  errors: [],
  serviceErrors: InstaboxServiceErrors,
  protocol: InstaboxSessionProtocol,
  retry: Retry.Retry,
}));
const publicOperation = API.make(() => ({
  input,
  output,
  errors: [],
  serviceErrors: InstaboxServiceErrors,
  protocol: InstaboxPublicProtocol,
  retry: Retry.Retry,
}));

test("explicit common, session-only and public profiles send only their own authentication", async () => {
  const seen: Array<{ key?: string; bearer?: string }> = [];
  const mock = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => {
        seen.push({ key: request.headers["x-api-key"], bearer: request.headers.authorization });
        return HttpClientResponse.fromWeb(request, Response.json({ ok: true }));
      }),
    ),
  );
  const session = sessionOperation({ content: "fixture" });
  const suppliedKeyOnly = session.pipe(Effect.provide(Layer.mergeAll(mock, creds)));
  expectTypeOf<Effect.Services<typeof suppliedKeyOnly>>().toEqualTypeOf<SessionCredentials>();
  const sessionRequirement: Effect.Effect<
    unknown,
    unknown,
    SessionCredentials | HttpClient.HttpClient
  > = session;
  await Effect.runPromise(
    sessionRequirement.pipe(Effect.provide(Layer.mergeAll(mock, sessionLayer))),
  );
  await Effect.runPromise(operation({}).pipe(Effect.provide(Layer.mergeAll(mock, sessionLayer))));
  await Effect.runPromise(operation({}).pipe(Effect.provide(Layer.mergeAll(mock, creds))));
  await Effect.runPromise(publicOperation({}).pipe(Effect.provide(mock)));
  await Effect.runPromise(
    publicOperation({}).pipe(Effect.provide(Layer.mergeAll(mock, sessionLayer))),
  );
  expect(seen).toEqual([
    { key: undefined, bearer: `Bearer ${decoy}` },
    { key: undefined, bearer: `Bearer ${decoy}` },
    { key: decoy, bearer: undefined },
    { key: undefined, bearer: undefined },
    { key: undefined, bearer: undefined },
  ]);
});

test.each([307, 308])(
  "refuses a session redirect and releases the unread body (%s)",
  async (status) => {
    let calls = 0;
    let pulls = 0;
    let canceled = 0;
    const mock = Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => {
          calls++;
          const body = new ReadableStream<Uint8Array>(
            {
              pull: () => {
                pulls++;
              },
              cancel: () => {
                canceled++;
              },
            },
            { highWaterMark: 0 },
          );
          return HttpClientResponse.fromWeb(
            request,
            new Response(body, {
              status,
              headers: { location: `https://other.example.test/${decoy}` },
            }),
          );
        }),
      ),
    );
    const e = await Effect.runPromise(
      Effect.flip(
        sessionOperation({ content: decoy }).pipe(
          Retry.none,
          Effect.provide(Layer.mergeAll(mock, sessionLayer)),
        ),
      ),
    );
    expect(e).toMatchObject({ _tag: "HttpClientError", reason: { _tag: "StatusCodeError" } });
    expect(calls).toBe(1);
    expect(pulls).toBe(0);
    expect(canceled).toBe(1);
    expect(String(e)).not.toContain(decoy);
    expect(JSON.stringify(e)).not.toContain(decoy);
  },
);

test("native fetch omits cookies for session and public calls, preserving other caller options", async () => {
  const seen: Array<{
    redirect?: RequestRedirect;
    credentials?: RequestCredentials;
    auth: string | null;
  }> = [];
  const fetch: typeof globalThis.fetch = async (_url, init) => {
    seen.push({
      redirect: init?.redirect,
      credentials: init?.credentials,
      auth: new Headers(init?.headers).get("authorization"),
    });
    expect(init?.cache).toBe("no-store");
    return Response.json({ ok: true });
  };
  await Effect.runPromise(
    sessionOperation({ content: "fixture" }).pipe(
      Effect.provideService(FetchHttpClient.Fetch, fetch),
      Effect.provideService(FetchHttpClient.RequestInit, {
        redirect: "follow",
        credentials: "include",
        cache: "no-store",
      }),
      Effect.provide(Layer.mergeAll(FetchHttpClient.layer, sessionLayer)),
    ),
  );
  await Effect.runPromise(
    publicOperation({}).pipe(
      Effect.provideService(FetchHttpClient.Fetch, fetch),
      Effect.provideService(FetchHttpClient.RequestInit, {
        redirect: "follow",
        credentials: "include",
        cache: "no-store",
      }),
      Effect.provide(Layer.mergeAll(FetchHttpClient.layer, sessionLayer)),
    ),
  );
  expect(seen).toEqual([
    { redirect: "error", credentials: "omit", auth: `Bearer ${decoy}` },
    { redirect: "follow", credentials: "omit", auth: null },
  ]);
});

test.each([
  { status: 401, tag: "Unauthorized" },
  { status: 409, tag: "Conflict" },
  { status: 429, tag: "TooManyRequests" },
  { status: 503, tag: "ServiceUnavailable" },
])(
  "keeps session status category and hides untrusted error metadata ($status)",
  async ({ status, tag }) => {
    const raw = { error: { code: decoy, message: decoy, requestId: decoy, operationId: decoy } };
    const mock = Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.succeed(
          HttpClientResponse.fromWeb(
            request,
            Response.json(raw, { status, headers: { "x-fixture": decoy, "retry-after": "2" } }),
          ),
        ),
      ),
    );
    const e = await Effect.runPromise(
      Effect.flip(
        sessionOperation({ content: decoy }).pipe(
          Retry.none,
          Effect.provide(Layer.mergeAll(mock, sessionLayer)),
        ),
      ),
    );
    expect(e._tag).toBe(tag);
    expect(String(e)).not.toContain(decoy);
    expect(JSON.stringify(e)).not.toContain(decoy);
    expect("body" in e && Redacted.isRedacted(e.body) && Redacted.value(e.body)).toEqual(raw);
    expect(Category.isTransientError(e)).toBe(status === 429 || status === 503);
  },
);

test("a session transport failure must not expose arbitrary native cause text", async () => {
  const mock = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.fail(
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.TransportError({
            request,
            cause: new Error(decoy),
            description: decoy,
          }),
        }),
      ),
    ),
  );
  const e = await Effect.runPromise(
    Effect.flip(
      sessionOperation({ content: decoy }).pipe(
        Retry.none,
        Effect.provide(Layer.mergeAll(mock, sessionLayer)),
      ),
    ),
  );
  expect(e).toMatchObject({ _tag: "HttpClientError", reason: { _tag: "TransportError" } });
  expect(String(e)).not.toContain(decoy);
  expect(JSON.stringify(e)).not.toContain(decoy);
});
