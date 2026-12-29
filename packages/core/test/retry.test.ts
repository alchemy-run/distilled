import * as Clock from "effect/Clock";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as API from "../src/api.ts";
import * as Category from "../src/category.ts";
import {
  API_ERRORS,
  BadGateway,
  BadRequest,
  Conflict,
  Forbidden,
  GatewayTimeout,
  InternalServerError,
  Locked,
  NotFound,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
} from "../src/errors.ts";
import { restProtocol } from "../src/protocol-rest.ts";
import type { Protocol } from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import * as S from "../src/schema.ts";
import * as T from "../src/trait.ts";

// =============================================================================
// Fixtures
// =============================================================================

class TestRetry extends Retry.makeRetryService("RetryTest/Retry") {}
class OtherRetry extends Retry.makeRetryService("RetryTest/OtherRetry") {}

class UnknownTestError extends Schema.TaggedError<UnknownTestError>()("UnknownTestError", {
  message: Schema.String,
}) {}

const TestProtocol = restProtocol({
  credentials: Effect.succeed({}),
  baseUrl: () => "https://api.test",
  headers: () => ({}),
  unknownError: ({ message }) => new UnknownTestError({ message }),
  parseError: ({ body }) => new UnknownTestError({ message: String(body) }),
});

const Output = S.Struct({ ok: S.optional(S.Boolean) });

type Call = (input: Record<string, unknown>) => Effect.Effect<any, any, any>;

const operation = (method: "GET" | "POST", retry?: typeof TestRetry): Call =>
  API.make(() => ({
    input: S.Struct({}).pipe(T.Http({ method, uri: "/thing" })),
    output: Output,
    serviceErrors: API_ERRORS,
    protocol: TestProtocol,
    ...(retry ? { retry } : {}),
  })) as unknown as Call;

const getThing = operation("GET", TestRetry);
/** An operation whose model sets `distilled.retry#policy`. */
const getTuned = API.make(() => ({
  input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/thing" })),
  output: Output,
  serviceErrors: API_ERRORS,
  protocol: TestProtocol,
  retry: TestRetry,
  retryPolicy: { maxAttempts: 4, baseMs: 100 },
})) as unknown as Call;
const createThing = operation("POST", TestRetry);
const getThingWithoutRetry = operation("GET");

type Reply = Response | "transport";

/**
 * Fake HttpClient replying from `script` by attempt number (0-based) and
 * recording the TestClock time and headers of every attempt.
 */
const scripted = (script: (attempt: number) => Reply) => {
  const attempts: Array<{
    readonly at: number;
    readonly method: string;
    readonly headers: Record<string, string>;
  }> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.gen(function* () {
        const at = yield* Clock.currentTimeMillis;
        const reply = script(attempts.length);
        attempts.push({ at, method: request.method, headers: { ...request.headers } });
        if (reply === "transport") {
          return yield* Effect.fail(
            new HttpClientError.HttpClientError({
              reason: new HttpClientError.TransportError({ request, description: "reset" }),
            }),
          );
        }
        return HttpClientResponse.fromWeb(request, reply);
      }),
    ),
  );
  return { attempts, layer, times: () => attempts.map((a) => a.at) };
};

const status = (code: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify({ message: `status ${code}` }), { status: code, headers });
const ok = () => new Response(JSON.stringify({ ok: true }), { status: 200 });

/** Fail `n` times with `reply`, then succeed. */
const failTimes = (n: number, reply: () => Reply) => (attempt: number) =>
  attempt < n ? reply() : ok();

/**
 * Run `effect` under a TestClock, advancing virtual time far enough for any
 * finite retry sequence in these tests to complete.
 */
const runVirtual = <A, E>(effect: Effect.Effect<A, E, any>, layer: Layer.Layer<any>) =>
  Effect.runPromise(
    Effect.gen(function* () {
      const fiber = yield* Effect.forkChild(Effect.result(effect));
      yield* TestClock.adjust(Duration.hours(1));
      return yield* Fiber.join(fiber);
    }).pipe(Effect.provide(Layer.mergeAll(layer, TestClock.layer()))) as Effect.Effect<
      any,
      never,
      never
    >,
  );

