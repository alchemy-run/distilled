/** Unit tests for @distilled.cloud/shopify hand-written runtime code. */

import { Query } from "@distilled.cloud/core/query";
import {
  Credentials,
  CredentialsFromEnv,
  CredentialsFromToken,
  DEFAULT_API_VERSION,
  GraphQLLive,
  GraphQLParseError,
  GraphQLTransportError,
  Retry,
  Shopify,
  ShopifyMaxCostExceeded,
  ShopifyThrottled,
  ShopifyUserError,
  check,
  graphqlUrl,
  parseShopifyCost,
  throttleRetrySeconds,
  unwrapUserErrors,
} from "@distilled.cloud/shopify";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import { describe, expect, test } from "vitest";

interface RecordedRequest {
  readonly url: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: {
    readonly query: string;
    readonly variables: Record<string, unknown>;
    readonly operationName: string;
  };
}

interface MockResponse {
  readonly status?: number;
  readonly headers?: Record<string, string>;
  readonly body: unknown;
}

const mockHttp = (...responses: MockResponse[]) => {
  const requests: RecordedRequest[] = [];
  const layer: Layer.Layer<HttpClient.HttpClient> = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => {
        const rawBody =
          request.body._tag === "Uint8Array"
            ? new TextDecoder().decode(request.body.body)
            : typeof request.body === "object" && "body" in request.body
              ? String((request.body as { body: unknown }).body)
              : "";
        requests.push({
          url: request.url,
          method: request.method,
          headers: Object.fromEntries(Object.entries(request.headers)),
          body: JSON.parse(rawBody),
        });
        const next = responses[Math.min(requests.length, responses.length) - 1]!;
        const bodyText = typeof next.body === "string" ? next.body : JSON.stringify(next.body);
        return HttpClientResponse.fromWeb(
          request,
          new Response(bodyText, {
            status: next.status ?? 200,
            headers: {
              "content-type": "application/json",
              ...next.headers,
            },
          }),
        );
      }),
    ),
  );
  return { layer, requests };
};

const defaultCreds = CredentialsFromToken({
  shop: "example-store",
  accessToken: Redacted.make("shpat_test_placeholder_token"),
});

// Compile-time check: GraphQLLive requires Credentials | HttpClient (not never).
const makeLive = (http: Layer.Layer<HttpClient.HttpClient>) =>
  GraphQLLive.pipe(Layer.provide(http), Layer.provide(defaultCreds));

const runWith = <A, E>(
  effect: Effect.Effect<A, E, import("@distilled.cloud/shopify").GqlTransport>,
  http: Layer.Layer<HttpClient.HttpClient>,
) => Effect.runPromise(effect.pipe(Effect.provide(makeLive(http))));

const failWith = async <A, E>(
  effect: Effect.Effect<A, E, import("@distilled.cloud/shopify").GqlTransport>,
  http: Layer.Layer<HttpClient.HttpClient>,
): Promise<E> => {
  const exit = await Effect.runPromiseExit(effect.pipe(Effect.provide(makeLive(http))));
  if (Exit.isSuccess(exit)) throw new Error("expected failure");
  const err = exit.cause.reasons.find((r) => r._tag === "Fail");
  if (!err || err._tag !== "Fail") {
    throw new Error(`expected typed Fail, got ${exit.cause}`);
  }
  return err.error as E;
};

