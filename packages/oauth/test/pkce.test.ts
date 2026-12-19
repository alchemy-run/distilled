import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import {
  computeCodeChallenge,
  createAuthorizationUrl,
  generatePkce,
  generateState,
} from "../src/pkce.ts";

describe("PKCE (RFC 7636)", () => {
  test("matches the RFC 7636 Appendix B S256 test vector", async () => {
    // RFC 7636 Appendix B: verifier -> S256 challenge.
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const challenge = await Effect.runPromise(computeCodeChallenge(verifier));
    expect(challenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  test("generatePkce produces a Redacted 43-char base64url verifier and matching S256 challenge", async () => {
    const pkce = await Effect.runPromise(generatePkce());
    expect(Redacted.isRedacted(pkce.codeVerifier)).toBe(true);
    const raw = Redacted.value(pkce.codeVerifier);
    expect(raw).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(pkce.codeChallengeMethod).toBe("S256");
    expect(await Effect.runPromise(computeCodeChallenge(pkce.codeVerifier))).toBe(
      pkce.codeChallenge,
    );
  });

  test("generateState returns distinct high-entropy base64url strings", async () => {
    const [a, b] = await Promise.all([
      Effect.runPromise(generateState()),
      Effect.runPromise(generateState()),
    ]);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });
});

describe("createAuthorizationUrl", () => {
  test("enables PKCE (S256) and CSRF state by default per OAuth 2.1", async () => {
    const result = await Effect.runPromise(
      createAuthorizationUrl({
        authorizationEndpoint: "https://x.com/i/oauth2/authorize",
        clientId: "client-123",
        redirectUri: "https://app.example.com/callback",
        scopes: ["tweet.read", "users.read", "offline.access"],
        extraParams: { prompt: "consent" },
      }),
    );

    const parsed = new URL(result.url);
    expect(parsed.origin + parsed.pathname).toBe("https://x.com/i/oauth2/authorize");
    expect(parsed.searchParams.get("response_type")).toBe("code");
    expect(parsed.searchParams.get("client_id")).toBe("client-123");
    expect(parsed.searchParams.get("redirect_uri")).toBe("https://app.example.com/callback");
    expect(parsed.searchParams.get("scope")).toBe("tweet.read users.read offline.access");
    expect(parsed.searchParams.get("state")).toBe(result.state);
    expect(parsed.searchParams.get("code_challenge")).toBe(result.codeChallenge);
    expect(parsed.searchParams.get("code_challenge_method")).toBe("S256");
    expect(parsed.searchParams.get("prompt")).toBe("consent");
    expect(result.codeVerifier).toBeDefined();
    expect(Redacted.isRedacted(result.codeVerifier)).toBe(true);
  });

  test("allows disabling PKCE or state or reusing an explicit verifier", async () => {
    const legacy = await Effect.runPromise(
      createAuthorizationUrl({
        authorizationEndpoint: "https://auth.example.com/authorize",
        clientId: "cid",
        pkce: false,
        state: false,
      }),
    );
    const legacyUrl = new URL(legacy.url);
    expect(legacyUrl.searchParams.has("code_challenge")).toBe(false);
    expect(legacyUrl.searchParams.has("state")).toBe(false);
    expect(legacy.codeVerifier).toBeUndefined();
    expect(legacy.state).toBeUndefined();

    const custom = await Effect.runPromise(
      createAuthorizationUrl({
        authorizationEndpoint: "https://auth.example.com/authorize",
        clientId: "cid",
        state: "fixed-state",
        pkce: Redacted.make("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
      }),
    );
    expect(custom.state).toBe("fixed-state");
    expect(custom.codeChallenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  test("fails with InvalidInput on malformed URLs or empty clientId", async () => {
    const badEndpoint = await Effect.runPromise(
      Effect.flip(
        createAuthorizationUrl({
          authorizationEndpoint: "ftp://example.com/authorize",
          clientId: "cid",
        }),
      ),
    );
    expect(badEndpoint._tag).toBe("InvalidInput");

    const emptyClient = await Effect.runPromise(
      Effect.flip(
        createAuthorizationUrl({
          authorizationEndpoint: "https://auth.example.com/authorize",
          clientId: "",
        }),
      ),
    );
    expect(emptyClient._tag).toBe("InvalidInput");

    const badRedirect = await Effect.runPromise(
      Effect.flip(
        createAuthorizationUrl({
          authorizationEndpoint: "https://auth.example.com/authorize",
          clientId: "cid",
          redirectUri: "https://app.example.com/cb#frag",
        }),
      ),
    );
    expect(badRedirect._tag).toBe("InvalidInput");

    const plainHttp = await Effect.runPromise(
      Effect.flip(
        createAuthorizationUrl({
          authorizationEndpoint: "http://auth.example.com/authorize",
          clientId: "cid",
        }),
      ),
    );
    expect(plainHttp._tag).toBe("InvalidInput");

    const shortVerifier = await Effect.runPromise(
      Effect.flip(
        createAuthorizationUrl({
          authorizationEndpoint: "https://auth.example.com/authorize",
          clientId: "cid",
          pkce: "too-short",
        }),
      ),
    );
    expect(shortVerifier._tag).toBe("InvalidInput");

    const reservedExtra = await Effect.runPromise(
      Effect.flip(
        createAuthorizationUrl({
          authorizationEndpoint: "https://auth.example.com/authorize",
          clientId: "cid",
          extraParams: { state: "hijacked" },
        }),
      ),
    );
    expect(reservedExtra._tag).toBe("InvalidInput");

    const badByteLength = await Effect.runPromise(Effect.flip(generatePkce(16)));
    expect(badByteLength._tag).toBe("InvalidInput");
  });
});
