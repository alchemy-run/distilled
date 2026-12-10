import { TelemetryDebug } from "@distilled.cloud/core/telemetry-debug";
import { TelemetryMetrics } from "@distilled.cloud/core/telemetry-metrics";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as References from "effect/References";
import * as Tracer from "effect/Tracer";
import { describe, expect, test } from "vitest";
import {
  callback,
  clientCredentials,
  exchangeCode,
  exchangeDeviceCode,
  exchangeJwtBearer,
  exchangeToken,
  introspectToken,
  login,
  pollDeviceToken,
  pushAuthorizationRequest,
  refreshToken,
  registerClient,
  requestDeviceAuthorization,
  revokeToken,
} from "../src/client.ts";
import { classifyOAuthError, OAuthTransactionStoreError, SdkError } from "../src/errors.ts";
import { cachedToken, makeCredentials, refreshingToken } from "../src/flow.ts";
import { parseCallback } from "../src/pkce.ts";
import { makeProvider } from "../src/provider.ts";
import * as Retry from "../src/retry.ts";
import {
  decodeTransaction,
  encodeTransaction,
  memoryTransactionStore,
  OAuthTransactionStore,
} from "../src/transaction.ts";
import {
  checkOAuthClient,
  GRANT_TYPES,
  JWT_CLIENT_ASSERTION_TYPE,
  oauthClient,
  resolveClientAuth,
  TOKEN_TYPES,
  type OAuthClientConfig,
  type OAuthClientService,
  type TokenResponse,
} from "../src/types.ts";

interface CapturedRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: Record<string, string>;
  readonly body: string;
}

const mockHttp = (
  handler: (req: CapturedRequest, callIndex: number) => Response,
): {
  readonly layer: Layer.Layer<HttpClient.HttpClient>;
  readonly requests: CapturedRequest[];
} => {
  const requests: CapturedRequest[] = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => {
        const body =
          request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "";
        const captured: CapturedRequest = {
          method: request.method,
          url: request.url,
          headers: { ...(request.headers as Record<string, string>) },
          body,
        };
        const idx = requests.push(captured) - 1;
        return HttpClientResponse.fromWeb(request, handler(captured, idx));
      }),
    ),
  );
  return { layer, requests };
};

describe("client configuration and auth method selection", () => {
  const confidential: OAuthClientConfig = {
    clientId: "cid",
    clientSecret: Redacted.make("csecret"),
    oauthBaseUrl: "https://api.example.com",
  };
  const publicClient: OAuthClientConfig = {
    clientId: "cid",
    oauthBaseUrl: "https://api.example.com",
  };

  test("prefers Basic when confidential, falls back to form post, and uses none for public clients", () => {
    expect(resolveClientAuth(confidential, undefined)).toBe("client_secret_basic");
    expect(resolveClientAuth(confidential, ["none", "client_secret_basic"])).toBe(
      "client_secret_basic",
    );
    expect(resolveClientAuth(confidential, ["client_secret_post"])).toBe("client_secret_post");
    expect(resolveClientAuth(confidential, ["none"])).toBe("none");
    expect(resolveClientAuth(publicClient, ["client_secret_basic", "none"])).toBe("none");
    expect(
      resolveClientAuth({ ...confidential, clientAuth: "client_secret_post" }, [
        "client_secret_basic",
      ]),
    ).toBe("client_secret_post");
  });

  test("validates clientId, clientSecret, clientAuth compatibility, and HTTPS/loopback oauthBaseUrl with ConfigError", async () => {
    const empty = await Effect.runPromise(Effect.flip(checkOAuthClient("Test", { clientId: "" })));
    expect(empty._tag).toBe("ConfigError");

    // URL client IDs (MCP / Client ID Metadata Documents) contain colons and are valid.
    const urlClient = await Effect.runPromise(
      checkOAuthClient("Test", {
        clientId: "https://app.example.com/client.json",
        oauthBaseUrl: "http://localhost:8080/",
      }),
    );
    expect(urlClient.clientId).toBe("https://app.example.com/client.json");
    expect(urlClient.oauthBaseUrl).toBe("http://localhost:8080");

    const emptySecret = await Effect.runPromise(
      Effect.flip(checkOAuthClient("Test", { clientId: "cid", clientSecret: Redacted.make("") })),
    );
    expect(emptySecret._tag).toBe("ConfigError");

    const missingSecret = await Effect.runPromise(
      Effect.flip(checkOAuthClient("Test", { clientId: "cid", clientAuth: "client_secret_basic" })),
    );
    expect(missingSecret._tag).toBe("ConfigError");

    const missingAssertion = await Effect.runPromise(
      Effect.flip(checkOAuthClient("Test", { clientId: "cid", clientAuth: "private_key_jwt" })),
    );
    expect(missingAssertion._tag).toBe("ConfigError");

    const plainHttp = await Effect.runPromise(
      Effect.flip(
        checkOAuthClient("Test", { clientId: "cid", oauthBaseUrl: "http://example.com" }),
      ),
    );
    expect(plainHttp._tag).toBe("ConfigError");

    const withQuery = await Effect.runPromise(
      Effect.flip(
        checkOAuthClient("Test", { clientId: "cid", oauthBaseUrl: "https://example.com?foo=1" }),
      ),
    );
    expect(withQuery._tag).toBe("ConfigError");

    const badRedirect = await Effect.runPromise(
      Effect.flip(
        checkOAuthClient("Test", { clientId: "cid", redirectUri: "https://app.example/cb#frag" }),
      ),
    );
    expect(badRedirect._tag).toBe("ConfigError");
  });
});

