# `@distilled.cloud/oauth`

Effect-native OAuth 2.0 / 2.1 client shared by distilled SDKs.

Supported RFCs:

- **RFC 6749** — Authorization Code, Refresh Token, and Client Credentials grants; `client_secret_basic`, `client_secret_post`, and `none` authentication; typed §5.2 error classes.
- **RFC 7636 / OAuth 2.1** — PKCE (`S256`) verifier/challenge and authorization URL builder (`generatePkce`, `createAuthorizationUrl`).
- **RFC 9207** — Authorization Server Issuer Identification (`iss` verification, `requireIssuer`).
- **RFC 7009** — Token Revocation (`revokeToken`).
- **RFC 7662** — Token Introspection (`introspectToken`).
- **RFC 8414 & OIDC Discovery** — Authorization Server Metadata (`discover`).
- **RFC 9728** — Protected Resource Metadata (`discoverResource`).
- **RFC 8628** — Device Authorization Grant (`requestDeviceAuthorization`, `exchangeDeviceCode`, `pollDeviceToken`).
- **RFC 8693** — Token Exchange (`exchangeToken`).
- **RFC 7523** — JWT Bearer grant (`exchangeJwtBearer`) and JWT client assertions (`private_key_jwt` / `client_secret_jwt` via `clientAssertion`).
- **RFC 9126** — Pushed Authorization Requests (`pushAuthorizationRequest`).
- **RFC 7591** — Dynamic Client Registration (`registerClient`).
- **RFC 9449** — DPoP proof header hook (`dpop`) with automatic `use_dpop_nonce` handshake retry.

Built on `@distilled.cloud/core/api`: `CLIENT` spans per operation plus normal-mode child spans for automatic background steps (`OAuth.Discover.Probe`, `OAuth.DpopNonceRetry`, `OAuth.PollDeviceToken`, `OAuth.TokenRefresh`), `TelemetryDebug.layer` `Attempt`/HTTP spans and redacted logs, `TelemetryMetrics.layer` `rpc.client.call.duration` split per operation (`OAuth/ExchangeCode`, `OAuth/RefreshToken`, ...), and `OAuth.Retry`.

## Usage

`login()` and `callback()` persist in-flight PKCE/state/issuer transactions through an `OAuthTransactionStore` layer (Redis, KV, signed cookie, or `memoryTransactionStore()` for CLIs/tests) — distilled never owns an HTTP server or cookies.

In multi-user web apps, store `state` from `login()` in an `HttpOnly; Secure; SameSite=Lax` cookie and pass it to `callback(url, { expectedState })` to prevent login-CSRF (RFC 6749 §10.12).

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as OAuth from "@distilled.cloud/oauth";

// Route 1: start login, set an HttpOnly cookie with `state`, and redirect to `url`
const startLogin = OAuth.login({
  authorizationEndpoint: "https://idp.example.com/oauth2/authorize",
  tokenEndpoint: "https://idp.example.com/oauth2/token",
  issuer: "https://idp.example.com",
  scopes: ["openid", "profile", "offline_access"],
});

// Route 2: verify the browser cookie `expectedState`, consume the transaction,
// and exchange the authorization code (uses the bound `tokenEndpoint` & `issuer`)
const finishLogin = (callbackUrl: string, stateCookie: string) =>
  Effect.gen(function* () {
    const tokens = yield* OAuth.callback(callbackUrl, {
      expectedState: stateCookie,
    });

    const refreshed = yield* OAuth.refreshToken({
      tokenEndpoint: "https://idp.example.com/oauth2/token",
      refreshToken: tokens.refreshToken!,
    });

    yield* OAuth.revokeToken({
      revocationEndpoint: "https://idp.example.com/oauth2/revoke",
      token: refreshed.accessToken,
      tokenTypeHint: "access_token",
    });
  });

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  OAuth.oauthClient({
    clientId: process.env.OAUTH_CLIENT_ID!,
    clientSecret: Redacted.make(process.env.OAUTH_CLIENT_SECRET!),
    redirectUri: "https://app.example.com/auth/callback",
  }),
  OAuth.memoryTransactionStore(), // CLIs & tests; use a KV/Redis/cookie store in production
);
```

## Custom `OAuthTransactionStore` (Redis / KV / Cookie)

`OAuthTransaction.codeVerifier` is wrapped in `Redacted`, whose `toJSON()` returns `"<redacted>"`. Always serialize with `OAuth.encodeTransaction` / `OAuth.decodeTransaction`:

```ts
const kvStore = (kv: { get(k: string): Promise<string | null>; put(k: string, v: string, ttl: number): Promise<void>; delete(k: string): Promise<void> }) =>
  Layer.succeed(OAuth.OAuthTransactionStore, {
    set: (state, tx) =>
      Effect.tryPromise({
        try: () => kv.put(`oauth:${state}`, OAuth.encodeTransaction(tx), 600),
        catch: (cause) => new OAuth.OAuthTransactionStoreError({ operation: "set", message: "KV put failed", cause }),
      }),
    take: (state) =>
      Effect.gen(function* () {
        const raw = yield* Effect.tryPromise({
          try: async () => {
            const v = await kv.get(`oauth:${state}`);
            if (v !== null) await kv.delete(`oauth:${state}`);
            return v;
          },
          catch: (cause) => new OAuth.OAuthTransactionStoreError({ operation: "take", message: "KV take failed", cause }),
        });
        if (raw === null) return Option.none();
        const tx = yield* OAuth.decodeTransaction(raw).pipe(
          Effect.mapError((cause) => new OAuth.OAuthTransactionStoreError({ operation: "take", message: "Invalid stored transaction", cause })),
        );
        return Option.some(tx);
      }),
  });
```
