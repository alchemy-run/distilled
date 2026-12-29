import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { describe, expect, test } from "vitest";
import {
  Credentials,
  DEFAULT_API_BASE_URL,
  fromWorkloadIdentity,
  makeWorkloadIdentityCredentials,
} from "../src/credentials.ts";
import { TokenRequestFailed } from "../src/errors.ts";

interface Captured {
  readonly method: string;
  readonly url: string;
  readonly contentType: string | undefined;
  readonly body: string;
}

interface Reply {
  readonly status?: number;
  readonly json?: unknown;
  readonly delayMs?: number;
}

const fakeHttp = (route: (call: Captured, index: number) => Reply) => {
  const calls: Array<Captured> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request, url) =>
      Effect.gen(function* () {
        const call: Captured = {
          method: request.method,
          url: url.toString(),
          contentType: request.headers["content-type"],
          body:
            request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "",
        };
        const index = calls.length;
        calls.push(call);
        const reply = route(call, index);
        if (reply.delayMs !== undefined && reply.delayMs > 0) {
          yield* Effect.sleep(reply.delayMs);
        }
        return HttpClientResponse.fromWeb(
          request,
          new Response(reply.json === undefined ? "" : JSON.stringify(reply.json), {
            status: reply.status ?? 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    ),
  );
  return { calls, layer };
};

describe("workload identity credentials", () => {
  test("exchanges an OIDC JWT at /oauth/token-exchange and caches the redacted token", async () => {
    let jwtCalls = 0;
    const http = fakeHttp(() => ({
      json: { access_token: "tskey-api-wif-1", expires_in: 3600 },
    }));

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const resolve = yield* Credentials;
        expect(jwtCalls).toBe(0);
        const first = yield* resolve;
        const second = yield* resolve;
        return { first, second };
      }).pipe(
        Effect.provide(
          fromWorkloadIdentity({
            clientId: "kClient123",
            getJwt: Effect.sync(() => {
              jwtCalls += 1;
              return Redacted.make(`oidc-jwt-${jwtCalls}`);
            }),
          }),
        ),
        Effect.provide(http.layer),
      ),
    );

    expect(jwtCalls).toBe(1);
    expect(http.calls).toHaveLength(1);
    expect(http.calls[0]!.method).toBe("POST");
    expect(http.calls[0]!.url).toBe(`${DEFAULT_API_BASE_URL}/oauth/token-exchange`);
    const params = new URLSearchParams(http.calls[0]!.body);
    expect(params.get("client_id")).toBe("kClient123");
    expect(params.get("jwt")).toBe("oidc-jwt-1");

    expect(result.first.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
    expect(Redacted.value(result.first.token)).toBe("tskey-api-wif-1");
    expect(String(result.first.token)).not.toContain("tskey-api-wif-1");
    expect(Redacted.value(result.second.token)).toBe("tskey-api-wif-1");
  });

  test("honors a custom apiBaseUrl and coalesces concurrent cold resolutions onto one exchange", async () => {
    let jwtCalls = 0;
    const http = fakeHttp(() => ({
      delayMs: 30,
      json: { access_token: "tskey-api-shared", expires_in: 3600 },
    }));

    const configs = await Effect.runPromise(
      Effect.gen(function* () {
        const resolve = yield* makeWorkloadIdentityCredentials({
          clientId: "kClientCoalesce",
          apiBaseUrl: "https://tailscale.example.test/api/v2",
          getJwt: Effect.sync(() => {
            jwtCalls += 1;
            return Redacted.make("oidc-jwt-shared");
          }),
        });
        return yield* Effect.all(
          Array.from({ length: 8 }, () => resolve),
          { concurrency: "unbounded" },
        );
      }).pipe(Effect.provide(http.layer)),
    );

    expect(jwtCalls).toBe(1);
    expect(http.calls).toHaveLength(1);
    expect(http.calls[0]!.url).toBe("https://tailscale.example.test/api/v2/oauth/token-exchange");
    for (const cfg of configs) {
      expect(Redacted.value(cfg.token)).toBe("tskey-api-shared");
      expect(cfg.apiBaseUrl).toBe("https://tailscale.example.test/api/v2");
    }
  });

  test("refreshes with a fresh JWT once the cached token enters the refresh window", async () => {
    let jwtCalls = 0;
    const http = fakeHttp((_, index) => ({
      json: {
        access_token: `tskey-api-refresh-${index + 1}`,
        // 30s <= 60s refresh window, so the first token is immediately stale on the next read.
        expires_in: index === 0 ? 30 : 3600,
      },
    }));

    const [first, second, third] = await Effect.runPromise(
      Effect.gen(function* () {
        const resolve = yield* makeWorkloadIdentityCredentials({
          clientId: "kClientRefresh",
          getJwt: Effect.sync(() => {
            jwtCalls += 1;
            return Redacted.make(`oidc-jwt-${jwtCalls}`);
          }),
        });
        return [yield* resolve, yield* resolve, yield* resolve] as const;
      }).pipe(Effect.provide(http.layer)),
    );

    expect(jwtCalls).toBe(2);
    expect(http.calls).toHaveLength(2);
    expect(new URLSearchParams(http.calls[0]!.body).get("jwt")).toBe("oidc-jwt-1");
    expect(new URLSearchParams(http.calls[1]!.body).get("jwt")).toBe("oidc-jwt-2");
    expect(Redacted.value(first.token)).toBe("tskey-api-refresh-1");
    expect(Redacted.value(second.token)).toBe("tskey-api-refresh-2");
    expect(Redacted.value(third.token)).toBe("tskey-api-refresh-2");
  });

  test("surfaces exchange and getJwt failures as TokenRequestFailed without caching them", async () => {
    let jwtCalls = 0;
    const http = fakeHttp((_, index) =>
      index === 0
        ? { status: 401, json: { message: "invalid jwt" } }
        : { status: 200, json: { access_token: "tskey-api-recovered", expires_in: 3600 } },
    );

    const outcome = await Effect.runPromise(
      Effect.gen(function* () {
        const resolve = yield* makeWorkloadIdentityCredentials({
          clientId: "kClientRetry",
          getJwt: Effect.suspend(() => {
            jwtCalls += 1;
            if (jwtCalls === 1) {
              return Effect.fail(new TokenRequestFailed({ message: "host OIDC unavailable" }));
            }
            return Effect.succeed(Redacted.make(`oidc-jwt-${jwtCalls}`));
          }),
        });
        const jwtErr = yield* Effect.flip(resolve);
        const httpErr = yield* Effect.flip(resolve);
        const ok = yield* resolve;
        return { jwtErr, httpErr, ok };
      }).pipe(Effect.provide(http.layer)),
    );

    expect(outcome.jwtErr._tag).toBe("TokenRequestFailed");
    expect(outcome.jwtErr.message).toBe("host OIDC unavailable");
    expect(outcome.httpErr._tag).toBe("TokenRequestFailed");
    expect(outcome.httpErr.status).toBe(401);
    expect(outcome.httpErr.message).toContain("Tailscale workload identity token exchange failed");
    expect(Redacted.value(outcome.ok.token)).toBe("tskey-api-recovered");
    expect(jwtCalls).toBe(3);
    expect(http.calls).toHaveLength(2);
  });

  test("provides the captured HttpClient to getJwt for HTTP-based OIDC token fetchers", async () => {
    const http = fakeHttp((call) =>
      call.url === "https://oidc.example.test/token"
        ? { json: { value: "oidc-jwt-from-http" } }
        : { json: { access_token: "tskey-api-from-http-jwt", expires_in: 3600 } },
    );

    const OidcResponse = Schema.Struct({ value: Schema.String });

    const config = await Effect.runPromise(
      Effect.gen(function* () {
        const resolve = yield* Credentials;
        return yield* resolve;
      }).pipe(
        Effect.provide(
          fromWorkloadIdentity({
            clientId: "kClientHttpJwt",
            getJwt: Effect.gen(function* () {
              const client = yield* HttpClient.HttpClient;
              const response = yield* client
                .execute(HttpClientRequest.get("https://oidc.example.test/token"))
                .pipe(
                  Effect.flatMap(HttpClientResponse.filterStatusOk),
                  Effect.flatMap(HttpClientResponse.schemaBodyJson(OidcResponse)),
                  Effect.mapError((cause) => new TokenRequestFailed({ message: cause.message })),
                );
              return Redacted.make(response.value);
            }),
          }),
        ),
        Effect.provide(http.layer),
      ),
    );

    expect(Redacted.value(config.token)).toBe("tskey-api-from-http-jwt");
    expect(http.calls).toHaveLength(2);
    expect(http.calls[0]!.url).toBe("https://oidc.example.test/token");
    expect(http.calls[1]!.url).toBe(`${DEFAULT_API_BASE_URL}/oauth/token-exchange`);
    expect(new URLSearchParams(http.calls[1]!.body).get("jwt")).toBe("oidc-jwt-from-http");
  });
});