describe("RFC 6749 & RFC 7009 wire protocol", () => {
  test("exchangeCode sends Basic auth + PKCE verifier and returns Redacted tokens", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            access_token: "access-123",
            token_type: "bearer",
            expires_in: 7200,
            refresh_token: "refresh-456",
            scope: "tweet.read offline.access",
          }),
          { headers: { "content-type": "application/json" } },
        ),
    );

    const token = await Effect.runPromise(
      exchangeCode({
        tokenEndpoint: "https://api.example.com/oauth2/token",
        code: Redacted.make("auth-code-xyz"),
        redirectUri: "https://app.example.com/cb",
        codeVerifier: Redacted.make("verifier-abc"),
      }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            http,
            oauthClient({ clientId: "my-id", clientSecret: Redacted.make("my-secret") }),
          ),
        ),
      ),
    );

    expect(requests).toHaveLength(1);
    const req = requests[0]!;
    expect(req.method).toBe("POST");
    expect(req.headers.authorization).toBe(`Basic ${btoa("my-id:my-secret")}`);
    expect(req.headers.accept).toBe("application/json");
    const params = new URLSearchParams(req.body);
    expect(params.get("grant_type")).toBe("authorization_code");
    expect(params.get("code")).toBe("auth-code-xyz");
    expect(params.get("redirect_uri")).toBe("https://app.example.com/cb");
    expect(params.get("code_verifier")).toBe("verifier-abc");
    expect(params.has("client_id")).toBe(false);

    expect(Redacted.isRedacted(token.accessToken)).toBe(true);
    expect(Redacted.value(token.accessToken)).toBe("access-123");
    expect(Redacted.value(token.refreshToken!)).toBe("refresh-456");
    expect(token.expiresIn).toBe(7200);
    expect(token.tokenType).toBe("bearer");
    expect(token.scope).toBe("tweet.read offline.access");
  });

  test("public client sends client_id in the form body without Authorization header", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response("access_token=gho_abc&token_type=bearer&scope=repo", {
          headers: { "content-type": "application/x-www-form-urlencoded" },
        }),
    );

    const token = await Effect.runPromise(
      refreshToken({
        tokenEndpoint: "https://github.com/login/oauth/access_token",
        refreshToken: Redacted.make("rt-1"),
        scopes: ["repo"],
      }).pipe(
        Retry.none,
        Effect.provide(Layer.mergeAll(http, oauthClient({ clientId: "pub-id" }))),
      ),
    );

    expect(requests[0]!.headers.authorization).toBeUndefined();
    const params = new URLSearchParams(requests[0]!.body);
    expect(params.get("client_id")).toBe("pub-id");
    expect(params.get("refresh_token")).toBe("rt-1");
    expect(params.get("scope")).toBe("repo");
    expect(Redacted.value(token.accessToken)).toBe("gho_abc");
  });

  test("classifies RFC 6749 §5.2 errors, in-band 200 errors, and non-RFC errors", async () => {
    const runErr = (res: Response) => {
      const { layer: http } = mockHttp(() => res);
      return Effect.runPromise(
        Effect.flip(
          clientCredentials({
            tokenEndpoint: "https://auth.example.com/token",
          }).pipe(
            Retry.none,
            Effect.provide(
              Layer.mergeAll(
                http,
                oauthClient({ clientId: "id", clientSecret: Redacted.make("sec") }),
              ),
            ),
          ),
        ),
      );
    };

    const invalidClient = await runErr(
      new Response(
        JSON.stringify({ error: "invalid_client", error_description: "Bad credentials" }),
        { status: 401, headers: { "content-type": "application/json" } },
      ),
    );
    expect(invalidClient._tag).toBe("InvalidClient");
    expect(invalidClient.message).toBe("Bad credentials");

    const inBand200 = await runErr(
      new Response(JSON.stringify({ error: "invalid_grant", error_description: "Code expired" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    expect(inBand200._tag).toBe("InvalidGrant");

    const slowDown = await runErr(
      new Response(JSON.stringify({ error: "slow_down", error_description: "Wait longer" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      }),
    );
    expect(slowDown._tag).toBe("SlowDown");

    const customCode = await runErr(
      new Response(
        JSON.stringify({ error: "temporarily_unavailable", error_description: "Try later" }),
        {
          status: 400,
          headers: { "content-type": "application/json" },
        },
      ),
    );
    expect(customCode._tag).toBe("OAuthError");

    const nonRfc = await runErr(
      new Response(JSON.stringify({ status: 400, message: "provider custom failure" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      }),
    );
    expect(nonRfc._tag).toBe("BadRequest");
    expect(nonRfc.message).toBe("provider custom failure");
  });

  test("revokeToken succeeds on empty 200 or JSON 200 and sends token_type_hint", async () => {
    const { layer: http, requests } = mockHttp(
      () => new Response(JSON.stringify({ revoked: true }), { status: 200 }),
    );
    await Effect.runPromise(
      revokeToken({
        revocationEndpoint: "https://api.x.com/2/oauth2/revoke",
        token: Redacted.make("tok-to-revoke"),
        tokenTypeHint: "access_token",
      }).pipe(Retry.none, Effect.provide(Layer.mergeAll(http, oauthClient({ clientId: "pub" })))),
    );
    const params = new URLSearchParams(requests[0]!.body);
    expect(params.get("token")).toBe("tok-to-revoke");
    expect(params.get("token_type_hint")).toBe("access_token");
    expect(params.get("client_id")).toBe("pub");
  });

  test("retries transient 503 responses and records retry attributes on the single operation span", async () => {
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const span = new Tracer.NativeSpan(options);
        spans.push(span);
        return span;
      },
    });
    const { layer: http, requests } = mockHttp((_req, i) =>
      i === 0
        ? new Response("temporarily unavailable", { status: 503 })
        : new Response(JSON.stringify({ access_token: "ok-after-retry", token_type: "Bearer" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
    );

    const token = await Effect.runPromise(
      clientCredentials({ tokenEndpoint: "https://auth.example.com/token" }).pipe(
        Retry.policy({
          while: (e: any) => e?._tag === "ServiceUnavailable",
          backoff: { baseMs: 1, factor: 1, capMs: 1, maxRetries: 2 },
        }),
        Effect.provide(
          Layer.mergeAll(http, oauthClient({ clientId: "id", clientSecret: Redacted.make("sec") })),
        ),
        Effect.provideService(Tracer.Tracer, tracer),
      ),
    );

    expect(requests).toHaveLength(2);
    expect(Redacted.value(token.accessToken)).toBe("ok-after-retry");
    // Still ONE span in default mode, with distilled.attempts = 2.
    expect(spans).toHaveLength(1);
    expect(spans[0]!.attributes.get("distilled.attempts")).toBe(2);
    expect(spans[0]!.attributes.get("distilled.retry.errors")).toEqual(["ServiceUnavailable"]);
  });
});

describe("makeProvider, telemetry, secret redaction, and cachedToken", () => {
  class AcmeOAuthClient extends Context.Service<AcmeOAuthClient, OAuthClientService>()(
    "AcmeOAuthClient",
  ) {}

  const Acme = makeProvider(AcmeOAuthClient, {
    id: "acme",
    label: "Acme",
    issuer: "https://api.acme.test",
    authorizationEndpoint: "https://acme.test/oauth2/authorize",
    tokenEndpoint: "https://api.acme.test/oauth2/token",
    revocationEndpoint: "https://api.acme.test/oauth2/revoke",
    tokenEndpointAuthMethods: ["none", "client_secret_basic"],
    scopes: ["read", "write"] as const,
  });

  test("default mode emits 1 span per operation; metrics separate ExchangeCode vs RefreshToken vs RevokeToken", async () => {
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const span = new Tracer.NativeSpan(options);
        spans.push(span);
        return span;
      },
    });
    const { layer: http } = mockHttp((req) =>
      req.url.endsWith("/revoke")
        ? new Response("", { status: 200 })
        : new Response(
            JSON.stringify({
              access_token: "secret-access-token",
              token_type: "bearer",
              expires_in: 3600,
              refresh_token: "secret-refresh-token",
            }),
            { headers: { "content-type": "application/json" } },
          ),
    );

    const layers = Layer.mergeAll(
      http,
      Acme.oauthClient({ clientId: "acme-id", clientSecret: Redacted.make("acme-secret") }),
      TelemetryMetrics.layer,
    );

    await Effect.runPromise(
      Effect.gen(function* () {
        // Local authorization URL emits NO span.
        const auth = yield* Acme.createAuthorizationUrl({
          redirectUri: "https://app.example.com/cb",
          scopes: ["read", "write"],
        });
        expect(new URL(auth.url).searchParams.get("client_id")).toBe("acme-id");

        const tok = yield* Acme.exchangeCode({
          code: Redacted.make("secret-code"),
          redirectUri: "https://app.example.com/cb",
          codeVerifier: auth.codeVerifier,
        });
        const refreshed = yield* Acme.refreshToken({
          refreshToken: tok.refreshToken!,
          scopes: ["read"],
        });
        yield* Acme.revokeToken({
          token: refreshed.accessToken,
          tokenTypeHint: "access_token",
        });
      }).pipe(Retry.none, Effect.provide(layers), Effect.provideService(Tracer.Tracer, tracer)),
    );

    expect(spans.map((s) => s.name)).toEqual([
      "Acme.OAuth.ExchangeCode",
      "Acme.OAuth.RefreshToken",
      "Acme.OAuth.RevokeToken",
    ]);
    expect(spans[0]!.attributes.get("rpc.system.name")).toBe("acme-api");
    expect(spans[0]!.attributes.get("rpc.method")).toBe("OAuth/ExchangeCode");
    expect(spans[0]!.attributes.get("oauth.grant_type")).toBe("authorization_code");
    expect(spans[0]!.attributes.get("oauth.client_auth_method")).toBe("client_secret_basic");
    expect(spans[2]!.attributes.get("oauth.token_type_hint")).toBe("access_token");

    const snapshot = await Effect.runPromise(Metric.snapshot);
    const methods = new Set(
      snapshot
        .filter(
          (m) =>
            m.id === "rpc.client.call.duration" && m.attributes?.["rpc.system.name"] === "acme-api",
        )
        .map((m) => m.attributes?.["rpc.method"]),
    );
    expect(methods).toEqual(
      new Set(["OAuth/ExchangeCode", "OAuth/RefreshToken", "OAuth/RevokeToken"]),
    );
  });

  test("TelemetryDebug logs redact every secret (code, codeVerifier, accessToken, refreshToken)", async () => {
    const lines: string[] = [];
    const capture = Logger.layer([
      Logger.make(({ message }) => {
        lines.push(
          [message]
            .flat()
            .map((m) => (typeof m === "string" ? m : JSON.stringify(m)))
            .join(" "),
        );
      }),
    ]);
    const { layer: http } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            access_token: "TOP_SECRET_ACCESS",
            token_type: "bearer",
            refresh_token: "TOP_SECRET_REFRESH",
          }),
          { headers: { "content-type": "application/json" } },
        ),
    );

    await Effect.runPromise(
      Acme.exchangeCode({
        code: Redacted.make("TOP_SECRET_CODE"),
        codeVerifier: Redacted.make("TOP_SECRET_VERIFIER"),
      }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            http,
            Acme.oauthClient({
              clientId: "acme-id",
              clientSecret: Redacted.make("TOP_SECRET_CLIENT"),
            }),
            TelemetryDebug.layer,
            capture,
          ),
        ),
        Effect.provideService(References.MinimumLogLevel, "Debug"),
      ),
    );

    const joined = lines.join("\n");
    expect(joined).toContain("call Acme.OAuth.ExchangeCode");
    expect(joined).toContain("ok Acme.OAuth.ExchangeCode");
    expect(joined).not.toContain("TOP_SECRET_CODE");
    expect(joined).not.toContain("TOP_SECRET_VERIFIER");
    expect(joined).not.toContain("TOP_SECRET_ACCESS");
    expect(joined).not.toContain("TOP_SECRET_REFRESH");
    expect(joined).not.toContain("TOP_SECRET_CLIENT");
  });

  test("per-tenant provider requires baseUrl at layer build time and from env", async () => {
    class TenantClient extends Context.Service<TenantClient, OAuthClientService>()(
      "TenantOAuthClient",
    ) {}
    const Tenant = makeProvider(TenantClient, {
      id: "tenant",
      label: "Tenant",
      perTenant: true,
      tokenEndpoint: "/oauth/token",
    });

    const missingEnv = await Effect.runPromise(
      Effect.flip(
        Effect.flatten(TenantClient).pipe(
          Effect.provide(Tenant.OAuthClientFromEnv),
          Effect.provideService(
            ConfigProvider.ConfigProvider,
            ConfigProvider.fromEnv({ env: { TENANT_CLIENT_ID: "id" } }),
          ),
        ),
      ),
    );
    expect(missingEnv._tag).toBe("ConfigError");
    expect(missingEnv.message).toContain("TENANT_OAUTH_BASE_URL");

    const built = await Effect.runPromise(
      Effect.flatten(TenantClient).pipe(
        Effect.provide(
          Tenant.oauthClient({ clientId: "id", oauthBaseUrl: "https://org.tenant.test/" }),
        ),
      ),
    );
    expect(built.oauthBaseUrl).toBe("https://org.tenant.test");
  });

  test("cachedToken coalesces concurrent mints with workerd-safe refreshing", async () => {
    let calls = 0;
    const mint = Effect.suspend(() => {
      calls++;
      return Effect.succeed<TokenResponse>({
        accessToken: Redacted.make(`tok-${calls}`),
        tokenType: "Bearer",
        expiresIn: 3600,
      }).pipe(Effect.delay("15 millis"));
    });

    const cached = cachedToken(mint, {
      onTimeout: (ms) => new Error(`timeout ${ms}`),
    });

    const results = await Effect.runPromise(
      Effect.all([cached, cached, cached, cached, cached], { concurrency: "unbounded" }),
    );
    expect(calls).toBe(1);
    expect(results.map((r) => Redacted.value(r.accessToken))).toEqual([
      "tok-1",
      "tok-1",
      "tok-1",
      "tok-1",
      "tok-1",
    ]);
  });
});

