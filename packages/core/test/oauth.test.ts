import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as TestClock from "effect/testing/TestClock";
import { describe, expect, test, vi } from "vitest";
import * as OAuth from "../src/oauth.ts";

class TransactionStore extends Context.Service<TransactionStore, OAuth.TransactionStoreShape>()(
  "TestTransactionStore",
) {}
class TokenStore extends Context.Service<TokenStore, OAuth.TokenStoreShape>()("TestTokenStore") {}
class ClientSecret extends Context.Service<ClientSecret, Redacted.Redacted<string>>()(
  "TestClientSecret",
) {}

const oauth = OAuth.make(
  {
    name: "Test",
    authorizationEndpoint: "https://auth.example/authorize",
    tokenEndpoint: "https://auth.example/token",
    revocationEndpoint: "https://auth.example/revoke",
    clientCredentialsEndpoint: "https://auth.example/app-token",
    deviceAuthorizationEndpoint: "https://auth.example/device",
  },
  { TransactionStore, TokenStore, ClientSecret },
);

interface Sent {
  readonly url: string;
  readonly body: URLSearchParams;
  readonly authorization: string | undefined;
  readonly raw: string;
  readonly contentType: string | undefined;
}

const fakeServer = (respond: (body: URLSearchParams) => { status: number; json: unknown }) => {
  const sent: Array<Sent> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => {
        const raw =
          request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "";
        const body = new URLSearchParams(raw);
        sent.push({
          url: request.url,
          body,
          authorization: request.headers["authorization"],
          raw,
          contentType: request.body._tag === "Uint8Array" ? request.body.contentType : undefined,
        });
        const { status, json } = respond(body);
        return HttpClientResponse.fromWeb(
          request,
          new Response(JSON.stringify(json), {
            status,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    ),
  );
  return { sent, layer };
};

const memoryTokens = () => {
  const tokens = new Map<string, OAuth.Token>();
  return {
    tokens,
    layer: Layer.succeed(TokenStore, {
      get: (key) => Effect.sync(() => Option.fromNullishOr(tokens.get(key))),
      set: (key, token) => Effect.sync(() => void tokens.set(key, token)),
      delete: (key) => Effect.sync(() => void tokens.delete(key)),
    }),
  };
};

const options = {
  clientId: "client-1",
  redirectUri: "http://127.0.0.1:8976/callback",
  scopes: ["read", "offline.access"],
  session: null,
};

describe("login and callback", () => {
  test("the callback redeems the code with the transaction's verifier and redirect URI", async () => {
    const server = fakeServer(() => ({
      status: 200,
      json: {
        access_token: "at-1",
        refresh_token: "rt-1",
        expires_in: 7200,
        scope: "read offline.access",
      },
    }));
    const token = await Effect.gen(function* () {
      const url = yield* oauth.login(options);
      const params = new URL(url).searchParams;
      expect(params.get("code_challenge_method")).toBe("S256");
      expect(params.get("redirect_uri")).toBe(options.redirectUri);
      return yield* oauth.callback(`/callback?code=the-code&state=${params.get("state")}`);
    }).pipe(
      Effect.provide([Layer.sync(TransactionStore, OAuth.memoryTransactionStore), server.layer]),
      Effect.runPromise,
    );
    expect(Redacted.value(token.accessToken)).toBe("at-1");
    expect(token.clientId).toBe("client-1");
    const [request] = server.sent;
    expect(request!.body.get("grant_type")).toBe("authorization_code");
    expect(request!.body.get("code")).toBe("the-code");
    expect(request!.body.get("redirect_uri")).toBe(options.redirectUri);
    expect(request!.body.get("code_verifier")).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(request!.authorization).toBeUndefined();
  });

  test("a confidential client sends its secret with HTTP Basic", async () => {
    const server = fakeServer(() => ({ status: 200, json: { access_token: "at" } }));
    await Effect.gen(function* () {
      const state = new URL(yield* oauth.login(options)).searchParams.get("state");
      yield* oauth.callback(`/callback?code=c&state=${state}`);
    }).pipe(
      Effect.provide([
        Layer.sync(TransactionStore, OAuth.memoryTransactionStore),
        Layer.succeed(ClientSecret, Redacted.make("s3cret")),
        server.layer,
      ]),
      Effect.runPromise,
    );
    expect(server.sent[0]!.authorization).toBe(`Basic ${btoa("client-1:s3cret")}`);
  });

  test("a state works once, and a cancelled sign-in is AccessDenied", async () => {
    const server = fakeServer(() => ({ status: 200, json: { access_token: "at" } }));
    const [cancelled, reused, unknown] = await Effect.gen(function* () {
      const state = new URL(yield* oauth.login(options)).searchParams.get("state");
      const cancelled = yield* Effect.flip(
        oauth.callback(`/callback?error=access_denied&state=${state}`),
      );
      const reused = yield* Effect.flip(oauth.callback(`/callback?code=c&state=${state}`));
      const unknown = yield* Effect.flip(oauth.callback(`/callback?code=c&state=forged`));
      return [cancelled._tag, reused._tag, unknown._tag];
    }).pipe(
      Effect.provide([Layer.sync(TransactionStore, OAuth.memoryTransactionStore), server.layer]),
      Effect.runPromise,
    );
    expect([cancelled, reused, unknown]).toEqual(["AccessDenied", "UnknownState", "UnknownState"]);
    expect(server.sent).toHaveLength(0);
  });

  test("a callback works only with the session that started the login", async () => {
    const server = fakeServer(() => ({ status: 200, json: { access_token: "at" } }));
    const login = (session: string | null) =>
      Effect.map(
        oauth.login({ ...options, session }),
        (url) => `/callback?code=c&state=${new URL(url).searchParams.get("state")}`,
      );
    const tags = await Effect.gen(function* () {
      const otherBrowser = yield* Effect.flip(
        oauth.callback(yield* login("attacker-cookie"), { session: "victim-cookie" }),
      );
      const noCookie = yield* Effect.flip(oauth.callback(yield* login("attacker-cookie")));
      const unbound = yield* Effect.flip(
        oauth.callback(yield* login(null), { session: "victim-cookie" }),
      );
      expect(server.sent).toHaveLength(0);
      yield* oauth.callback(yield* login("my-cookie"), { session: "my-cookie" });
      return [otherBrowser._tag, noCookie._tag, unbound._tag];
    }).pipe(
      Effect.provide([Layer.sync(TransactionStore, OAuth.memoryTransactionStore), server.layer]),
      Effect.runPromise,
    );
    expect(tags).toEqual(["UnknownState", "UnknownState", "UnknownState"]);
    expect(server.sent).toHaveLength(1);
  });

  test("login gives the store a 10 minute TTL, and an older login fails even if the store keeps it", async () => {
    const server = fakeServer(() => ({ status: 200, json: { access_token: "at" } }));
    const kept = new Map<string, OAuth.Transaction>();
    const ttls: Array<number> = [];
    const keeping = Layer.succeed(TransactionStore, {
      set: (state, tx, ttl) =>
        Effect.sync(() => {
          kept.set(state, tx);
          ttls.push(Duration.toMillis(ttl));
        }),
      take: (state) => Effect.sync(() => Option.fromNullishOr(kept.get(state))),
    });
    const memory = OAuth.memoryTransactionStore();
    vi.useFakeTimers();
    try {
      const late = await Effect.gen(function* () {
        const state = new URL(yield* oauth.login(options)).searchParams.get("state")!;
        yield* memory.set(state, kept.get(state)!, Duration.minutes(10));
        vi.advanceTimersByTime(600_001);
        expect(Option.isNone(yield* memory.take(state))).toBe(true);
        return yield* Effect.flip(oauth.callback(`/callback?code=c&state=${state}`));
      }).pipe(Effect.provide([keeping, server.layer]), Effect.runPromise);
      expect(ttls).toEqual([600_000]);
      expect(late._tag).toBe("UnknownState");
      expect(server.sent).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("token", () => {
  const expired: OAuth.Token = {
    clientId: "client-1",
    accessToken: Redacted.make("old"),
    refreshToken: Redacted.make("rt-1"),
    expiresAt: Date.now() - 1000,
    scopes: ["read"],
  };

  test("parallel calls on an expired token share one refresh, and the new token is saved", async () => {
    const server = fakeServer(() => ({
      status: 200,
      json: { access_token: "new", refresh_token: "rt-2", expires_in: 7200 },
    }));
    const store = memoryTokens();
    store.tokens.set("user", expired);
    const token = oauth.token("user");
    const results = await Effect.all(
      Array.from({ length: 20 }, () => token),
      {
        concurrency: "unbounded",
      },
    ).pipe(Effect.provide([store.layer, server.layer]), Effect.runPromise);
    expect(server.sent).toHaveLength(1);
    expect(server.sent[0]!.body.get("refresh_token")).toBe("rt-1");
    expect(new Set(results.map((t) => Redacted.value(t.accessToken)))).toEqual(new Set(["new"]));
    expect(Redacted.value(store.tokens.get("user")!.refreshToken!)).toBe("rt-2");
  });

  test("a refresh token another request already rotated reads the store again", async () => {
    const store = memoryTokens();
    store.tokens.set("user", expired);
    const server = fakeServer(() => {
      store.tokens.set("user", {
        ...expired,
        accessToken: Redacted.make("from-other-request"),
        refreshToken: Redacted.make("rt-2"),
        expiresAt: Date.now() + 7_200_000,
      });
      return { status: 400, json: { error: "invalid_grant" } };
    });
    const token = await oauth
      .token("user")
      .pipe(Effect.provide([store.layer, server.layer]), Effect.runPromise);
    expect(Redacted.value(token.accessToken)).toBe("from-other-request");
  });

  test("a missing or revoked token is SignInRequired", async () => {
    const store = memoryTokens();
    store.tokens.set("revoked", expired);
    const server = fakeServer(() => ({ status: 400, json: { error: "invalid_grant" } }));
    const tags = await Effect.all([
      Effect.flip(oauth.token("nobody")),
      Effect.flip(oauth.token("revoked")),
    ]).pipe(Effect.provide([store.layer, server.layer]), Effect.runPromise);
    expect(tags.map((e) => e._tag)).toEqual(["SignInRequired", "SignInRequired"]);
  });

  test("revoke revokes both tokens at the provider, then deletes them from the store", async () => {
    const store = memoryTokens();
    store.tokens.set("user", expired);
    const server = fakeServer(() => ({ status: 200, json: { revoked: true } }));
    await Effect.andThen(oauth.revoke("user"), oauth.revoke("user")).pipe(
      Effect.provide([
        store.layer,
        Layer.succeed(ClientSecret, Redacted.make("s3cret")),
        server.layer,
      ]),
      Effect.runPromise,
    );
    expect(server.sent.map((r) => [r.url, r.body.get("token"), r.body.get("client_id")])).toEqual([
      ["https://auth.example/revoke", "rt-1", "client-1"],
      ["https://auth.example/revoke", "old", "client-1"],
    ]);
    expect(server.sent[0]!.authorization).toBe(`Basic ${btoa("client-1:s3cret")}`);
    expect(store.tokens.has("user")).toBe(false);
  });

  test("a revoke the provider refuses keeps the token in the store", async () => {
    const store = memoryTokens();
    store.tokens.set("user", expired);
    const server = fakeServer(() => ({ status: 503, json: {} }));
    const error = await Effect.flip(oauth.revoke("user")).pipe(
      Effect.provide([store.layer, server.layer]),
      Effect.runPromise,
    );
    expect(error._tag).toBe("TokenRequestFailed");
    expect(store.tokens.has("user")).toBe(true);
  });
});

describe("clientCredentials", () => {
  test("parallel calls share one request that authenticates the app with HTTP Basic", async () => {
    const server = fakeServer(() => ({
      status: 200,
      json: { token_type: "bearer", access_token: "app-token" },
    }));
    const token = oauth.clientCredentials({
      clientId: "key",
      clientSecret: Redacted.make("secret"),
      scopes: ["read"],
    });
    const results = await Effect.all(
      Array.from({ length: 10 }, () => token),
      {
        concurrency: "unbounded",
      },
    ).pipe(Effect.provide(server.layer), Effect.runPromise);
    expect(server.sent).toHaveLength(1);
    const [request] = server.sent;
    expect(request!.url).toBe("https://auth.example/app-token");
    expect(request!.authorization).toBe(`Basic ${btoa("key:secret")}`);
    expect(Object.fromEntries(request!.body)).toEqual({
      grant_type: "client_credentials",
      scope: "read",
    });
    expect(new Set(results.map((t) => Redacted.value(t.accessToken)))).toEqual(
      new Set(["app-token"]),
    );
  });
});

describe("device login", () => {
  const device = (polls: Array<{ status: number; json: unknown }>, expiresIn = 900) =>
    fakeServer((body) =>
      body.get("grant_type") === null
        ? {
            status: 200,
            json: {
              device_code: "dev-1",
              user_code: "WDJB-MJHT",
              verification_uri: "https://auth.example/activate",
              expires_in: expiresIn,
              interval: 5,
            },
          }
        : (polls.shift() ?? { status: 400, json: { error: "authorization_pending" } }),
    );

  const run = <A, E>(
    server: ReturnType<typeof fakeServer>,
    flow: Effect.Effect<A, E, HttpClient.HttpClient>,
  ) =>
    Effect.gen(function* () {
      const fiber = yield* Effect.forkChild(Effect.result(flow));
      yield* TestClock.adjust(Duration.minutes(30));
      return yield* Fiber.join(fiber);
    }).pipe(Effect.provide([server.layer, TestClock.layer()]), Effect.runPromise);

  test("polls until the user approves, slowing down when asked", async () => {
    const server = device([
      { status: 400, json: { error: "authorization_pending" } },
      { status: 400, json: { error: "slow_down" } },
      { status: 200, json: { access_token: "user-token", refresh_token: "rt", expires_in: 3600 } },
    ]);
    const result = await run(
      server,
      Effect.gen(function* () {
        const started = yield* oauth.deviceLogin({ clientId: "cli", scopes: ["read"] });
        expect(started.userCode).toBe("WDJB-MJHT");
        expect(started.verificationUri).toBe("https://auth.example/activate");
        return yield* oauth.awaitDeviceLogin(started);
      }),
    );
    expect(result._tag).toBe("Success");
    if (result._tag === "Success")
      expect(Redacted.value(result.success.accessToken)).toBe("user-token");
    expect(server.sent[0]!.url).toBe("https://auth.example/device");
    expect(Object.fromEntries(server.sent[0]!.body)).toEqual({ scope: "read", client_id: "cli" });
    const polls = server.sent.slice(1);
    expect(polls).toHaveLength(3);
    expect(polls[0]!.body.get("grant_type")).toBe("urn:ietf:params:oauth:grant-type:device_code");
    expect(polls[0]!.body.get("device_code")).toBe("dev-1");
  });

  test("a refused login is AccessDenied, and an unapproved one expires", async () => {
    const refused = await run(
      device([{ status: 400, json: { error: "access_denied" } }]),
      Effect.flatMap(oauth.deviceLogin({ clientId: "cli", scopes: [] }), oauth.awaitDeviceLogin),
    );
    const server = device([], 12);
    const expired = await run(
      server,
      Effect.flatMap(oauth.deviceLogin({ clientId: "cli", scopes: [] }), oauth.awaitDeviceLogin),
    );
    expect(refused._tag === "Failure" && refused.failure._tag).toBe("AccessDenied");
    expect(expired._tag === "Failure" && expired.failure._tag).toBe("DeviceCodeExpired");
    expect(server.sent.slice(1)).toHaveLength(2);
  });
});

describe("provider options", () => {
  const bodyAuth = OAuth.make(
    {
      name: "Body",
      authorizationEndpoint: "https://auth.example/authorize",
      tokenEndpoint: "https://auth.example/token",
      revocationEndpoint: "https://auth.example/revoke",
      clientAuth: "body",
      scopeSeparator: ",",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  test("body client auth, a comma scope separator and extra authorization parameters", async () => {
    const server = fakeServer(() => ({
      status: 200,
      json: { access_token: "at", scope: "repo,gist" },
    }));
    const token = await Effect.gen(function* () {
      const url = new URL(
        yield* bodyAuth.login({ ...options, extraParams: { access_type: "offline" } }),
      );
      expect(url.searchParams.get("scope")).toBe("read,offline.access");
      expect(url.searchParams.get("access_type")).toBe("offline");
      return yield* bodyAuth.callback(`/callback?code=c&state=${url.searchParams.get("state")}`);
    }).pipe(
      Effect.provide([
        Layer.sync(TransactionStore, OAuth.memoryTransactionStore),
        Layer.succeed(ClientSecret, Redacted.make("s3cret")),
        server.layer,
      ]),
      Effect.runPromise,
    );
    expect(token.scopes).toEqual(["repo", "gist"]);
    expect(server.sent[0]!.authorization).toBeUndefined();
    expect(server.sent[0]!.body.get("client_id")).toBe("client-1");
    expect(server.sent[0]!.body.get("client_secret")).toBe("s3cret");
  });
});

describe("provider quirks", () => {
  const expired: OAuth.Token = {
    clientId: "client-1",
    accessToken: Redacted.make("old"),
    refreshToken: Redacted.make("rt-1"),
    expiresAt: Date.now() - 1000,
    scopes: ["read"],
    extra: { api_server: "https://api01.example", region: "eu" },
  };

  const quirky = OAuth.make(
    {
      name: "Quirky",
      authorizationEndpoint: "https://auth.example/authorize",
      tokenEndpoint: "https://auth.example/token",
      requestBody: "json",
      readError: (_status, body) =>
        typeof body.code === "number" && body.code !== 0
          ? { code: String(body.code), message: String(body.message) }
          : undefined,
      invalidGrantCodes: ["40104"],
      extraFields: ["api_server"],
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  test("a JSON body, and extra fields kept across a refresh", async () => {
    const server = fakeServer(() => ({
      status: 200,
      json: { code: 0, access_token: "new", expires_in: 1800, api_server: "https://api02.example" },
    }));
    const store = memoryTokens();
    store.tokens.set("user", expired);
    const token = await quirky
      .token("user")
      .pipe(Effect.provide([store.layer, server.layer]), Effect.runPromise);
    expect(server.sent[0]!.contentType).toBe("application/json");
    expect(JSON.parse(server.sent[0]!.raw)).toEqual({
      grant_type: "refresh_token",
      refresh_token: "rt-1",
      client_id: "client-1",
    });
    expect(token.extra).toEqual({ api_server: "https://api02.example", region: "eu" });
  });

  test("a provider's own error shape and dead-grant codes", async () => {
    const dead = fakeServer(() => ({ status: 200, json: { code: 40104, message: "expired" } }));
    const other = fakeServer(() => ({ status: 200, json: { code: 50000, message: "busy" } }));
    const run = (server: ReturnType<typeof fakeServer>) => {
      const store = memoryTokens();
      store.tokens.set("user", expired);
      return Effect.flip(quirky.token("user")).pipe(
        Effect.provide([store.layer, server.layer]),
        Effect.runPromise,
      );
    };
    const [signIn, failedRequest] = [await run(dead), await run(other)];
    expect(signIn._tag).toBe("SignInRequired");
    expect(failedRequest._tag).toBe("TokenRequestFailed");
    expect(failedRequest._tag === "TokenRequestFailed" && failedRequest.code).toBe("50000");
  });

  test("revoke without a revocation endpoint only deletes the stored token", async () => {
    const server = fakeServer(() => ({ status: 200, json: {} }));
    const store = memoryTokens();
    store.tokens.set("user", expired);
    await quirky
      .revoke("user")
      .pipe(Effect.provide([store.layer, server.layer]), Effect.runPromise);
    expect(server.sent).toHaveLength(0);
    expect(store.tokens.has("user")).toBe(false);
  });
});

describe("more provider quirks", () => {
  const stored: OAuth.Token = {
    clientId: "client-1",
    accessToken: Redacted.make("main"),
    refreshToken: Redacted.make("rt-1"),
    expiresAt: Date.now() + 3_600_000,
    scopes: ["openid"],
  };

  test("a scoped token trades the refresh token and saves only the new refresh token", async () => {
    const server = fakeServer(() => ({
      status: 200,
      json: { access_token: "storage", refresh_token: "rt-2", expires_in: 3600 },
    }));
    const store = memoryTokens();
    store.tokens.set("user", stored);
    const token = await oauth
      .token("user", { scope: "https://storage.azure.com/.default" })
      .pipe(Effect.provide([store.layer, server.layer]), Effect.runPromise);
    expect(Redacted.value(token.accessToken)).toBe("storage");
    expect(server.sent[0]!.body.get("scope")).toBe("https://storage.azure.com/.default");
    const saved = store.tokens.get("user")!;
    expect(Redacted.value(saved.accessToken)).toBe("main");
    expect(Redacted.value(saved.refreshToken!)).toBe("rt-2");
  });

  const renamed = OAuth.make(
    {
      name: "Renamed",
      authorizationEndpoint: "https://auth.example/authorize",
      tokenEndpoint: "https://auth.example/token",
      clientIdParam: "client_key",
      codeChallengeEncoding: "hex",
      tokenParams: { expiring: "1" },
      readToken: (body) => (body.authed_user ?? {}) as Record<string, unknown>,
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  test("a renamed client ID, a hex challenge, a nested token and token parameters", async () => {
    const server = fakeServer(() => ({
      status: 200,
      json: {
        ok: true,
        access_token: "bot",
        authed_user: { access_token: "user", refresh_token: "rt" },
      },
    }));
    const token = await Effect.gen(function* () {
      const url = new URL(
        yield* renamed.login({ ...options, tokenParams: { company_id: "biz_1" } }),
      );
      expect(url.searchParams.get("client_key")).toBe("client-1");
      expect(url.searchParams.get("client_id")).toBeNull();
      expect(url.searchParams.get("code_challenge")).toMatch(/^[0-9a-f]{64}$/);
      return yield* renamed.callback(`/callback?code=c&state=${url.searchParams.get("state")}`);
    }).pipe(
      Effect.provide([Layer.sync(TransactionStore, OAuth.memoryTransactionStore), server.layer]),
      Effect.runPromise,
    );
    expect(Redacted.value(token.accessToken)).toBe("user");
    expect(token.tokenParams).toEqual({ company_id: "biz_1" });
    const body = Object.fromEntries(server.sent[0]!.body);
    expect(body).toMatchObject({ client_key: "client-1", expiring: "1", company_id: "biz_1" });
    expect(body.client_id).toBeUndefined();
  });

  test("pkce: false sends no challenge and no verifier", async () => {
    const noPkce = OAuth.make(
      {
        name: "NoPkce",
        authorizationEndpoint: "https://auth.example/authorize",
        tokenEndpoint: "https://auth.example/token",
        pkce: false,
      },
      { TransactionStore, TokenStore, ClientSecret },
    );
    const server = fakeServer(() => ({ status: 200, json: { access_token: "at" } }));
    await Effect.gen(function* () {
      const url = new URL(yield* noPkce.login(options));
      expect(url.searchParams.get("code_challenge")).toBeNull();
      yield* noPkce.callback(`/callback?code=c&state=${url.searchParams.get("state")}`);
    }).pipe(
      Effect.provide([Layer.sync(TransactionStore, OAuth.memoryTransactionStore), server.layer]),
      Effect.runPromise,
    );
    expect(server.sent[0]!.body.get("code_verifier")).toBeNull();
  });
});

describe("issuer check", () => {
  const strict = OAuth.make(
    {
      name: "Strict",
      issuer: "https://auth.example",
      requireIss: true,
      authorizationEndpoint: "https://auth.example/authorize",
      tokenEndpoint: "https://auth.example/token",
    },
    { TransactionStore, TokenStore, ClientSecret },
  );

  test("a callback from another issuer, or without iss, fails before any token request", async () => {
    const server = fakeServer(() => ({ status: 200, json: { access_token: "at" } }));
    const attempt = (iss: string | undefined) =>
      Effect.gen(function* () {
        const state = new URL(yield* strict.login(options)).searchParams.get("state");
        const issParam = iss === undefined ? "" : `&iss=${encodeURIComponent(iss)}`;
        return yield* strict.callback(`/callback?code=c&state=${state}${issParam}`);
      });
    const [other, missing, same] = await Effect.all([
      Effect.flip(attempt("https://attacker.example")),
      Effect.flip(attempt(undefined)),
      attempt("https://auth.example"),
    ]).pipe(
      Effect.provide([Layer.sync(TransactionStore, OAuth.memoryTransactionStore), server.layer]),
      Effect.runPromise,
    );
    expect([other._tag, missing._tag]).toEqual(["IssuerMismatch", "IssuerMismatch"]);
    expect(Redacted.value(same.accessToken)).toBe("at");
    expect(server.sent).toHaveLength(1);
  });

  test("without requireIss, a callback with no iss still works", async () => {
    const lenient = OAuth.make(
      {
        name: "Lenient",
        issuer: "https://auth.example",
        authorizationEndpoint: "https://auth.example/authorize",
        tokenEndpoint: "https://auth.example/token",
      },
      { TransactionStore, TokenStore, ClientSecret },
    );
    const server = fakeServer(() => ({ status: 200, json: { access_token: "at" } }));
    const token = await Effect.gen(function* () {
      const state = new URL(yield* lenient.login(options)).searchParams.get("state");
      return yield* lenient.callback(`/callback?code=c&state=${state}`);
    }).pipe(
      Effect.provide([Layer.sync(TransactionStore, OAuth.memoryTransactionStore), server.layer]),
      Effect.runPromise,
    );
    expect(Redacted.value(token.accessToken)).toBe("at");
  });
});
