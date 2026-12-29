import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { expect, test } from "vitest";
import * as Docker from "../src/index.ts";

const endpoint = "https://engine.example.test/proxy/docker";

const daemon = (report: unknown, status = 200) => {
  const requests: Array<{ url: string; authorization: string | undefined }> = [];
  const client = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request, url) => {
      requests.push({ url: url.href, authorization: request.headers.authorization });
      return Effect.succeed(
        HttpClientResponse.fromWeb(
          request,
          url.pathname.endsWith("/version")
            ? Response.json(report, { status, headers: { location: "https://other.example.test" } })
            : Response.json([]),
        ),
      );
    }),
  );
  return { client, requests };
};

test.each([
  ["1.57", "1.60", "1.40", "1.57"],
  ["1.57", "1.43", "1.24", "1.43"],
  ["1.10", "1.9", "1.9", "1.9"],
  ["2.0", "1.100000", "1.99999", "1.100000"],
])(
  "negotiates %s with daemon %s (%s minimum) to %s once per layer",
  async (maxApiVersion, ApiVersion, MinAPIVersion, selected) => {
    const { client, requests } = daemon({ ApiVersion, MinAPIVersion, Extension: true });
    const apiKey = Redacted.make("synthetic-token");
    const live = Docker.fromNegotiatedApiKey({
      apiBaseUrl: endpoint + "/",
      maxApiVersion,
      apiKey,
    }).pipe(Layer.provideMerge(client));
    await Effect.runPromise(
      Effect.gen(function* () {
        const config = yield* Effect.flatten(Docker.Credentials);
        expect(config.apiKey).toBe(apiKey);
        expect(config.apiBaseUrl).toBe(endpoint + "/v" + selected);
        yield* Docker.listNode({});
        yield* Docker.listNode({});
      }).pipe(Effect.provide(live)),
    );
    expect(requests).toEqual([
      { url: endpoint + "/version", authorization: "Bearer synthetic-token" },
      { url: endpoint + "/v" + selected + "/nodes", authorization: "Bearer synthetic-token" },
      { url: endpoint + "/v" + selected + "/nodes", authorization: "Bearer synthetic-token" },
    ]);
  },
);

test("fixed and unversioned credentials remain unchanged and do not discover a version", async () => {
  const { client, requests } = daemon({});
  for (const [base, selected] of [
    [undefined, Docker.DEFAULT_API_BASE_URL],
    ["http://localhost", "http://localhost"],
    [endpoint + "/v1.43", endpoint + "/v1.43"],
  ] as const) {
    const config = await Effect.runPromise(
      Effect.flatten(Docker.Credentials).pipe(
        Effect.provide(Layer.mergeAll(client, Docker.fromApiKey({ apiBaseUrl: base }))),
      ),
    );
    expect(config.apiBaseUrl).toBe(selected);
  }
  expect(requests).toEqual([]);
});

test("rejects invalid setup before sending a request", async () => {
  const { client, requests } = daemon({});
  const invalid = [
    ...[
      "unix:///var/run/docker.sock",
      "https://secret@engine.example.test",
      endpoint + "?secret=invalid",
      endpoint + "#fragment",
      endpoint + "/v1.57/",
      endpoint + "/%761.57",
      endpoint + "/nested%2fproxy",
    ].map((apiBaseUrl) => ({ apiBaseUrl, maxApiVersion: "1.57" })),
    ...["1", "1.1e2", "1.01", "0.1", "1.9007199254740992"].map((maxApiVersion) => ({
      apiBaseUrl: endpoint,
      maxApiVersion,
    })),
    { apiBaseUrl: "http://localhost", maxApiVersion: "1.57", apiKey: Redacted.make("synthetic") },
    { apiBaseUrl: endpoint, maxApiVersion: "1.57", apiKey: Redacted.make("synthetic\n") },
  ];
  for (const options of invalid) {
    const error = await Effect.runPromise(
      Effect.flatten(Docker.Credentials).pipe(
        Effect.provide(Docker.fromNegotiatedApiKey(options).pipe(Layer.provideMerge(client))),
        Effect.flip,
      ),
    );
    expect(error._tag).toBe("ConfigError");
    expect(JSON.stringify(error)).not.toContain("synthetic");
  }
  expect(requests).toEqual([]);
});

test("rejects malformed or incompatible daemon reports without exposing them", async () => {
  for (const [report, reason] of [
    [null, "InvalidDaemonVersion"],
    [{ ApiVersion: "1.57" }, "InvalidDaemonVersion"],
    [{ ApiVersion: "1.57", MinAPIVersion: "synthetic-secret" }, "InvalidDaemonVersion"],
    [{ ApiVersion: "1.9007199254740992", MinAPIVersion: "1.40" }, "InvalidDaemonVersion"],
    [{ ApiVersion: "1.43", MinAPIVersion: "1.44" }, "InvalidDaemonVersion"],
    [{ ApiVersion: "1.60", MinAPIVersion: "1.58" }, "IncompatibleVersion"],
  ] as const) {
    const { client, requests } = daemon(report);
    const error = await Effect.runPromise(
      Effect.flatten(Docker.Credentials).pipe(
        Effect.provide(
          Docker.fromNegotiatedApiKey({
            apiBaseUrl: endpoint,
            maxApiVersion: "1.57",
          }).pipe(Layer.provideMerge(client)),
        ),
        Effect.flip,
      ),
    );
    expect(error).toMatchObject({ _tag: "DockerVersionNegotiationError", reason });
    expect(JSON.stringify(error)).not.toContain("synthetic-secret");
    expect(requests).toHaveLength(1);
  }
});

test("the discovery refuses redirects and retries even under caller policy", async () => {
  for (const status of [307, 401, 503]) {
    const { client, requests } = daemon({ ApiVersion: "1.57", MinAPIVersion: "1.40" }, status);
    const error = await Effect.runPromise(
      Effect.flatten(Docker.Credentials).pipe(
        Effect.provide(
          Docker.fromNegotiatedApiKey({
            apiBaseUrl: endpoint,
            maxApiVersion: "1.57",
          }).pipe(Layer.provideMerge(client)),
        ),
        Docker.Retry.transient,
        Effect.flip,
      ),
    );
    expect(error).toMatchObject({
      _tag: "DockerVersionNegotiationError",
      reason: "DiscoveryFailed",
      status,
    });
    expect(requests).toHaveLength(1);
  }
});

test("native Fetch discovery overrides ambient redirect and header defaults", async () => {
  let sent = 0;
  const fetch = (async (url, init) => {
    sent++;
    expect(String(url)).toBe(endpoint + "/version");
    expect(init?.redirect).toBe("error");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer synthetic-token");
    expect(new Headers(init?.headers).has("host")).toBe(false);
    return Response.json({ ApiVersion: "1.44", MinAPIVersion: "1.40" });
  }) satisfies typeof globalThis.fetch;
  const live = Docker.fromNegotiatedApiKey({
    apiBaseUrl: endpoint,
    maxApiVersion: "1.57",
    apiKey: Redacted.make("synthetic-token"),
  }).pipe(Layer.provideMerge(FetchHttpClient.layer));
  const config = await Effect.runPromise(
    Effect.flatten(Docker.Credentials).pipe(
      Effect.provide(live),
      Effect.provideService(FetchHttpClient.Fetch, fetch),
      Effect.provideService(FetchHttpClient.RequestInit, {
        redirect: "follow",
        headers: { host: "other.example.test", authorization: "Bearer ambient" },
      }),
    ),
  );
  expect(config.apiBaseUrl).toBe(endpoint + "/v1.44");
  expect(sent).toBe(1);
});