describe("credentials", () => {
  test("check validates and normalizes shop, apiBaseUrl, apiVersion, and token", async () => {
    const bare = await Effect.runPromise(
      check({ shop: "example-store", accessToken: Redacted.make(" shpat_123 ") }),
    );
    expect(bare.shop).toBe("example-store.myshopify.com");
    expect(bare.apiBaseUrl).toBe("https://example-store.myshopify.com");
    expect(bare.apiVersion).toBe(DEFAULT_API_VERSION);
    expect(Redacted.value(bare.accessToken)).toBe("shpat_123");
    expect(graphqlUrl(bare)).toBe(
      "https://example-store.myshopify.com/admin/api/2026-10/graphql.json",
    );

    const upper = await Effect.runPromise(
      check({
        shop: "  EXAMPLE-Store.myshopify.com. ",
        apiVersion: "unstable",
        accessToken: Redacted.make("shpat_456"),
      }),
    );
    expect(upper.shop).toBe("example-store.myshopify.com");
    expect(upper.apiVersion).toBe("unstable");

    const localOrigin = await Effect.runPromise(
      check({
        apiBaseUrl: "http://127.0.0.1:8787/",
        accessToken: Redacted.make("shpat_789"),
      }),
    );
    expect(localOrigin.apiBaseUrl).toBe("http://127.0.0.1:8787");
    expect(graphqlUrl(localOrigin)).toBe("http://127.0.0.1:8787/admin/api/2026-10/graphql.json");

    // Reject invalid shops, non-quarterly API versions, paths in apiBaseUrl, empty tokens, missing target.
    for (const bad of [
      { shop: "", accessToken: Redacted.make("shpat_a") },
      { shop: "https://example-store.myshopify.com", accessToken: Redacted.make("shpat_a") },
      { shop: "example-store.example.com", accessToken: Redacted.make("shpat_a") },
      { shop: "-bad.myshopify.com", accessToken: Redacted.make("shpat_a") },
      { shop: "example-store", apiVersion: "2026-02", accessToken: Redacted.make("shpat_a") },
      { shop: "example-store", apiVersion: "v2", accessToken: Redacted.make("shpat_a") },
      {
        apiBaseUrl: "https://example-store.myshopify.com/admin/api/2026-10",
        accessToken: Redacted.make("shpat_a"),
      },
      { apiBaseUrl: "ftp://example.com", accessToken: Redacted.make("shpat_a") },
      { apiBaseUrl: "https://user:pass@example.com", accessToken: Redacted.make("shpat_a") },
      { shop: "example-store", accessToken: Redacted.make("   ") },
      { accessToken: Redacted.make("shpat_a") },
    ]) {
      const res = await Effect.runPromise(Effect.result(check(bad)));
      expect(Result.isFailure(res), `expected rejection for ${JSON.stringify(bad)}`).toBe(true);
    }
  });

  test("CredentialsFromEnv reads SHOPIFY_ACCESS_TOKEN, SHOPIFY_SHOP, and optional version", async () => {
    const provider = ConfigProvider.fromUnknown({
      SHOPIFY_ACCESS_TOKEN: "shpat_env_placeholder",
      SHOPIFY_SHOP: "my-demo-shop.myshopify.com",
      SHOPIFY_API_VERSION: "2026-10",
    });
    const config = await Effect.runPromise(
      Effect.gen(function* () {
        const resolve = yield* Credentials;
        return yield* resolve;
      }).pipe(Effect.provide(CredentialsFromEnv), Effect.provide(ConfigProvider.layer(provider))),
    );
    expect(config.shop).toBe("my-demo-shop.myshopify.com");
    expect(config.apiBaseUrl).toBe("https://my-demo-shop.myshopify.com");
    expect(config.apiVersion).toBe("2026-10");
    expect(Redacted.value(config.accessToken)).toBe("shpat_env_placeholder");

    const missing = await Effect.runPromise(
      Effect.result(
        Effect.void.pipe(
          Effect.provide(CredentialsFromEnv),
          Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({}))),
        ),
      ),
    );
    expect(Result.isFailure(missing)).toBe(true);
  });
});

