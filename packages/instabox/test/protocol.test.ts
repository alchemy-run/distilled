import * as API from "@distilled.cloud/core/api";
import * as Category from "@distilled.cloud/core/category";
import * as S from "@distilled.cloud/core/schema";
import * as T from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { fromApiKey } from "../src/credentials.ts";
import { InstaboxServiceErrors } from "../src/errors.ts";
import { InstaboxProtocol } from "../src/protocol.ts";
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