const delays = (times: ReadonlyArray<number>) => times.slice(1).map((t, i) => t - times[i]!);

const withPolicy =
  (policy: Retry.Policy) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>) =>
    effect.pipe(Effect.provideService(TestRetry, policy));

const none: Retry.Options = { while: () => false };

beforeEach(() => {
  // Pin jitter to the middle of its range so delays are exact.
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  Retry.defaultBudget.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// The default ConfigProvider snapshots process.env on first use, so env
// overrides are supplied through an explicit provider.
const env = (vars: Record<string, string>) =>
  ConfigProvider.layer(ConfigProvider.fromEnv({ env: vars }));

// =============================================================================
// Error categories
// =============================================================================

const request = HttpClientRequest.get("https://api.test/thing");
const transportError = new HttpClientError.HttpClientError({
  reason: new HttpClientError.TransportError({ request }),
});
const decodeError = new HttpClientError.HttpClientError({
  reason: new HttpClientError.DecodeError({
    request,
    response: HttpClientResponse.fromWeb(request, new Response("x")),
  }),
});

class CategorizedNetworkError extends Schema.TaggedError<CategorizedNetworkError>()(
  "CategorizedNetworkError",
  { message: Schema.String },
).pipe(Category.withCategory(Category.NetworkError)) {}

class CategorizedTimeoutError extends Schema.TaggedError<CategorizedTimeoutError>()(
  "CategorizedTimeoutError",
  { message: Schema.String },
).pipe(Category.withCategory(Category.TimeoutError)) {}

class RetryableMarked extends Schema.TaggedError<RetryableMarked>()("RetryableMarked", {
  message: Schema.String,
}).pipe(Category.withRetryable()) {}

const transient = [
  new TooManyRequests({ message: "" }),
  new Locked({ message: "" }),
  new InternalServerError({ message: "" }),
  new BadGateway({ message: "" }),
  new ServiceUnavailable({ message: "" }),
  new GatewayTimeout({ message: "" }),
  new RetryableMarked({ message: "" }),
  new CategorizedNetworkError({ message: "" }),
  transportError,
];

// A category describes an error; only a mark retries it.
const permanent = [
  new CategorizedTimeoutError({ message: "" }),
  new BadRequest({ message: "" }),
  new Unauthorized({ message: "" }),
  new Forbidden({ message: "" }),
  new NotFound({ message: "" }),
  new Conflict({ message: "" }),
  new UnknownTestError({ message: "" }),
  decodeError,
  new Error("plain"),
  undefined,
];

const nameOf = (e: unknown) =>
  (e as { _tag?: string } | undefined)?._tag === "HttpClientError"
    ? `HttpClientError(${(e as HttpClientError.HttpClientError).reason._tag})`
    : ((e as { _tag?: string } | undefined)?._tag ?? String(e));

describe("retry predicates by error category", () => {
  const lastError = Effect.runSync(Ref.make<unknown>(undefined));
  const policies = {
    makeDefault: Retry.makeDefault(lastError),
    transientFactory: Retry.transientFactory(lastError),
    transientOptions: Retry.transientOptions,
    throttlingFactory: Retry.throttlingFactory(lastError),
    throttlingOptions: Retry.throttlingOptions,
  };

  for (const error of transient) {
    test(`default and transient policies retry ${nameOf(error)}`, () => {
      expect(policies.makeDefault.while!(error)).toBe(true);
      expect(policies.transientFactory.while!(error)).toBe(true);
      expect(policies.transientOptions.while!(error)).toBe(true);
    });
  }

  for (const error of permanent) {
    test(`no policy retries ${nameOf(error)}`, () => {
      for (const policy of Object.values(policies)) {
        expect(policy.while!(error)).toBe(false);
      }
    });
  }

  test("throttling policies retry only throttling errors", () => {
    for (const policy of [policies.throttlingFactory, policies.throttlingOptions]) {
      expect(policy.while!(new TooManyRequests({ message: "" }))).toBe(true);
      for (const error of transient.filter((e) => !(e instanceof TooManyRequests))) {
        expect(policy.while!(error)).toBe(false);
      }
    }
  });
});

// =============================================================================
// Default policy
// =============================================================================

describe("makeDefault schedule", () => {
  test("full jitter from 50ms, and gives up after 2 retries", async () => {
    const http = scripted(() => status(503));
    const result = await runVirtual(getThing({}), http.layer);
    expect(result._tag).toBe("Failure");
    expect(result.failure).toBeInstanceOf(ServiceUnavailable);
    expect(http.attempts).toHaveLength(3);
    // random 0.5 × 50ms × 2^n
    expect(delays(http.times())).toEqual([25, 50]);
  });

  test("each delay is a random fraction of the exponential delay", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const http = scripted(failTimes(2, () => status(503)));
    await runVirtual(getThing({}), http.layer);
    expect(delays(http.times())).toEqual([0, 0]);
  });

  test("succeeds as soon as a retry succeeds", async () => {
    const http = scripted(failTimes(2, () => status(503)));
    const result = await runVirtual(getThing({}), http.layer);
    expect(result).toMatchObject({ _tag: "Success", success: { ok: true } });
    expect(http.attempts).toHaveLength(3);
  });

  test("throttling errors back off from 1s", async () => {
    const http = scripted(failTimes(2, () => status(429)));
    await runVirtual(getThing({}), http.layer);
    expect(delays(http.times())).toEqual([500, 1000]);
  });

  test("retries wire-level transport failures", async () => {
    const http = scripted(failTimes(2, () => "transport"));
    const result = await runVirtual(getThing({}), http.layer);
    expect(result._tag).toBe("Success");
    expect(delays(http.times())).toEqual([25, 50]);
  });

  test("retries the statuses core's error classes mark: 500, 502, 503, 504, 408, 423", async () => {
    for (const code of [500, 502, 503, 504, 408, 423]) {
      Retry.defaultBudget.reset();
      const http = scripted(() => status(code));
      const result = await runVirtual(getThing({}), http.layer);
      expect(result._tag).toBe("Failure");
      expect(http.attempts).toHaveLength(3);
    }
  });

  test("does not retry non-transient failures", async () => {
    for (const code of [400, 401, 403, 404, 409, 422, 402]) {
      const http = scripted(() => status(code));
      const result = await runVirtual(getThing({}), http.layer);
      expect(result._tag).toBe("Failure");
      expect(http.attempts).toHaveLength(1);
    }
  });

  test("does not retry 501 or 505, which no retry can fix", async () => {
    for (const code of [501, 505]) {
      Retry.defaultBudget.reset();
      const http = scripted(() => status(code));
      const result = await runVirtual(getThing({}), http.layer);
      expect(result._tag).toBe("Failure");
      expect(result.failure).toBeInstanceOf(UnknownTestError);
      expect(http.attempts).toHaveLength(1);
    }
  });

  test("does not distinguish mutations from reads", async () => {
    const reads = scripted(failTimes(2, () => status(503)));
    const writes = scripted(failTimes(2, () => status(503)));
    await runVirtual(getThing({}), reads.layer);
    await runVirtual(createThing({}), writes.layer);
    expect(writes.attempts.map((a) => a.method)).toEqual(["POST", "POST", "POST"]);
    expect(writes.times()).toEqual(reads.times());
  });
});

describe("idempotency tokens", () => {
  const createWithKey = API.make(() => ({
    input: S.Struct({
      idempotencyKey: S.optional(S.String.pipe(T.Header("Idempotency-Key"), T.IdempotencyToken())),
    }).pipe(T.Http({ method: "POST", uri: "/orders" })),
    output: Output,
    serviceErrors: API_ERRORS,
    protocol: TestProtocol,
    retry: TestRetry,
  })) as unknown as Call;

  const keysOf = (http: ReturnType<typeof scripted>) =>
    http.attempts.map((a) => a.headers["idempotency-key"]);

  test("a create retried after 503 sends the same Idempotency-Key on every attempt", async () => {
    const http = scripted(failTimes(2, () => status(503)));
    const result = await runVirtual(createWithKey({}), http.layer);
    expect(result._tag).toBe("Success");
    expect(http.attempts).toHaveLength(3);
    const keys = keysOf(http);
    expect(keys[0]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(new Set(keys).size).toBe(1);
  });

  test("a create retried after a lost connection sends the same Idempotency-Key", async () => {
    const http = scripted(failTimes(2, () => "transport"));
    const result = await runVirtual(createWithKey({}), http.layer);
    expect(result._tag).toBe("Success");
    expect(http.attempts).toHaveLength(3);
    expect(new Set(keysOf(http)).size).toBe(1);
  });

  test("a caller-supplied key is sent unchanged on every attempt", async () => {
    const http = scripted(failTimes(1, () => status(500)));
    const result = await runVirtual(createWithKey({ idempotencyKey: "caller-key" }), http.layer);
    expect(result._tag).toBe("Success");
    expect(keysOf(http)).toEqual(["caller-key", "caller-key"]);
  });

  test("separate calls get different keys", async () => {
    const first = scripted(() => ok());
    const second = scripted(() => ok());
    await runVirtual(createWithKey({}), first.layer);
    await runVirtual(createWithKey({}), second.layer);
    expect(keysOf(first)[0]).toBeDefined();
    expect(keysOf(first)[0]).not.toBe(keysOf(second)[0]);
  });

  test("the caller's input object is left unchanged", async () => {
    const input: Record<string, unknown> = {};
    const http = scripted(() => ok());
    await runVirtual(createWithKey(input), http.layer);
    expect(input).toEqual({});
  });
});

describe("distilled.retry#policy override", () => {
  test("replaces the default policy's numbers", async () => {
    const http = scripted(() => status(503));
    await runVirtual(getTuned({}), http.layer);
    expect(http.attempts).toHaveLength(4);
    // random 0.5 × 100ms × 2^n
    expect(delays(http.times())).toEqual([50, 100, 200]);
  });

  test("keeps the default's other numbers", async () => {
    const http = scripted(failTimes(1, () => status(429)));
    await runVirtual(getTuned({}), http.layer);
    expect(delays(http.times())).toEqual([500]);
  });

  test("a caller's policy ignores it", async () => {
    const http = scripted(() => status(503));
    await runVirtual(getTuned({}).pipe(withPolicy(none)), http.layer);
    expect(http.attempts).toHaveLength(1);
  });
});

describe("stream request bodies", () => {
  const putBlob = API.make(() => ({
    input: S.Struct({ body: S.Unknown.pipe(T.HttpBody()) }).pipe(
      T.Http({ method: "PUT", uri: "/blob", bodyMediaType: "application/octet-stream" }),
    ),
    output: Output,
    serviceErrors: API_ERRORS,
    protocol: TestProtocol,
    retry: TestRetry,
  })) as unknown as Call;

  test("a call with a stream body is sent once: a stream cannot be sent again", async () => {
    const { attempts, layer } = scripted(failTimes(2, () => status(503)));
    const result = await runVirtual(putBlob({ body: Stream.make(new Uint8Array([1])) }), layer);
    expect(result._tag).toBe("Failure");
    expect(attempts).toHaveLength(1);
  });

  test("the same call with a bytes body is retried", async () => {
    const { attempts, layer } = scripted(failTimes(2, () => status(503)));
    const result = await runVirtual(putBlob({ body: new Uint8Array([1]) }), layer);
    expect(result._tag).toBe("Success");
    expect(attempts).toHaveLength(3);
  });
});

describe("retry budget", () => {
  test("a bucket starts with 100 tokens: 7 transient retries, then the call fails at once", async () => {
    const http = scripted(() => status(503));
    for (let i = 0; i < 4; i++) await runVirtual(getThing({}), http.layer);
    // 3 calls × 2 retries = 6 retries (84 tokens), then 1 retry (14 tokens), then none.
    expect(http.attempts).toHaveLength(4 + 7);
    expect(Retry.defaultBudget.tokens("api.test")).toBe(2);
    const more = scripted(() => status(503));
    await runVirtual(getThing({}), more.layer);
    expect(more.attempts).toHaveLength(1);
  });

  test("a throttling retry costs 5 tokens", async () => {
    const http = scripted(() => status(429));
    await runVirtual(getThing({}), http.layer);
    expect(Retry.defaultBudget.tokens("api.test")).toBe(90);
  });

  test("a successful response adds a token, up to 500", async () => {
    const http = scripted(() => status(503));
    await runVirtual(getThing({}), http.layer);
    expect(Retry.defaultBudget.tokens("api.test")).toBe(72);
    const success = scripted(() => ok());
    for (let i = 0; i < 3; i++) await runVirtual(getThing({}), success.layer);
    expect(Retry.defaultBudget.tokens("api.test")).toBe(75);
  });

  test("a retry that succeeds gets its cost back", async () => {
    const http = scripted(failTimes(1, () => status(503)));
    await runVirtual(getThing({}), http.layer);
    expect(Retry.defaultBudget.tokens("api.test")).toBe(100);
  });

  test("buckets are per host", async () => {
    const budget = Retry.makeBudget({ initial: 14 });
    expect(budget.withdraw("a.test", false)).toBe(14);
    expect(budget.withdraw("a.test", false)).toBeUndefined();
    expect(budget.withdraw("b.test", false)).toBe(14);
  });

  test("a call that sends without core send is not budgeted", async () => {
    // A protocol with its own `call` bypasses `send`: no host is
    // recorded and no success would refill a bucket.
    let attempts = 0;
    const RawProtocol: Protocol<ServiceUnavailable> = {
      encode: () => Effect.die("unused"),
      decode: () => Effect.die("unused"),
      call: () =>
        Effect.suspend(() => {
          attempts++;
          return Effect.fail(new ServiceUnavailable({ message: "" }));
        }),
    };
    const rawCall = API.make(() => ({
      input: S.Struct({}).pipe(T.Http({ method: "GET", uri: "/thing" })),
      output: Output,
      protocol: RawProtocol,
      retry: TestRetry,
    })) as unknown as Call;
    const budget = Retry.makeBudget({ initial: 0 });
    const policy: Retry.Options = {
      while: () => true,
      backoff: { baseMs: 0, factor: 1, capMs: 0, maxRetries: 2, budget },
    };
    await runVirtual(rawCall({}).pipe(withPolicy(policy)), Layer.empty as Layer.Layer<any>);
    expect(attempts).toBe(3);
  });

  test("a long-poll operation still backs off when the budget is empty", async () => {
    const budget = Retry.makeBudget({ initial: 0 });
    const policy = (longPoll: boolean): Retry.Options => ({
      while: () => true,
      backoff: { baseMs: 400, factor: 2, capMs: 1000, budget, longPoll },
    });
    const endedAt = async (longPoll: boolean) => {
      const http = scripted(() => status(503));
      const at = await runVirtual(
        Effect.flatMap(
          Effect.result(getThing({}).pipe(withPolicy(policy(longPoll)))),
          () => Clock.currentTimeMillis,
        ),
        http.layer,
      );
      expect(http.attempts).toHaveLength(1);
      return at.success;
    };
    expect(await endedAt(false)).toBe(0);
    // No full jitter and no jitterMs: the delay is the 400ms base.
    expect(await endedAt(true)).toBe(400);
  });

  test("a policy without a budget is not limited", async () => {
    const http = scripted(failTimes(10, () => status(503)));
    const result = await runVirtual(
      getThing({}).pipe(withPolicy(Retry.transientOptions)),
      http.layer,
    );
    expect(result._tag).toBe("Success");
    expect(http.attempts).toHaveLength(11);
  });

  test("a budget lives as long as the policy value that holds it", async () => {
    const policy: Retry.Options = {
      while: () => true,
      backoff: { baseMs: 0, factor: 1, capMs: 0, budget: Retry.makeBudget({ initial: 28 }) },
    };
    const http = scripted(() => status(503));
    // Two provides of one policy share its 28 tokens: 2 retries in total.
    await runVirtual(getThing({}).pipe(withPolicy(policy)), http.layer);
    await runVirtual(getThing({}).pipe(withPolicy(policy)), http.layer);
    expect(http.attempts).toHaveLength(3 + 1);
  });
});

describe("server retry hints", () => {
  test("Retry-After is the least the default policy waits", async () => {
    const http = scripted(failTimes(2, () => status(503, { "retry-after": "2" })));
    await runVirtual(getThing({}), http.layer);
    expect(delays(http.times())).toEqual([2000, 2000]);
  });

  test("a Retry-After shorter than the backoff does not shorten it", async () => {
    const http = scripted(failTimes(1, () => status(429, { "retry-after": "0" })));
    await runVirtual(getThing({}), http.layer);
    expect(delays(http.times())).toEqual([500]);
  });

  test("a Retry-After longer than the 20s backoff cap is honored in full", async () => {
    const http = scripted(failTimes(1, () => status(429, { "retry-after": "30" })));
    await runVirtual(getThing({}), http.layer);
    expect(delays(http.times())).toEqual([30_000]);
  });

  test("a Retry-After over the hint cap fails instead of retrying early", async () => {
    expect(Retry.DEFAULT_SERVER_RETRY_HINT_CAP_MS).toBe(60_000);
    const http = scripted(failTimes(1, () => status(429, { "retry-after": "600" })));
    const result = await runVirtual(getThing({}), http.layer);
    expect(result.failure).toBeInstanceOf(TooManyRequests);
    expect(http.attempts).toHaveLength(1);
  });

  /** Attempts of a call whose 429 asks for 2s, under `layer`'s hint cap. */
  const attemptsUnder = async <A>(layer: Layer.Layer<A>) => {
    const http = scripted(failTimes(1, () => status(429, { "retry-after": "2" })));
    await runVirtual(getThing({}), Layer.mergeAll(http.layer, layer));
    return http.attempts.length;
  };

  test("serverRetryHintCapLayer sets the cap", async () => {
    expect(await attemptsUnder(Retry.serverRetryHintCapLayer(1_500))).toBe(1);
    expect(await attemptsUnder(Retry.serverRetryHintCapLayer(2_500))).toBe(2);
  });

  test("DISTILLED_SERVER_RETRY_HINT_CAP_MS sets the cap", async () => {
    expect(await attemptsUnder(env({ DISTILLED_SERVER_RETRY_HINT_CAP_MS: "1500" }))).toBe(1);
    expect(await attemptsUnder(env({ DISTILLED_SERVER_RETRY_HINT_CAP_MS: "2500" }))).toBe(2);
  });

  test("an invalid DISTILLED_SERVER_RETRY_HINT_CAP_MS falls back to the default cap", async () => {
    for (const raw of ["-1", "soon", "Infinity", ""]) {
      expect(await attemptsUnder(env({ DISTILLED_SERVER_RETRY_HINT_CAP_MS: raw }))).toBe(2);
    }
  });

  test("DISTILLED_SERVER_RETRY_HINT_CAP_MS is truncated to whole milliseconds", async () => {
    expect(await attemptsUnder(env({ DISTILLED_SERVER_RETRY_HINT_CAP_MS: "1999.9" }))).toBe(1);
  });

  test("the layer cap wins over the environment cap", async () => {
    expect(
      await attemptsUnder(
        Layer.mergeAll(
          Retry.serverRetryHintCapLayer(1_000),
          env({ DISTILLED_SERVER_RETRY_HINT_CAP_MS: "2500" }),
        ),
      ),
    ).toBe(1);
  });

  test("an invalid layer cap falls back to the environment cap", async () => {
    expect(
      await attemptsUnder(
        Layer.mergeAll(
          Retry.serverRetryHintCapLayer(-1),
          env({ DISTILLED_SERVER_RETRY_HINT_CAP_MS: "2500" }),
        ),
      ),
    ).toBe(2);
  });

  test("factory policies honor hints; static Options policies cannot", async () => {
    const factory = scripted(failTimes(1, () => status(429, { "retry-after": "3" })));
    await runVirtual(getThing({}).pipe(withPolicy(Retry.throttlingFactory)), factory.layer);
    expect(delays(factory.times())).toEqual([3_000]);

    const options = scripted(failTimes(1, () => status(429, { "retry-after": "3" })));
    await runVirtual(getThing({}).pipe(withPolicy(Retry.throttlingOptions)), options.layer);
    expect(delays(options.times())).toEqual([1_025]);
  });
});

describe("bounded server hints (x-amz-retry-after, x-distilled-retry-after)", () => {
  const delayFor = async (code: number, headers: Record<string, string>) => {
    const http = scripted(failTimes(1, () => status(code, headers)));
    await runVirtual(getThing({}), http.layer);
    return delays(http.times());
  };

  for (const header of ["x-amz-retry-after", "x-distilled-retry-after"]) {
    test(`${header} within [t, t + 5s] is used as is`, async () => {
      // t = 25ms
      expect(await delayFor(503, { [header]: "3000" })).toEqual([3_000]);
    });

    test(`${header} below the backoff waits the backoff`, async () => {
      expect(await delayFor(503, { [header]: "10" })).toEqual([25]);
    });

    test(`${header} is clamped to the backoff plus 5s`, async () => {
      expect(await delayFor(503, { [header]: "60000" })).toEqual([5_025]);
    });

    test(`${header} that is not whole milliseconds is ignored`, async () => {
      for (const value of ["abc", "-5", "1.5", ""]) {
        expect(await delayFor(503, { [header]: value })).toEqual([25]);
      }
    });

    test(`${header} does not make an error retryable`, async () => {
      expect(await delayFor(400, { [header]: "3000" })).toEqual([]);
      expect(await delayFor(404, { [header]: "3000" })).toEqual([]);
    });
  }

  test("the larger of the two headers wins", async () => {
    expect(
      await delayFor(503, { "x-amz-retry-after": "1000", "x-distilled-retry-after": "2000" }),
    ).toEqual([2_000]);
  });

  test("Retry-After is ignored when a bounded hint is present", async () => {
    expect(await delayFor(429, { "retry-after": "30", "x-distilled-retry-after": "700" })).toEqual([
      700,
    ]);
    expect(await delayFor(429, { "retry-after": "600", "x-amz-retry-after": "700" })).toEqual([
      700,
    ]);
  });

  test("a hint applies only to the retry after the response that carried it", async () => {
    let n = 0;
    const http = scripted(() =>
      n++ === 0 ? status(503, { "x-distilled-retry-after": "3000" }) : n === 2 ? "transport" : ok(),
    );
    await runVirtual(getThing({}), http.layer);
    expect(delays(http.times())).toEqual([3_000, 50]);
  });
});

// =============================================================================
// Other built-in policies
// =============================================================================

describe("throttling and transient policies", () => {
  test("transient policies back off from 1s, cap at 5s, and keep retrying past 8 attempts", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    for (const policy of [Retry.transientFactory, Retry.transientOptions]) {
      const http = scripted(failTimes(10, () => status(503)));
      const result = await runVirtual(getThing({}).pipe(withPolicy(policy)), http.layer);
      expect(result._tag).toBe("Success");
      expect(delays(http.times())).toEqual([
        1000, 2000, 4000, 5000, 5000, 5000, 5000, 5000, 5000, 5000,
      ]);
    }
  });

  test("throttling policies do not retry server errors", async () => {
    const http = scripted(() => status(503));
    const result = await runVirtual(
      getThing({}).pipe(withPolicy(Retry.throttlingFactory)),
      http.layer,
    );
    expect(result.failure).toBeInstanceOf(ServiceUnavailable);
    expect(http.attempts).toHaveLength(1);
  });
});

describe("schedule helpers", () => {
  const delaysOf = async (schedule: Schedule.Schedule<unknown>, failures: number) => {
    const http = scripted(failTimes(failures, () => status(503)));
    await runVirtual(getThing({}).pipe(withPolicy({ while: () => true, schedule })), http.layer);
    return delays(http.times());
  };

  test("capped clamps each delay to the maximum", async () => {
    expect(
      await delaysOf(Schedule.exponential(1000, 3).pipe(Retry.capped(Duration.seconds(2))), 3),
    ).toEqual([1000, 2000, 2000]);
  });

  test("jittered adds Math.random() * 50ms", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.2);
    expect(await delaysOf(Schedule.spaced(100).pipe(Retry.jittered), 2)).toEqual([110, 110]);
  });
});