describe("cost and user-errors helpers", () => {
  test("parseShopifyCost and throttleRetrySeconds compute ms-rounded refill delay", () => {
    const cost = parseShopifyCost({
      cost: {
        requestedQueryCost: 150,
        actualQueryCost: null,
        throttleStatus: {
          maximumAvailable: 1000,
          currentlyAvailable: 25,
          restoreRate: 50,
        },
      },
    });
    expect(throttleRetrySeconds(cost)).toBe(2.5);
    expect(
      throttleRetrySeconds({
        requestedQueryCost: 1,
        throttleStatus: { maximumAvailable: 1000, currentlyAvailable: 0, restoreRate: 3 },
      }),
    ).toBe(0.334);
    expect(
      throttleRetrySeconds({
        requestedQueryCost: 10,
        throttleStatus: { maximumAvailable: 1000, currentlyAvailable: 50, restoreRate: 50 },
      }),
    ).toBe(0);
    // Impossible to satisfy by waiting when requested cost exceeds bucket capacity.
    expect(
      throttleRetrySeconds({
        requestedQueryCost: 1500,
        throttleStatus: { maximumAvailable: 1000, currentlyAvailable: 0, restoreRate: 50 },
      }),
    ).toBeUndefined();
    expect(parseShopifyCost({})).toBeUndefined();
    expect(throttleRetrySeconds(undefined)).toBeUndefined();
  });

  test("unwrapUserErrors supports direct and pipeable calls and never dies on malformed payloads", async () => {
    const okDirect = await Effect.runPromise(
      unwrapUserErrors("webhookSubscriptionCreate", { id: "1", userErrors: [] }),
    );
    expect(okDirect.id).toBe("1");

    const okPiped = await Effect.runPromise(
      Effect.succeed({ id: "2", userErrors: [] }).pipe(
        Effect.flatMap(unwrapUserErrors("webhookSubscriptionCreate")),
      ),
    );
    expect(okPiped.id).toBe("2");

    const userErr = await Effect.runPromise(
      Effect.flip(
        unwrapUserErrors("metafieldDefinitionCreate", {
          userErrors: [{ field: ["definition", "key"], code: "TAKEN", message: "Key is taken" }],
        }),
      ),
    );
    expect(userErr).toBeInstanceOf(ShopifyUserError);
    expect(userErr.message).toContain("[TAKEN]");
    expect(userErr.message).toContain("definition.key");

    // Null payload, null userErrors, and malformed entries fail with typed GraphQLParseError (never Die).
    for (const malformed of [
      null,
      { userErrors: null } as unknown as { userErrors: [] },
      { userErrors: [{ field: 123, message: null }] } as unknown as { userErrors: [] },
    ]) {
      const exit = await Effect.runPromiseExit(unwrapUserErrors("metaobjectUpsert", malformed));
      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        const fail = exit.cause.reasons.find((r) => r._tag === "Fail");
        expect(fail?._tag).toBe("Fail");
        if (fail && fail._tag === "Fail") {
          expect(fail.error).toBeInstanceOf(GraphQLParseError);
        }
      }
    }
  });
});