describe("RFC 7662, RFC 8628, RFC 8693, RFC 7523, RFC 9126, RFC 7591, RFC 9449", () => {
  test("RFC 7662 introspectToken decodes active and inactive responses", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            active: true,
            scope: "read write",
            client_id: "cid",
            sub: "user-42",
            exp: 1900000000,
          }),
          { headers: { "content-type": "application/json" } },
        ),
    );

    const res = await Effect.runPromise(
      introspectToken({
        introspectionEndpoint: "https://auth.example.com/introspect",
        token: Redacted.make("tok-1"),
        tokenTypeHint: "access_token",
      }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            http,
            oauthClient({ clientId: "cid", clientSecret: Redacted.make("sec") }),
          ),
        ),
      ),
    );

    expect(res.active).toBe(true);
    expect(res.sub).toBe("user-42");
    expect(res.clientId).toBe("cid");
    expect(new URLSearchParams(requests[0]!.body).get("token")).toBe("tok-1");
  });

  test("RFC 8628 device authorization sends client_id in form and pollDeviceToken handles pending/slow_down", async () => {
    let pollAttempt = 0;
    const { layer: http, requests } = mockHttp((req) => {
      if (req.url.endsWith("/device_authorization")) {
        return new Response(
          JSON.stringify({
            device_code: "dev-code-secret",
            user_code: "WDJB-MJHT",
            verification_uri: "https://auth.example.com/device",
            verification_uri_complete: "https://auth.example.com/device?user_code=WDJB-MJHT",
            expires_in: 600,
            interval: 0.001,
          }),
          { headers: { "content-type": "application/json" } },
        );
      }
      pollAttempt++;
      if (pollAttempt === 1) {
        return new Response(JSON.stringify({ error: "authorization_pending" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({ access_token: "device-access-tok", token_type: "Bearer" }),
        { headers: { "content-type": "application/json" } },
      );
    });

    const layers = Layer.mergeAll(
      http,
      oauthClient({ clientId: "dev-cid", clientSecret: Redacted.make("dev-sec") }),
    );

    const device = await Effect.runPromise(
      requestDeviceAuthorization({
        deviceAuthorizationEndpoint: "https://auth.example.com/device_authorization",
        scopes: ["read"],
      }).pipe(Retry.none, Effect.provide(layers)),
    );
    expect(device.userCode).toBe("WDJB-MJHT");
    expect(Redacted.isRedacted(device.deviceCode)).toBe(true);
    expect(new URLSearchParams(requests[0]!.body).get("client_id")).toBe("dev-cid");
    expect(requests[0]!.headers.authorization).toBe(`Basic ${btoa("dev-cid:dev-sec")}`);

    const token = await Effect.runPromise(
      pollDeviceToken(
        {
          deviceCode: device.deviceCode,
          expiresIn: device.expiresIn,
          tokenEndpoint: "https://auth.example.com/token",
        },
        { intervalSeconds: 0.001, expiresInSeconds: 5 },
      ).pipe(Retry.none, Effect.provide(layers)),
    );
    expect(Redacted.value(token.accessToken)).toBe("device-access-tok");
    expect(pollAttempt).toBe(2);
  });

  test("RFC 8693 exchangeToken sends subject_token, actor_token, resource, audience and decodes issuedTokenType", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            access_token: "exchanged-tok",
            token_type: "Bearer",
            issued_token_type: TOKEN_TYPES.accessToken,
          }),
          { headers: { "content-type": "application/json" } },
        ),
    );

    const tok = await Effect.runPromise(
      exchangeToken({
        tokenEndpoint: "https://sts.example.com/token",
        subjectToken: Redacted.make("subj-jwt"),
        subjectTokenType: TOKEN_TYPES.jwt,
        actorToken: Redacted.make("act-jwt"),
        actorTokenType: TOKEN_TYPES.jwt,
        resource: ["https://api1.example.com", "https://api2.example.com"],
        audience: "service-b",
        requestedTokenType: TOKEN_TYPES.accessToken,
      }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            http,
            oauthClient({ clientId: "cid", clientSecret: Redacted.make("sec") }),
          ),
        ),
      ),
    );

    const params = new URLSearchParams(requests[0]!.body);
    expect(params.get("grant_type")).toBe(GRANT_TYPES.tokenExchange);
    expect(params.get("subject_token")).toBe("subj-jwt");
    expect(params.get("actor_token")).toBe("act-jwt");
    expect(params.getAll("resource")).toEqual([
      "https://api1.example.com",
      "https://api2.example.com",
    ]);
    expect(params.get("audience")).toBe("service-b");
    expect(tok.issuedTokenType).toBe(TOKEN_TYPES.accessToken);
  });

  test("RFC 7523 supports JWT bearer grant and private_key_jwt clientAssertion auth", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(JSON.stringify({ access_token: "jwt-tok", token_type: "Bearer" }), {
          headers: { "content-type": "application/json" },
        }),
    );

    const tok = await Effect.runPromise(
      exchangeJwtBearer({
        tokenEndpoint: "https://auth.example.com/token",
        tokenEndpointAuthMethods: ["private_key_jwt"],
        assertion: Redacted.make("grant-assertion-jwt"),
        scopes: ["admin"],
      }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            http,
            oauthClient({
              clientId: "jwt-cid",
              clientAssertion: ({ endpoint }) =>
                Effect.succeed(Redacted.make(`client-jwt-for-${endpoint}`)),
            }),
          ),
        ),
      ),
    );

    const params = new URLSearchParams(requests[0]!.body);
    expect(params.get("grant_type")).toBe(GRANT_TYPES.jwtBearer);
    expect(params.get("assertion")).toBe("grant-assertion-jwt");
    expect(params.get("client_assertion_type")).toBe(JWT_CLIENT_ASSERTION_TYPE);
    expect(params.get("client_assertion")).toBe("client-jwt-for-https://auth.example.com/token");
    expect(requests[0]!.headers.authorization).toBeUndefined();
    expect(Redacted.value(tok.accessToken)).toBe("jwt-tok");
  });

  test("RFC 9126 pushAuthorizationRequest sends PKCE + state and builds the PAR redirect URL", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            request_uri: "urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c",
            expires_in: 90,
          }),
          { status: 201, headers: { "content-type": "application/json" } },
        ),
    );

    const par = await Effect.runPromise(
      pushAuthorizationRequest({
        pushedAuthorizationRequestEndpoint: "https://auth.example.com/par",
        authorizationEndpoint: "https://auth.example.com/authorize",
        redirectUri: "https://app.example.com/cb",
        scopes: ["openid", "profile"],
      }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            http,
            oauthClient({ clientId: "par-cid", clientSecret: Redacted.make("sec") }),
          ),
        ),
      ),
    );

    const body = new URLSearchParams(requests[0]!.body);
    expect(body.get("code_challenge_method")).toBe("S256");
    expect(body.get("scope")).toBe("openid profile");
    expect(par.requestUri).toBe("urn:ietf:params:oauth:request_uri:6esc_11ACC5bwc014ltc14eY22c");
    expect(par.expiresIn).toBe(90);
    expect(Redacted.isRedacted(par.codeVerifier)).toBe(true);
    const redirect = new URL(par.url!);
    expect(redirect.origin + redirect.pathname).toBe("https://auth.example.com/authorize");
    expect(redirect.searchParams.get("client_id")).toBe("par-cid");
    expect(redirect.searchParams.get("request_uri")).toBe(par.requestUri);
  });

  test("RFC 7591 registerClient POSTs JSON metadata with optional Bearer initial access token", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            client_id: "dyn-client-1",
            client_secret: "dyn-secret-1",
            registration_access_token: "reg-tok-1",
            client_name: "My App",
          }),
          { status: 201, headers: { "content-type": "application/json" } },
        ),
    );

    const reg = await Effect.runPromise(
      registerClient({
        registrationEndpoint: "https://auth.example.com/register",
        initialAccessToken: Redacted.make("iat-123"),
        clientName: "My App",
        redirectUris: ["https://app.example.com/cb"],
        grantTypes: ["authorization_code", "refresh_token"],
      }).pipe(Retry.none, Effect.provide(http)),
    );

    expect(requests[0]!.headers.authorization).toBe("Bearer iat-123");
    expect(JSON.parse(requests[0]!.body)).toEqual({
      redirect_uris: ["https://app.example.com/cb"],
      grant_types: ["authorization_code", "refresh_token"],
      client_name: "My App",
    });
    expect(reg.clientId).toBe("dyn-client-1");
    expect(Redacted.value(reg.clientSecret!)).toBe("dyn-secret-1");
    expect(Redacted.value(reg.registrationAccessToken!)).toBe("reg-tok-1");
    expect(reg.metadata).toEqual({ client_id: "dyn-client-1", client_name: "My App" });
  });

  test("RFC 9449 DPoP attaches proof header and records a normal-mode child span on use_dpop_nonce retry", async () => {
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const s = new Tracer.NativeSpan(options);
        spans.push(s);
        return s;
      },
    });
    const { layer: http, requests } = mockHttp((req) =>
      req.headers.dpop === "proof:nonce-xyz"
        ? new Response(JSON.stringify({ access_token: "dpop-tok", token_type: "DPoP" }), {
            headers: { "content-type": "application/json" },
          })
        : new Response(JSON.stringify({ error: "use_dpop_nonce" }), {
            status: 400,
            headers: { "content-type": "application/json", "DPoP-Nonce": "nonce-xyz" },
          }),
    );

    const tok = await Effect.runPromise(
      clientCredentials({ tokenEndpoint: "https://auth.example.com/token" }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            http,
            oauthClient({
              clientId: "dpop-cid",
              clientSecret: Redacted.make("sec"),
              dpop: ({ nonce }) => Effect.succeed(Redacted.make(`proof:${nonce ?? "initial"}`)),
            }),
          ),
        ),
        Effect.provideService(Tracer.Tracer, tracer),
      ),
    );

    expect(requests).toHaveLength(2);
    expect(requests[0]!.headers.dpop).toBe("proof:initial");
    expect(requests[1]!.headers.dpop).toBe("proof:nonce-xyz");
    expect(Redacted.value(tok.accessToken)).toBe("dpop-tok");
    expect(tok.tokenType).toBe("DPoP");
    expect(spans.map((s) => s.name)).toEqual(["OAuth.ClientCredentials", "OAuth.DpopNonceRetry"]);
    expect(spans[0]!.attributes.get("oauth.dpop.nonce_retried")).toBe(true);
    expect(Option.getOrUndefined(spans[1]!.parent)).toBe(spans[0]);
  });

  test("cachedToken emits OAuth.TokenRefresh on miss and 0 spans on cache hit (normal mode)", async () => {
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const s = new Tracer.NativeSpan(options);
        spans.push(s);
        return s;
      },
    });
    const { layer: http } = mockHttp(
      () =>
        new Response(JSON.stringify({ access_token: "cached-tok", expires_in: 3600 }), {
          headers: { "content-type": "application/json" },
        }),
    );

    const token = cachedToken(
      clientCredentials({ tokenEndpoint: "https://auth.example.com/token" }),
      { onTimeout: () => new SdkError({ message: "timeout" }) },
    );

    const layers = Layer.mergeAll(
      http,
      oauthClient({ clientId: "cache-cid", clientSecret: Redacted.make("sec") }),
    );

    const [first, second] = await Effect.runPromise(
      Effect.gen(function* () {
        const a = yield* token;
        const b = yield* token;
        return [a, b] as const;
      }).pipe(Retry.none, Effect.provide(layers), Effect.provideService(Tracer.Tracer, tracer)),
    );

    expect(Redacted.value(first.accessToken)).toBe("cached-tok");
    expect(Redacted.value(second.accessToken)).toBe("cached-tok");
    expect(spans.map((s) => s.name)).toEqual(["OAuth.TokenRefresh", "OAuth.ClientCredentials"]);
    expect(Option.getOrUndefined(spans[1]!.parent)).toBe(spans[0]);
  });

  test("pollDeviceToken wraps polls in OAuth.PollDeviceToken with poll count (normal mode)", async () => {
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const s = new Tracer.NativeSpan(options);
        spans.push(s);
        return s;
      },
    });
    let calls = 0;
    const { layer: http } = mockHttp(() => {
      calls += 1;
      if (calls === 1) {
        return new Response(JSON.stringify({ error: "authorization_pending" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ access_token: "dev-tok", token_type: "Bearer" }), {
        headers: { "content-type": "application/json" },
      });
    });

    const tok = await Effect.runPromise(
      pollDeviceToken(
        {
          deviceCode: Redacted.make("dev-code"),
          expiresIn: 60,
          tokenEndpoint: "https://auth.example.com/token",
        },
        { intervalSeconds: 0.001, expiresInSeconds: 60 },
      ).pipe(
        Retry.none,
        Effect.provide(Layer.mergeAll(http, oauthClient({ clientId: "dev-cid" }))),
        Effect.provideService(Tracer.Tracer, tracer),
      ),
    );

    expect(Redacted.value(tok.accessToken)).toBe("dev-tok");
    expect(spans.map((s) => s.name)).toEqual([
      "OAuth.PollDeviceToken",
      "OAuth.ExchangeDeviceCode",
      "OAuth.ExchangeDeviceCode",
    ]);
    expect(spans[0]!.attributes.get("oauth.device.polls")).toBe(2);
    expect(Option.getOrUndefined(spans[1]!.parent)).toBe(spans[0]);
    expect(Option.getOrUndefined(spans[2]!.parent)).toBe(spans[0]);
  });

  test("RFC 6749 §2.3.1 form-URL-encodes Basic credentials, preserves explicit standalone endpoints, and blocks reserved extraParams", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(JSON.stringify({ access_token: "ok", token_type: "Bearer" }), {
          headers: { "content-type": "application/json" },
        }),
    );

    const client = oauthClient({
      clientId: "https://app.example/c id",
      clientSecret: Redacted.make("p+s%w&:1"),
      oauthBaseUrl: "https://layer.example.com",
    });

    await Effect.runPromise(
      clientCredentials({
        tokenEndpoint: "https://explicit.example.com/oauth/token",
      }).pipe(Retry.none, Effect.provide(Layer.mergeAll(http, client))),
    );

    expect(requests[0]!.url).toBe("https://explicit.example.com/oauth/token");
    expect(requests[0]!.headers.authorization).toBe(
      `Basic ${btoa("https%3A%2F%2Fapp.example%2Fc+id:p%2Bs%25w%26%3A1")}`,
    );

    const reservedErr = await Effect.runPromise(
      Effect.flip(
        clientCredentials({
          tokenEndpoint: "https://explicit.example.com/oauth/token",
          extraParams: { grant_type: "password" },
        }).pipe(Retry.none, Effect.provide(Layer.mergeAll(http, client))),
      ),
    );
    expect(reservedErr._tag).toBe("InvalidInput");
  });

  test("default retry does not swallow SlowDown or replay single-use grants, and preserves 503/429 retryAfter + 404 NotFound", async () => {
    const { layer: slowHttp, requests: slowReqs } = mockHttp(
      () =>
        new Response(JSON.stringify({ error: "slow_down" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        }),
    );
    // Run WITHOUT Retry.none: SlowDown must reach the caller on attempt 1.
    const slowErr = await Effect.runPromise(
      Effect.flip(
        exchangeDeviceCode({
          tokenEndpoint: "https://auth.example.com/token",
          deviceCode: Redacted.make("dc-1"),
        }).pipe(Effect.provide(Layer.mergeAll(slowHttp, oauthClient({ clientId: "cid" })))),
      ),
    );
    expect(slowErr._tag).toBe("SlowDown");
    expect(slowReqs).toHaveLength(1);

    // Single-use exchangeCode must NOT auto-retry on 503 by default.
    const { layer: unavailableHttp, requests: codeReqs } = mockHttp(
      () =>
        new Response(JSON.stringify({ error: "temporarily_unavailable" }), {
          status: 503,
          headers: { "content-type": "application/json", "Retry-After": "7" },
        }),
    );
    const codeErr = await Effect.runPromise(
      Effect.flip(
        exchangeCode({
          tokenEndpoint: "https://auth.example.com/token",
          code: Redacted.make("one-time-code"),
        }).pipe(
          Effect.provide(
            Layer.mergeAll(
              unavailableHttp,
              oauthClient({ clientId: "cid", clientSecret: Redacted.make("sec") }),
            ),
          ),
        ),
      ),
    );
    expect(codeErr._tag).toBe("ServiceUnavailable");
    expect(Duration.toMillis((codeErr as any).retryAfter)).toBe(7000);
    expect(codeReqs).toHaveLength(1);

    // 404 { "error": "Not Found" } maps to NotFound, not OAuthError.
    const { layer: notFoundHttp } = mockHttp(
      () =>
        new Response(JSON.stringify({ error: "Not Found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        }),
    );
    const nfErr = await Effect.runPromise(
      Effect.flip(
        clientCredentials({ tokenEndpoint: "https://auth.example.com/token" }).pipe(
          Retry.none,
          Effect.provide(
            Layer.mergeAll(
              notFoundHttp,
              oauthClient({ clientId: "cid", clientSecret: Redacted.make("sec") }),
            ),
          ),
        ),
      ),
    );
    expect(nfErr._tag).toBe("NotFound");
  });

  test("DPoP caches server nonce across calls, strips query from htu, and cachedToken caches short-lived expiresIn", async () => {
    const seenUrls: string[] = [];
    const { layer: http, requests } = mockHttp((req) =>
      req.headers.dpop === "proof:nonce-1"
        ? new Response(
            JSON.stringify({ access_token: "tok", token_type: "DPoP", expires_in: 30 }),
            {
              headers: { "content-type": "application/json", "DPoP-Nonce": "nonce-1" },
            },
          )
        : new Response(JSON.stringify({ error: "use_dpop_nonce" }), {
            status: 400,
            headers: { "content-type": "application/json", "DPoP-Nonce": "nonce-1" },
          }),
    );

    const client = oauthClient({
      clientId: "dpop-cid",
      clientSecret: Redacted.make("sec"),
      dpop: ({ url, nonce }) => {
        seenUrls.push(url);
        return Effect.succeed(Redacted.make(`proof:${nonce ?? "init"}`));
      },
    });

    await Effect.runPromise(
      Effect.gen(function* () {
        yield* clientCredentials({ tokenEndpoint: "https://auth.example.com/token?foo=bar" });
        // Second call reuses cached DPoP-Nonce in 1 round-trip!
        yield* clientCredentials({ tokenEndpoint: "https://auth.example.com/token?foo=bar" });
      }).pipe(Retry.none, Effect.provide(Layer.mergeAll(http, client))),
    );

    expect(requests).toHaveLength(3);
    expect(seenUrls).toEqual([
      "https://auth.example.com/token",
      "https://auth.example.com/token",
      "https://auth.example.com/token",
    ]);

    // Short-lived expiresIn (30s < default 60s buffer) still caches using half-TTL.
    let mints = 0;
    const shortCached = cachedToken(
      Effect.sync(() => {
        mints += 1;
        return { accessToken: Redacted.make(`t-${mints}`), tokenType: "Bearer", expiresIn: 30 };
      }),
      { onTimeout: () => new SdkError({ message: "timeout" }) },
    );
    await Effect.runPromise(
      Effect.gen(function* () {
        yield* shortCached;
        yield* shortCached;
      }),
    );
    expect(mints).toBe(1);
  });

  test("OAuthTransactionStore + login() / callback() round-trips PKCE, blocks replay/expiry, and maps callback errors", async () => {
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const s = new Tracer.NativeSpan(options);
        spans.push(s);
        return s;
      },
    });
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            access_token: "login-access",
            refresh_token: "login-refresh",
            token_type: "Bearer",
          }),
          { headers: { "content-type": "application/json" } },
        ),
    );

    class LoginClient extends Context.Service<LoginClient, OAuthClientService>()("LoginClient") {}
    const LoginProvider = makeProvider(LoginClient, {
      id: "login-test",
      label: "LoginTest",
      issuer: "https://idp.example.com",
      authorizationEndpoint: "https://idp.example.com/authorize",
      tokenEndpoint: "https://idp.example.com/token",
      tokenEndpointAuthMethods: ["client_secret_basic"],
      grantTypes: ["authorization_code", "refresh_token"],
      scopes: ["read", "write"],
    });

    const layers = Layer.mergeAll(
      http,
      LoginProvider.oauthClient({
        clientId: "login-cid",
        clientSecret: Redacted.make("login-sec"),
        redirectUri: "https://app.example.com/auth/callback",
      }),
      memoryTransactionStore(),
    );

    // P0-1: separate Effect.provide(layers) calls (Route 1 -> Route 2) share the store!
    const started = await Effect.runPromise(
      LoginProvider.login({
        scopes: ["read", "write"],
        prompt: "consent",
        loginHint: "user@example.com",
      }).pipe(Effect.provide(layers)),
    );

    const parsedLogin = new URL(started.url);
    expect(parsedLogin.searchParams.get("state")).toBe(started.state);
    expect(parsedLogin.searchParams.get("redirect_uri")).toBe(
      "https://app.example.com/auth/callback",
    );
    expect(parsedLogin.searchParams.get("prompt")).toBe("consent");
    expect(parsedLogin.searchParams.get("login_hint")).toBe("user@example.com");
    expect(parsedLogin.searchParams.get("code_challenge_method")).toBe("S256");

    // P0-2: login-CSRF check rejects mismatched expectedState without consuming the transaction.
    const csrfErr = await Effect.runPromise(
      Effect.flip(
        LoginProvider.callback(
          `/auth/callback?code=auth-code-99&state=${encodeURIComponent(started.state)}`,
          { expectedState: "wrong-browser-cookie-state" },
        ).pipe(Effect.provide(layers)),
      ),
    );
    expect(csrfErr._tag).toBe("InvalidInput");

    // Now the legitimate browser completes the callback with matching expectedState.
    const callbackUrl = `/auth/callback?code=auth-code-99&state=${encodeURIComponent(started.state)}&iss=${encodeURIComponent("https://idp.example.com")}`;
    const tokens = await Effect.runPromise(
      LoginProvider.callback(callbackUrl, { expectedState: started.state }).pipe(
        Effect.provide(layers),
        Effect.provideService(Tracer.Tracer, tracer),
      ),
    );

    // Only 1 token HTTP call was made, carrying both redirect_uri and PKCE code_verifier.
    expect(requests).toHaveLength(1);
    const form = new URLSearchParams(requests[0]!.body);
    expect(form.get("code")).toBe("auth-code-99");
    expect(form.get("redirect_uri")).toBe("https://app.example.com/auth/callback");
    expect(form.get("code_verifier")?.length).toBe(43);
    expect(Redacted.value(tokens.accessToken)).toBe("login-access");
    expect(spans.map((s) => s.name)).toEqual(["LoginTest.OAuth.ExchangeCode"]);

    // Replaying the same callback fails with UnknownState and makes 0 HTTP calls.
    const replayErr = await Effect.runPromise(
      Effect.flip(LoginProvider.callback(callbackUrl).pipe(Effect.provide(layers))),
    );
    expect(replayErr._tag).toBe("UnknownState");

    // P1-2: forged ?error=access_denied without a valid state fails with UnknownState (not AccessDenied).
    const forgedErr = await Effect.runPromise(
      Effect.flip(
        LoginProvider.callback(
          "https://app.example.com/auth/callback?error=access_denied&error_description=User+cancelled",
        ).pipe(Effect.provide(layers)),
      ),
    );
    expect(forgedErr._tag).toBe("UnknownState");

    // Legitimate ?error=access_denied with a real state consumes the transaction and fails with AccessDenied.
    const startedForDeny = await Effect.runPromise(
      LoginProvider.login().pipe(Effect.provide(layers)),
    );
    const deniedErr = await Effect.runPromise(
      Effect.flip(
        LoginProvider.callback(
          `https://app.example.com/auth/callback?error=access_denied&error_description=Cancelled?&state=${encodeURIComponent(startedForDeny.state)}`,
          { expectedState: startedForDeny.state },
        ).pipe(Effect.provide(layers)),
      ),
    );
    expect(deniedErr._tag).toBe("AccessDenied");
    if (deniedErr._tag === "AccessDenied") {
      expect(deniedErr.errorDescription).toBe("Cancelled?");
    }
    // Replaying the denied transaction fails with UnknownState (it was consumed).
    const replayDenied = await Effect.runPromise(
      Effect.flip(
        LoginProvider.callback(
          `https://app.example.com/auth/callback?code=stolen&state=${encodeURIComponent(startedForDeny.state)}`,
        ).pipe(Effect.provide(layers)),
      ),
    );
    expect(replayDenied._tag).toBe("UnknownState");

    // Missing state fails with UnknownState; mismatched iss fails with InvalidInput.
    const missingStateErr = await Effect.runPromise(
      Effect.flip(
        LoginProvider.callback("https://app.example.com/auth/callback?code=abc").pipe(
          Effect.provide(layers),
        ),
      ),
    );
    expect(missingStateErr._tag).toBe("UnknownState");

    const startedForIss = await Effect.runPromise(
      LoginProvider.login().pipe(Effect.provide(layers)),
    );
    const badIssErr = await Effect.runPromise(
      Effect.flip(
        LoginProvider.callback(
          `https://app.example.com/auth/callback?code=abc&state=${encodeURIComponent(startedForIss.state)}&iss=https://evil.example`,
        ).pipe(Effect.provide(layers)),
      ),
    );
    expect(badIssErr._tag).toBe("InvalidInput");

    // P0-3: requireIssuer rejects callbacks missing ?iss= (RFC 9207 §2.4).
    const startedReqIss = await Effect.runPromise(
      LoginProvider.login().pipe(Effect.provide(layers)),
    );
    const missingIssErr = await Effect.runPromise(
      Effect.flip(
        LoginProvider.callback(
          `https://app.example.com/auth/callback?code=abc&state=${encodeURIComponent(startedReqIss.state)}`,
          { requireIssuer: true },
        ).pipe(Effect.provide(layers)),
      ),
    );
    expect(missingIssErr._tag).toBe("InvalidInput");

    // P0-3: cross-provider mix-up on a shared OAuthTransactionStore is rejected before HTTP.
    class OtherClient extends Context.Service<OtherClient, OAuthClientService>()("OtherClient") {}
    const OtherProvider = makeProvider(OtherClient, {
      id: "other-test",
      label: "OtherTest",
      issuer: "https://other.example.com",
      authorizationEndpoint: "https://other.example.com/authorize",
      tokenEndpoint: "https://other.example.com/token",
    });
    const sharedStore = memoryTransactionStore();
    const sharedLayers = Layer.mergeAll(
      http,
      LoginProvider.oauthClient({ clientId: "cid-a", redirectUri: "https://app.example/cb" }),
      OtherProvider.oauthClient({ clientId: "cid-b", redirectUri: "https://app.example/cb" }),
      sharedStore,
    );
    const fromLogin = await Effect.runPromise(
      LoginProvider.login().pipe(Effect.provide(sharedLayers)),
    );
    const mixupErr = await Effect.runPromise(
      Effect.flip(
        OtherProvider.callback(
          `https://app.example/cb?code=cross-code&state=${encodeURIComponent(fromLogin.state)}`,
        ).pipe(Effect.provide(sharedLayers)),
      ),
    );
    expect(mixupErr._tag).toBe("InvalidInput");
    expect(requests).toHaveLength(1);

    // Standalone login() binds tokenEndpoint & issuer into the transaction so callback(url) needs no tokenEndpoint.
    const standaloneLayers = Layer.mergeAll(
      http,
      oauthClient({ clientId: "sa-cid", redirectUri: "https://app.example/cb" }),
      memoryTransactionStore(),
    );
    const saLogin = await Effect.runPromise(
      login({
        authorizationEndpoint: "https://sa.example.com/authorize",
        tokenEndpoint: "https://sa.example.com/token",
        issuer: "https://sa.example.com",
      }).pipe(Effect.provide(standaloneLayers)),
    );
    const saTok = await Effect.runPromise(
      callback(
        `https://app.example/cb?code=sa-code&state=${encodeURIComponent(saLogin.state)}&iss=${encodeURIComponent("https://sa.example.com")}`,
        { expectedState: saLogin.state, requireIssuer: true },
      ).pipe(Effect.provide(standaloneLayers)),
    );
    expect(Redacted.value(saTok.accessToken)).toBe("login-access");
    expect(requests[1]!.url).toBe("https://sa.example.com/token");

    // Store errors surface as typed OAuthTransactionStoreError.
    const failingStore = Layer.succeed(OAuthTransactionStore, {
      set: () =>
        Effect.fail(new OAuthTransactionStoreError({ operation: "set", message: "redis down" })),
      take: () =>
        Effect.fail(new OAuthTransactionStoreError({ operation: "take", message: "redis down" })),
    });
    const storeErr = await Effect.runPromise(
      Effect.flip(
        LoginProvider.login().pipe(
          Effect.provide(
            Layer.mergeAll(
              http,
              LoginProvider.oauthClient({ clientId: "cid", redirectUri: "https://app.example/cb" }),
              failingStore,
            ),
          ),
        ),
      ),
    );
    expect(storeErr._tag).toBe("OAuthTransactionStoreError");
  });

  test("encodeTransaction/decodeTransaction preserves Redacted codeVerifier across JSON string round-trip", async () => {
    const raw = {
      state: "st-1",
      codeVerifier: Redacted.make("verifier-secret-value-12345678901234567890"),
      redirectUri: "https://app.example/cb",
      issuer: "https://idp.example",
      tokenEndpoint: "https://idp.example/token",
      scopes: ["read", "write"],
      createdAt: 1_700_000_000_000,
    };
    const json = encodeTransaction(raw);
    expect(typeof json).toBe("string");
    expect(json).not.toContain("<redacted>");
    const decoded = await Effect.runPromise(decodeTransaction(json));
    expect(decoded.state).toBe("st-1");
    expect(Redacted.value(decoded.codeVerifier!)).toBe(
      "verifier-secret-value-12345678901234567890",
    );
    expect(decoded.issuer).toBe("https://idp.example");
    expect(decoded.tokenEndpoint).toBe("https://idp.example/token");
    expect(decoded.scopes).toEqual(["read", "write"]);

    const badJson = await Effect.runPromise(Effect.flip(decodeTransaction("{not valid json")));
    expect(badJson._tag).toBe("InvalidInput");
  });

  test("parseCallback rejects duplicate params and handles ? inside error_description", async () => {
    const dupErr = await Effect.runPromise(
      Effect.flip(parseCallback("https://app.example/cb?code=a&code=b&state=s")),
    );
    expect(dupErr._tag).toBe("InvalidInput");

    const qmarkErr = await Effect.runPromise(
      Effect.flip(
        parseCallback("error=access_denied&error_description=Are%20you%20sure%3F&state=s", {
          expectedState: "s",
        }),
      ),
    );
    expect(qmarkErr._tag).toBe("AccessDenied");
    if (qmarkErr._tag === "AccessDenied") {
      expect(qmarkErr.errorDescription).toBe("Are you sure?");
    }
  });

  test("P1-5: single-use exchangeCode does not inherit provider-wide Retry.transient", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(JSON.stringify({ error: "server_error" }), {
          status: 503,
          headers: { "content-type": "application/json" },
        }),
    );

    class ProviderRetry extends Context.Service<ProviderRetry, any>()("ProviderRetry") {}
    class IsoClient extends Context.Service<IsoClient, OAuthClientService>()("IsoClient") {}
    const IsoProvider = makeProvider(IsoClient, {
      id: "iso",
      label: "Iso",
      retry: ProviderRetry,
      tokenEndpoint: "https://iso.example/token",
    });

    const layers = Layer.mergeAll(
      http,
      IsoProvider.oauthClient({ clientId: "cid", clientSecret: Redacted.make("sec") }),
      Layer.succeed(ProviderRetry, { while: () => true, maxAttempts: 4 }),
    );

    const err = await Effect.runPromise(
      Effect.flip(
        IsoProvider.exchangeCode({ code: "single-use-code" }).pipe(Effect.provide(layers)),
      ),
    );
    expect(err._tag).toBe("ServiceUnavailable");
    // Must NOT replay the single-use authorization code under ProviderRetry!
    expect(requests).toHaveLength(1);
  });

  test("refreshingToken serves fresh initial token with 0 calls, coalesces refreshes, rotates refreshToken, and runs onRefresh", async () => {
    let refreshCalls = 0;
    const seenRefreshTokens: string[] = [];
    const persisted: TokenResponse[] = [];

    // 1. Fresh initial token -> 0 refresh calls
    const freshGet = refreshingToken(
      {
        accessToken: Redacted.make("initial-fresh"),
        refreshToken: Redacted.make("rt-1"),
        expiresAt: Date.now() + 3_600_000,
      },
      () => {
        refreshCalls += 1;
        return Effect.succeed({
          accessToken: Redacted.make("should-not-mint"),
          tokenType: "Bearer",
          expiresIn: 3600,
        });
      },
      {
        onTimeout: () => "timeout",
        onNoRefreshToken: () => "no-rt",
      },
    );
    const t0 = await Effect.runPromise(freshGet);
    expect(Redacted.value(t0.accessToken)).toBe("initial-fresh");
    expect(refreshCalls).toBe(0);

    // 2. Expired initial token -> concurrent callers coalesce into 1 refresh, rotate rt, call onRefresh
    const staleGet = refreshingToken(
      {
        accessToken: Redacted.make("expired-access"),
        refreshToken: Redacted.make("rt-1"),
        expiresAt: Date.now() - 1_000,
      },
      (rt) =>
        Effect.gen(function* () {
          refreshCalls += 1;
          seenRefreshTokens.push(Redacted.value(rt));
          yield* Effect.sleep(Duration.millis(20));
          return {
            accessToken: Redacted.make(`access-${refreshCalls}`),
            tokenType: "Bearer",
            expiresIn: 3600,
            refreshToken: Redacted.make(`rt-${refreshCalls + 1}`),
          };
        }),
      {
        onRefresh: (next) =>
          Effect.sync(() => {
            persisted.push(next);
          }),
        onTimeout: () => "timeout",
        onNoRefreshToken: () => "no-rt",
      },
    );
    const [a, b, c] = await Effect.runPromise(
      Effect.all([staleGet, staleGet, staleGet], { concurrency: "unbounded" }),
    );
    expect(refreshCalls).toBe(1);
    expect(seenRefreshTokens).toEqual(["rt-1"]);
    expect(Redacted.value(a.accessToken)).toBe("access-1");
    expect(Redacted.value(b.accessToken)).toBe("access-1");
    expect(Redacted.value(c.accessToken)).toBe("access-1");
    expect(persisted).toHaveLength(1);
    expect(Redacted.value(persisted[0]!.refreshToken!)).toBe("rt-2");

    // 3. Expired token with no refreshToken fails with onNoRefreshToken
    const noRtGet = refreshingToken(
      {
        accessToken: Redacted.make("expired-no-rt"),
        expiresAt: Date.now() - 1_000,
      },
      () => Effect.fail("unexpected"),
      {
        onTimeout: () => "timeout",
        onNoRefreshToken: () => "no-rt",
      },
    );
    const noRtErr = await Effect.runPromise(Effect.flip(noRtGet));
    expect(noRtErr).toBe("no-rt");
  });

  test("#3: provider tokenHttpMethod GET and custom decodeTokenResponse support non-RFC providers", async () => {
    const { layer: http, requests } = mockHttp(
      () =>
        new Response(
          JSON.stringify({
            ok: true,
            authed_user: {
              access_token: "xoxp-custom-envelope",
              token_type: "user",
              scope: "chat:write",
            },
          }),
          { headers: { "content-type": "application/json" } },
        ),
    );

    class QuirkyClient extends Context.Service<QuirkyClient, OAuthClientService>()(
      "QuirkyClient",
    ) {}
    const QuirkyProvider = makeProvider(QuirkyClient, {
      id: "quirky",
      label: "Quirky",
      tokenEndpoint: "https://quirky.example/oauth/access_token",
      tokenHttpMethod: "GET",
      tokenEndpointAuthMethods: ["client_secret_post"],
      decodeTokenResponse: (body) => {
        const rec = body as {
          readonly ok?: boolean;
          readonly authed_user?: {
            readonly access_token?: string;
            readonly token_type?: string;
            readonly scope?: string;
          };
        };
        const tok = rec.authed_user?.access_token;
        if (rec.ok !== true || !tok) {
          return Effect.fail(new SdkError({ message: "missing authed_user.access_token" }));
        }
        return Effect.succeed({
          accessToken: Redacted.make(tok),
          tokenType: rec.authed_user?.token_type ?? "Bearer",
          scope: rec.authed_user?.scope,
        });
      },
    });

    const tok = await Effect.runPromise(
      QuirkyProvider.exchangeCode({
        code: "meta-code-1",
        redirectUri: "https://app.example/cb",
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            http,
            QuirkyProvider.oauthClient({
              clientId: "q-cid",
              clientSecret: Redacted.make("q-sec"),
            }),
          ),
        ),
      ),
    );

    expect(requests).toHaveLength(1);
    expect(requests[0]!.method).toBe("GET");
    expect(requests[0]!.body).toBe("");
    const parsedUrl = new URL(requests[0]!.url);
    expect(parsedUrl.searchParams.get("grant_type")).toBe("authorization_code");
    expect(parsedUrl.searchParams.get("code")).toBe("meta-code-1");
    expect(parsedUrl.searchParams.get("client_id")).toBe("q-cid");
    expect(parsedUrl.searchParams.get("client_secret")).toBe("q-sec");
    expect(Redacted.value(tok.accessToken)).toBe("xoxp-custom-envelope");
    expect(tok.scope).toBe("chat:write");
  });

  test("#4: makeCredentials shares cache across separate provides, populates expiresAt in onRefresh, and isolates apps", async () => {
    const { layer: http, requests } = mockHttp((req, idx) => {
      const form = new URLSearchParams(req.body);
      return new Response(
        JSON.stringify({
          access_token: `access-${form.get("client_id")}-${idx + 1}`,
          refresh_token: `rt-${idx + 2}`,
          token_type: "Bearer",
          expires_in: 3600,
        }),
        { headers: { "content-type": "application/json" } },
      );
    });

    class DemoOAuthClient extends Context.Service<DemoOAuthClient, OAuthClientService>()(
      "DemoOAuthClient",
    ) {}
    class DemoCreds extends Context.Service<
      DemoCreds,
      Effect.Effect<{ readonly bearer: string; readonly region?: string }, string>
    >()("DemoCreds") {}

    const DemoProvider = makeProvider(DemoOAuthClient, {
      id: "demo",
      label: "Demo",
      tokenEndpoint: "https://demo.example/token",
      tokenEndpointAuthMethods: ["none"],
    });

    const demoCredentials = makeCredentials(DemoProvider, {
      credentialsTag: DemoCreds,
      toCredentials: (token, extra: { readonly region?: string }) => ({
        bearer: Redacted.value(token.accessToken),
        region: extra.region,
      }),
      error: ({ message }) => message,
    });

    // Layer-backed: separate Effect.provide() calls share one refresh for the same app,
    // and onRefresh receives expiresAt so persisted tokens retain their expiry timestamp.
    const refreshed: Array<{ readonly token: string; readonly expiresAt?: number }> = [];
    const before = Date.now();
    const credsLayer = demoCredentials({
      token: {
        accessToken: Redacted.make("expired"),
        refreshToken: Redacted.make("rt-1"),
        expiresAt: Date.now() - 1_000,
      },
      region: "eu",
      onRefresh: (next) =>
        Effect.sync(() => {
          refreshed.push({ token: Redacted.value(next.accessToken), expiresAt: next.expiresAt });
        }),
    });
    const appA = DemoProvider.oauthClient({ clientId: "app-a" });
    const appB = DemoProvider.oauthClient({ clientId: "app-b" });

    const r1 = await Effect.runPromise(
      Effect.flatten(DemoCreds).pipe(
        Effect.provide(credsLayer),
        Effect.provide(Layer.mergeAll(http, appA)),
      ),
    );
    const r2 = await Effect.runPromise(
      Effect.flatten(DemoCreds).pipe(
        Effect.provide(credsLayer),
        Effect.provide(Layer.mergeAll(http, appA)),
      ),
    );
    // Same app across two separate provides -> 1 refresh total!
    expect(r1).toEqual({ bearer: "access-app-a-1", region: "eu" });
    expect(r2).toEqual({ bearer: "access-app-a-1", region: "eu" });
    expect(requests).toHaveLength(1);
    expect(refreshed).toHaveLength(1);
    expect(refreshed[0]!.token).toBe("access-app-a-1");
    expect(refreshed[0]!.expiresAt).toBeGreaterThanOrEqual(before + 3_599_000);

    // Distinct app B uses an isolated cache (does not reuse app A's token).
    const rB = await Effect.runPromise(
      Effect.flatten(DemoCreds).pipe(
        Effect.provide(credsLayer),
        Effect.provide(Layer.mergeAll(http, appB)),
      ),
    );
    expect(rB).toEqual({ bearer: "access-app-b-2", region: "eu" });
    expect(requests).toHaveLength(2);
  });

  test("classifyOAuthError handles real-world Okta, Meta, Supabase, Datadog, and JSON:API error envelopes", () => {
    // Okta / Brex: { errorCode, errorSummary } on 401 -> typed InvalidClient
    const okta = classifyOAuthError(
      401,
      {
        errorCode: "invalid_client",
        errorSummary: "Invalid value for 'client_id' parameter.",
      },
      {},
    );
    expect(okta._tag).toBe("InvalidClient");
    expect(okta.message).toBe("Invalid value for 'client_id' parameter.");

    // Meta Graph API: { error: { message, type, code } } -> BadRequest with real message
    const meta = classifyOAuthError(
      400,
      { error: { message: "Missing or invalid client id.", type: "OAuthException", code: 101 } },
      {},
    );
    expect(meta._tag).toBe("BadRequest");
    expect(meta.message).toBe("Missing or invalid client id.");

    // Supabase / GoTrue: { code, error_code, msg } -> BadRequest with msg
    const supa = classifyOAuthError(
      400,
      { code: 400, error_code: "invalid_credentials", msg: "Invalid client_id format" },
      {},
    );
    expect(supa._tag).toBe("BadRequest");
    expect(supa.message).toBe("Invalid client_id format");

    // Datadog: { errors: [string] } -> Unauthorized with first error string
    const dd = classifyOAuthError(
      401,
      { errors: ["invalid_client - Invalid client or client authentication."] },
      {},
    );
    expect(dd._tag).toBe("Unauthorized");
    expect(dd.message).toBe("invalid_client - Invalid client or client authentication.");

    // Klaviyo / JSON:API: { errors: [{ detail, title }] } -> NotFound with detail
    const klaviyo = classifyOAuthError(
      404,
      {
        errors: [
          {
            status: 404,
            title: "Not found",
            detail: "The path /oauth2/introspect could not be found",
          },
        ],
      },
      {},
    );
    expect(klaviyo._tag).toBe("NotFound");
    expect(klaviyo.message).toBe("The path /oauth2/introspect could not be found");

    // FastAPI / ElevenLabs nested detail object & validation array + Klarna error_message
    const elevenlabs = classifyOAuthError(
      400,
      { detail: { error: "invalid_request", error_description: "Missing client_id" } },
      {},
    );
    expect(elevenlabs._tag).toBe("BadRequest");
    expect(elevenlabs.message).toBe("Missing client_id");

    const fastapi422 = classifyOAuthError(
      422,
      { detail: [{ type: "missing", loc: ["body", "client_id"], msg: "Field required" }] },
      {},
    );
    expect(fastapi422._tag).toBe("UnprocessableEntity");
    expect(fastapi422.message).toBe("Field required");

    const klarna = classifyOAuthError(
      400,
      { error_code: "MIDDLEWARE_VALIDATION_ERROR", error_message: "Bad Request", status_code: 400 },
      {},
    );
    expect(klarna._tag).toBe("BadRequest");
    expect(klarna.message).toBe("Bad Request");
  });
});
