import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  Credentials,
  CredentialsFromEnv,
  DEFAULT_API_BASE_URL,
  fromAccessToken,
  fromRefreshToken,
} from "../src/credentials.ts";

const APP_KEY = "app-key-123";
const APP_SECRET = "app-secret-do-not-leak";
const REFRESH_TOKEN = "refresh-token-do-not-leak";

interface Captured {
  readonly url: string;
  readonly authorization: string | undefined;
  readonly contentType: string | undefined;
  readonly body: URLSearchParams;
}

interface Reply {
  readonly status?: number;
  readonly json?: unknown;
  readonly delayMs?: number;
}

const fakeHttp = (route: (index: number) => Reply) => {
  const calls: Array<Captured> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request, url) =>
      Effect.gen(function* () {
        const index = calls.length;
        calls.push({
          url: url.toString(),
          authorization: request.headers["authorization"],
          contentType: request.headers["content-type"],
          body: new URLSearchParams(
            request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "",
          ),
        });
        const reply = route(index);
        if (reply.delayMs !== undefined) yield* Effect.sleep(reply.delayMs);
        return HttpClientResponse.fromWeb(
          request,
          new Response(JSON.stringify(reply.json ?? {}), {
            status: reply.status ?? 200,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    ),
  );
  return { calls, layer };
};

const token = (index: number, expiresIn = 14400): Reply => ({
  json: { access_token: `sl.access-${index + 1}`, token_type: "bearer", expires_in: expiresIn },
});

const refreshLayer = fromRefreshToken({
  clientId: APP_KEY,
  clientSecret: Redacted.make(APP_SECRET),
  refreshToken: Redacted.make(REFRESH_TOKEN),
});

/** The `Credentials` service: the effect a call runs to resolve them. */
const service = Effect.gen(function* () {
  return yield* Credentials;
});

/** The service, from a layer built on `http`. */
const resolver = <E>(
  layer: Layer.Layer<Credentials, E, HttpClient.HttpClient>,
  http: Layer.Layer<HttpClient.HttpClient>,
) => Effect.runPromise(service.pipe(Effect.provide(Layer.provide(layer, http))));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("refresh-token credentials", () => {
  test("posts the refresh token to /oauth2/token and keeps the access token until 5 minutes before it expires", async () => {
    const http = fakeHttp((index) => token(index));
    const resolve = await resolver(refreshLayer, http.layer);
    const start = Date.now();
    const now = vi.spyOn(Date, "now").mockReturnValue(start);

    const first = await Effect.runPromise(resolve);
    now.mockReturnValue(start + (14400 - 300 - 1) * 1000);
    const cached = await Effect.runPromise(resolve);
    now.mockReturnValue(start + (14400 - 300 + 1) * 1000);
    const refreshed = await Effect.runPromise(resolve);

    expect(http.calls).toHaveLength(2);
    const call = http.calls[0]!;
    expect(call.url).toBe(`${DEFAULT_API_BASE_URL}/oauth2/token`);
    expect(call.authorization).toBeUndefined();
    expect(call.contentType).toBe("application/x-www-form-urlencoded");
    expect(Object.fromEntries(call.body)).toEqual({
      grant_type: "refresh_token",
      refresh_token: REFRESH_TOKEN,
      client_id: APP_KEY,
      client_secret: APP_SECRET,
    });
    expect(Redacted.value(first.accessToken)).toBe("sl.access-1");
    expect(Redacted.value(cached.accessToken)).toBe("sl.access-1");
    expect(Redacted.value(refreshed.accessToken)).toBe("sl.access-2");
    expect(String(first.accessToken)).not.toContain("sl.access-1");
  });

  test("a PKCE app sends no client_secret", async () => {
    const http = fakeHttp((index) => token(index));
    const resolve = await resolver(
      fromRefreshToken({ clientId: APP_KEY, refreshToken: Redacted.make(REFRESH_TOKEN) }),
      http.layer,
    );
    await Effect.runPromise(resolve);
    expect(http.calls[0]!.body.has("client_secret")).toBe(false);
  });

  test("20 concurrent calls on a cold cache share one token request", async () => {
    const http = fakeHttp((index) => ({ ...token(index), delayMs: 30 }));
    const resolve = await resolver(refreshLayer, http.layer);
    const all = await Effect.runPromise(
      Effect.all(
        Array.from({ length: 20 }, () => resolve),
        { concurrency: "unbounded" },
      ),
    );
    expect(http.calls).toHaveLength(1);
    for (const creds of all) expect(Redacted.value(creds.accessToken)).toBe("sl.access-1");
  });

  test("a refused token request fails the call with TokenRequestFailed and is not cached", async () => {
    const http = fakeHttp((index) =>
      index === 0
        ? {
            status: 400,
            json: {
              error: "invalid_grant",
              error_description: "refresh token is invalid or revoked",
            },
          }
        : token(index),
    );
    const resolve = await resolver(refreshLayer, http.layer);
    const error = await Effect.runPromise(Effect.flip(resolve));
    const recovered = await Effect.runPromise(resolve);

    expect(error._tag).toBe("TokenRequestFailed");
    expect("status" in error && error.status).toBe(400);
    expect(error.message).toContain("refresh token is invalid or revoked");
    for (const secret of [APP_SECRET, REFRESH_TOKEN]) {
      expect(error.message).not.toContain(secret);
      expect(JSON.stringify(error)).not.toContain(secret);
      expect(String(error)).not.toContain(secret);
    }
    expect(Redacted.value(recovered.accessToken)).toBe("sl.access-2");
    expect(http.calls).toHaveLength(2);
  });
});

describe("configuration", () => {
  const fromEnv = (env: Record<string, string>) =>
    Effect.runPromise(
      service.pipe(
        Effect.provide(
          Layer.provide(
            CredentialsFromEnv,
            Layer.mergeAll(
              Layer.succeed(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown(env)),
              fakeHttp((index) => token(index)).layer,
            ),
          ),
        ),
        Effect.flip,
      ),
    );

  test.each([
    ["no credentials", {}],
    [
      "both methods",
      {
        DROPBOX_ACCESS_TOKEN: "sl.a",
        DROPBOX_APP_KEY: APP_KEY,
        DROPBOX_REFRESH_TOKEN: REFRESH_TOKEN,
      },
    ],
    [
      "an app key without a refresh token",
      { DROPBOX_APP_KEY: APP_KEY, DROPBOX_APP_SECRET: APP_SECRET },
    ],
    [
      "a base URL that is not http(s)",
      { DROPBOX_ACCESS_TOKEN: "sl.a", DROPBOX_CONTENT_BASE_URL: "ftp://content.example" },
    ],
  ])("the environment with %s fails the layer with ConfigError", async (_, env) => {
    const error = await fromEnv(env);
    expect(error._tag).toBe("ConfigError");
    for (const secret of [APP_SECRET, REFRESH_TOKEN]) {
      expect(String(error)).not.toContain(secret);
    }
  });

  test("an empty refresh token or access token fails the layer with ConfigError", async () => {
    const http = fakeHttp((index) => token(index));
    const empty = await Effect.runPromise(
      Effect.flip(
        Effect.provide(
          service,
          Layer.provide(
            fromRefreshToken({ clientId: APP_KEY, refreshToken: Redacted.make(" ") }),
            http.layer,
          ),
        ),
      ),
    );
    const emptyAccess = await Effect.runPromise(
      Effect.flip(Effect.provide(service, fromAccessToken({ accessToken: Redacted.make("") }))),
    );
    expect(empty._tag).toBe("ConfigError");
    expect(emptyAccess._tag).toBe("ConfigError");
    expect(http.calls).toHaveLength(0);
  });

  test("an access token is used as given, with the base URLs trimmed", async () => {
    const resolve = await Effect.runPromise(
      Effect.provide(
        service,
        fromAccessToken({
          accessToken: Redacted.make("sl.given"),
          contentBaseUrl: "http://localhost:8080/",
        }),
      ),
    );
    const creds = await Effect.runPromise(resolve);
    expect(Redacted.value(creds.accessToken)).toBe("sl.given");
    expect(creds.apiBaseUrl).toBe(DEFAULT_API_BASE_URL);
    expect(creds.contentBaseUrl).toBe("http://localhost:8080");
  });
});