describe("transport, throttling, redirects, malformed envelopes, and retry policy", () => {
  const listOne = Query.fn(() =>
    Shopify.webhookSubscriptions({ first: 1 }).pipe(Query.map((sub) => sub.id)),
  );

  test("posts to per-shop URL with X-Shopify-Access-Token and Accept headers", async () => {
    const { layer: http, requests } = mockHttp({
      body: {
        data: {
          webhookSubscriptions: {
            edges: [{ node: { id: "gid://shopify/WebhookSubscription/1" } }],
          },
        },
      },
    });
    const ids = await runWith(listOne(), http);
    expect(ids).toEqual(["gid://shopify/WebhookSubscription/1"]);
    expect(requests).toHaveLength(1);
    expect(requests[0]!.url).toBe(
      "https://example-store.myshopify.com/admin/api/2026-10/graphql.json",
    );
    expect(requests[0]!.headers["x-shopify-access-token"]).toBe("shpat_test_placeholder_token");
  });

  test("handles code-less Throttled, preserves explicit MAX_COST_EXCEEDED, and parses HTTP-date Retry-After", async () => {
    // Code-less "Throttled" normalizes to THROTTLED and computes refill retryAfter when header is absent.
    const throttledNoCode = mockHttp({
      status: 200,
      body: {
        errors: [{ message: "Throttled" }],
        extensions: {
          cost: {
            requestedQueryCost: 100,
            actualQueryCost: null,
            throttleStatus: { maximumAvailable: 1000, currentlyAvailable: 0, restoreRate: 50 },
          },
        },
      },
    });
    const tErr = await failWith(listOne().pipe(Retry.none), throttledNoCode.layer);
    expect(tErr).toBeInstanceOf(ShopifyThrottled);
    expect((tErr as ShopifyThrottled).retryAfter).toBe(2);
    expect((tErr as ShopifyThrottled).extensions).toMatchObject({
      cost: { requestedQueryCost: 100 },
    });

    // Explicit MAX_COST_EXCEEDED is NOT overridden even if message is "Throttled", and numeric cost is preserved.
    const maxCost = mockHttp({
      status: 200,
      body: {
        errors: [
          {
            message: "Throttled",
            extensions: { code: "MAX_COST_EXCEEDED", cost: 1245, maxCost: 1000 },
          },
        ],
        extensions: {
          cost: {
            requestedQueryCost: 1245,
            actualQueryCost: null,
            throttleStatus: { maximumAvailable: 1000, currentlyAvailable: 1000, restoreRate: 50 },
          },
        },
      },
    });
    const mErr = await failWith(listOne().pipe(Retry.none), maxCost.layer);
    expect(mErr).toBeInstanceOf(ShopifyMaxCostExceeded);
    expect((mErr as ShopifyMaxCostExceeded).extensions).toMatchObject({ cost: 1245 });

    // Future HTTP-date Retry-After wins over throttleStatus computation.
    const futureDate = new Date(Date.now() + 90_000).toUTCString();
    const httpDate = mockHttp({
      status: 429,
      headers: { "retry-after": futureDate },
      body: {
        errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }],
        extensions: {
          cost: {
            requestedQueryCost: 25,
            actualQueryCost: null,
            throttleStatus: { maximumAvailable: 1000, currentlyAvailable: 0, restoreRate: 50 },
          },
        },
      },
    });
    const dErr = await failWith(listOne().pipe(Retry.none), httpDate.layer);
    expect(dErr).toBeInstanceOf(ShopifyThrottled);
    expect((dErr as ShopifyThrottled).retryAfter).toBeGreaterThan(80);
  });

  test("handles HTTP 401 string errors, 429 empty body, 502 non-JSON, network errors, and malformed errors: [null] without dying", async () => {
    const r401 = mockHttp({
      status: 401,
      body: {
        errors: "[API] Invalid API key or access token (unrecognized login or wrong password)",
      },
    });
    const err401 = await failWith(listOne().pipe(Retry.none), r401.layer);
    expect(err401).toBeInstanceOf(GraphQLTransportError);
    expect(err401).toMatchObject({ status: 401 });
    expect((err401 as GraphQLTransportError).message).toContain("Invalid API key or access token");

    const r429 = mockHttp({ status: 429, headers: { "retry-after": "3.5" }, body: {} });
    const err429 = await failWith(listOne().pipe(Retry.none), r429.layer);
    expect(err429).toBeInstanceOf(GraphQLTransportError);
    expect(err429).toMatchObject({ status: 429, retryAfter: 3.5 });

    const r502 = mockHttp({ status: 502, body: "<html>bad gateway</html>" });
    const err502 = await failWith(listOne().pipe(Retry.none), r502.layer);
    expect(err502).toBeInstanceOf(GraphQLTransportError);
    expect(err502).toMatchObject({ status: 502 });

    const malformed = mockHttp({
      status: 200,
      body: { data: null, errors: [null] },
    });
    const malformedErr = await failWith(listOne().pipe(Retry.none), malformed.layer);
    expect(malformedErr._tag).toBe("UnknownGraphQLError");

    const networkFail: Layer.Layer<HttpClient.HttpClient> = Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.fail(
          new HttpClientError.HttpClientError({
            reason: new HttpClientError.TransportError({ request, cause: new Error("ECONNRESET") }),
          }),
        ),
      ),
    );
    const netErr = await failWith(listOne().pipe(Retry.none), networkFail);
    expect(netErr).toBeInstanceOf(GraphQLTransportError);

    // Throwing toJSON on a JSON scalar fails with GraphQLTransportError instead of Die.
    const badJson = {
      toJSON() {
        throw new Error("circular");
      },
    };
    const upsertBad = Query.fn(() =>
      Shopify.metaobjectUpsert({
        handle: { type: "color_swatch", handle: "x" },
        values: badJson,
      }).pipe(Query.map((p) => p.userErrors.pipe(Query.map((e) => e.message)))),
    );
    const encErr = await failWith(upsertBad(), mockHttp({ body: {} }).layer);
    expect(encErr).toBeInstanceOf(GraphQLTransportError);
    expect((encErr as GraphQLTransportError).message).toContain("encode");
  });

  test("mutations never replay on Retry.policy or HTTP 307/308 redirects; queries obey Retry", async () => {
    const throttledBody = {
      errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }],
      extensions: {
        cost: {
          requestedQueryCost: 5,
          actualQueryCost: null,
          throttleStatus: { maximumAvailable: 1000, currentlyAvailable: 0, restoreRate: 50 },
        },
      },
    };
    const okBody = {
      data: {
        webhookSubscriptions: {
          edges: [{ node: { id: "gid://shopify/WebhookSubscription/42" } }],
        },
      },
    };

    // Custom query Retry.policy retries and succeeds.
    const retried = mockHttp({ body: throttledBody }, { body: okBody });
    const ids = await runWith(
      listOne().pipe(
        Retry.policy({
          while: (e) => (e as { _tag?: string })._tag === "ShopifyThrottled",
          backoff: { baseMs: 1, factor: 1, capMs: 5, maxRetries: 2 },
        }),
      ),
      retried.layer,
    );
    expect(ids).toEqual(["gid://shopify/WebhookSubscription/42"]);
    expect(retried.requests).toHaveLength(2);

    // Retry.none stops after 1 attempt.
    const disabled = mockHttp({ body: throttledBody }, { body: okBody });
    const noRetryErr = await failWith(listOne().pipe(Retry.none), disabled.layer);
    expect(noRetryErr).toBeInstanceOf(ShopifyThrottled);
    expect(disabled.requests).toHaveLength(1);

    // Mutation is NEVER retried even when Retry.policy says while: () => true.
    const mutationHttp = mockHttp(
      { body: throttledBody },
      {
        body: {
          data: { webhookSubscriptionCreate: { webhookSubscription: null, userErrors: [] } },
        },
      },
    );
    const createWebhook = Query.fn(() =>
      Shopify.webhookSubscriptionCreate({
        topic: "PRODUCTS_CREATE",
        webhookSubscription: { uri: "https://example.com/hook", includeFields: ["id"] },
      }).pipe(Query.map((p) => p.userErrors.pipe(Query.map((e) => e.message)))),
    );
    const mutErr = await failWith(
      createWebhook().pipe(
        Retry.policy({
          while: () => true,
          backoff: { baseMs: 1, factor: 1, capMs: 5, maxRetries: 3 },
        }),
      ),
      mutationHttp.layer,
    );
    expect(mutErr).toBeInstanceOf(ShopifyThrottled);
    expect(mutationHttp.requests).toHaveLength(1);

    // Mutation HTTP 307 redirect is NOT followed (oneShot: true) and fails with GraphQLTransportError.
    const redirectHttp = mockHttp(
      {
        status: 307,
        headers: { location: "https://example-store.myshopify.com/admin/api/2026-10/graphql.json" },
        body: "",
      },
      {
        body: {
          data: { webhookSubscriptionCreate: { webhookSubscription: null, userErrors: [] } },
        },
      },
    );
    const redirErr = await failWith(createWebhook().pipe(Retry.none), redirectHttp.layer);
    expect(redirErr).toBeInstanceOf(GraphQLTransportError);
    expect(redirErr).toMatchObject({ status: 307 });
    expect(redirectHttp.requests).toHaveLength(1);
  });
});