// =============================================================================
// Policy resolution from context
// =============================================================================

describe("retry policy resolution", () => {
  test("operations without a retry tag never retry", async () => {
    const http = scripted(() => status(503));
    await runVirtual(getThingWithoutRetry({}).pipe(withPolicy(Retry.transientOptions)), http.layer);
    expect(http.attempts).toHaveLength(1);
  });

  test("operations without a retry tag send once on 408, 429, 500 and a lost connection, even under a caller's policy", async () => {
    for (const reply of [
      () => status(408),
      () => status(429),
      () => status(500),
      () => "transport" as const,
    ]) {
      const http = scripted(reply);
      const result = await runVirtual(
        getThingWithoutRetry({}).pipe(withPolicy(Retry.transientOptions)),
        http.layer,
      );
      expect(result._tag).toBe("Failure");
      expect(http.attempts).toHaveLength(1);
    }
  });

  test("with no policy in context the default policy applies", async () => {
    const http = scripted(failTimes(1, () => status(503)));
    const result = await runVirtual(getThing({}), http.layer);
    expect(result._tag).toBe("Success");
    expect(http.attempts).toHaveLength(2);
  });

  test("a policy that never retries disables the default", async () => {
    const http = scripted(() => status(503));
    await runVirtual(getThing({}).pipe(withPolicy(none)), http.layer);
    expect(http.attempts).toHaveLength(1);
  });

  test("a policy without `while` disables retrying", async () => {
    const http = scripted(() => status(503));
    await runVirtual(getThing({}).pipe(withPolicy({ schedule: Schedule.recurs(5) })), http.layer);
    expect(http.attempts).toHaveLength(1);
  });

  test("a policy without a schedule retries immediately while its predicate holds", async () => {
    const http = scripted(failTimes(3, () => status(400)));
    const result = await runVirtual(
      getThing({}).pipe(withPolicy({ while: (e) => e instanceof BadRequest })),
      http.layer,
    );
    expect(result._tag).toBe("Success");
    expect(http.times()).toEqual([0, 0, 0, 0]);
  });

  test("a custom schedule bounds the attempts", async () => {
    const http = scripted(() => status(503));
    await runVirtual(
      getThing({}).pipe(withPolicy({ while: () => true, schedule: Schedule.recurs(2) })),
      http.layer,
    );
    expect(http.attempts).toHaveLength(3);
  });

  test("factory policies get a ref holding the latest failure", async () => {
    const seen: Array<unknown> = [];
    const factory: Retry.Factory = (lastError) => ({
      while: () => true,
      schedule: Schedule.recurs(2).pipe(
        Schedule.tap(() =>
          Effect.flatMap(Ref.get(lastError), (e) => Effect.sync(() => seen.push(e))),
        ),
      ),
    });
    let n = 0;
    const http = scripted(() => status([500, 502, 503][n++]!));
    const result = await runVirtual(getThing({}).pipe(withPolicy(factory)), http.layer);
    // One schedule step per retry decision, each seeing the failure it retries.
    expect(seen.map((e) => (e as { _tag: string })._tag)).toEqual([
      "InternalServerError",
      "BadGateway",
    ]);
    expect(result.failure).toBeInstanceOf(ServiceUnavailable);
  });

  test("an outer policy applies to every call beneath it", async () => {
    const http = scripted(() => status(503));
    await runVirtual(
      Effect.all([Effect.result(getThing({})), Effect.result(createThing({}))]).pipe(
        withPolicy(none),
      ),
      http.layer,
    );
    expect(http.attempts.map((a) => a.method)).toEqual(["GET", "POST"]);
  });

  test("an inner policy overrides the outer one for its own subtree only", async () => {
    const http = scripted(() => status(503));
    const inner = getThing({}).pipe(withPolicy(none));
    const sibling = createThing({});
    await runVirtual(
      Effect.all([Effect.result(inner), Effect.result(sibling)]).pipe(
        withPolicy({ while: () => true, schedule: Schedule.recurs(2) }),
      ),
      http.layer,
    );
    expect(http.attempts.map((a) => a.method)).toEqual(["GET", "POST", "POST", "POST"]);
  });

  test("a policy under another SDK's tag does not apply", async () => {
    const http = scripted(failTimes(1, () => status(503)));
    const result = await runVirtual(
      getThing({}).pipe(Effect.provideService(OtherRetry, none)),
      http.layer,
    );
    expect(result._tag).toBe("Success");
    expect(http.attempts).toHaveLength(2);
  });

  test("a policy installed as a layer applies like provideService", async () => {
    const http = scripted(() => status(503));
    await runVirtual(getThing({}), Layer.mergeAll(http.layer, Layer.succeed(TestRetry, none)));
    expect(http.attempts).toHaveLength(1);
  });
});
