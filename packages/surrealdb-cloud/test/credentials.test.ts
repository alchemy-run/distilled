import { toBase64 } from "@distilled.cloud/core/base64";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import {
  Credentials,
  CredentialsFromEnv,
  fromAccessToken,
  fromPersonalAccessToken,
  fromSession,
} from "../src/credentials.ts";
import { TokenRequestFailed } from "../src/errors.ts";
import { listRegions } from "../src/services/cloud.ts";

interface Call {
  readonly method: string;
  readonly url: string;
  readonly authorization: string | undefined;
  readonly session: string | undefined;
  readonly body: string;
}

const fakeHttp = (reply: (call: Call) => { readonly status?: number; readonly json: unknown }) => {
  const calls: Array<Call> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request, url) =>
      Effect.gen(function* () {
        const call: Call = {
          method: request.method,
          url: url.toString(),
          authorization: request.headers.authorization,
          session: request.headers["x-cloud-token"],
          body:
            request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "",
        };
        calls.push(call);
        // Let every concurrent call reach the cold cache before the first answer.
        yield* Effect.sleep(5);
        const { status = 200, json } = reply(call);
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
  return { calls, layer };
};

const jwt = (name: string, expiresInS: number) =>
  `h.${toBase64(JSON.stringify({ name, exp: Math.floor(Date.now() / 1000) + expiresInS }))}.s`;

const isSignIn = (call: Call) => call.url.endsWith("/api/cloud/v0/signin");

describe("fromAccessToken", () => {
  test("signs in once for concurrent calls and sends both tokens", async () => {
    const access = jwt("access", 3600);
    const session = jwt("session", 3600);
    const http = fakeHttp((call) =>
      isSignIn(call) ? { json: { token: session, id: "u", provider: "auth0" } } : { json: [] },
    );

    await Effect.runPromise(
      Effect.all([listRegions({}), listRegions({}), listRegions({})], {
        concurrency: "unbounded",
      }).pipe(
        Effect.provide(
          fromAccessToken({
            accessToken: Effect.succeed(Redacted.make(access)),
            apiBaseUrl: "https://cloud.test",
          }),
        ),
        Effect.provide(http.layer),
      ),
    );

    const signIns = http.calls.filter(isSignIn);
    expect(signIns).toEqual([
      {
        method: "POST",
        url: "https://cloud.test/api/cloud/v0/signin",
        authorization: `Bearer ${access}`,
        session: undefined,
        body: JSON.stringify(access),
      },
    ]);
    const reads = http.calls.filter((call) => !isSignIn(call));
    expect(reads).toHaveLength(3);
    for (const read of reads) {
      expect(read.authorization).toBe(`Bearer ${access}`);
      expect(read.session).toBe(session);
    }
  });

  test.each([
    { expiring: "session", accessExp: 3600, sessionExp: 30 },
    { expiring: "access token", accessExp: 30, sessionExp: 3600 },
  ])("signs in again when the $expiring is about to expire", async ({ accessExp, sessionExp }) => {
    let logins = 0;
    const http = fakeHttp((call) =>
      isSignIn(call) ? { json: { token: jwt("session", sessionExp) } } : { json: [] },
    );

    await Effect.runPromise(
      Effect.andThen(listRegions({}), listRegions({})).pipe(
        Effect.provide(
          fromAccessToken({
            accessToken: Effect.sync(() => {
              logins += 1;
              return Redacted.make(jwt(`access-${logins}`, accessExp));
            }),
          }),
        ),
        Effect.provide(http.layer),
      ),
    );

    expect(logins).toBe(2);
    expect(http.calls.filter(isSignIn)).toHaveLength(2);
  });

  test("a refused sign-in fails the call with its status and no token", async () => {
    const http = fakeHttp(() => ({
      status: 401,
      json: { success: false, message: "Invalid or missing access token" },
    }));

    const error = await Effect.runPromise(
      listRegions({}).pipe(
        Effect.flip,
        Effect.provide(
          fromAccessToken({ accessToken: Effect.succeed(Redacted.make("secret-access-token")) }),
        ),
        Effect.provide(http.layer),
      ),
    );

    expect(error).toBeInstanceOf(TokenRequestFailed);
    expect(error).toMatchObject({ status: 401 });
    expect(error.message).toContain("Invalid or missing access token");
    expect(JSON.stringify(error)).not.toContain("secret-access-token");
  });
});

describe("configuration", () => {
  const build = (layer: typeof CredentialsFromEnv, env: Record<string, string> = {}) =>
    Effect.runPromise(
      Effect.flatten(Credentials).pipe(
        Effect.provide(layer),
        Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown(env)),
        Effect.match({ onFailure: (error) => error._tag, onSuccess: (config) => config }),
      ),
    );

  test("the environment gives a personal access token, or a login and its session", async () => {
    const pat = await build(CredentialsFromEnv, { SURREAL_CLOUD_TOKEN: "sdbp_x" });
    expect(pat).toMatchObject({ apiBaseUrl: "https://api.surrealdb.com" });
    expect(pat).not.toHaveProperty("sessionToken");

    const login = await build(CredentialsFromEnv, {
      SURREAL_CLOUD_TOKEN: "access",
      SURREAL_CLOUD_SESSION_TOKEN: "session",
      SURREAL_CLOUD_API: "http://127.0.0.1:9/",
    });
    expect(login).toMatchObject({ apiBaseUrl: "http://127.0.0.1:9" });
    expect(login).toHaveProperty("sessionToken");
  });

  test.each([
    ["no token", CredentialsFromEnv, {}],
    ["a blank token", CredentialsFromEnv, { SURREAL_CLOUD_TOKEN: " " }],
    [
      "a blank session",
      CredentialsFromEnv,
      { SURREAL_CLOUD_TOKEN: "access", SURREAL_CLOUD_SESSION_TOKEN: " " },
    ],
    [
      "an API origin with a path",
      CredentialsFromEnv,
      { SURREAL_CLOUD_TOKEN: "sdbp_x", SURREAL_CLOUD_API: "https://api.surrealdb.com/api" },
    ],
    ["an empty literal token", fromPersonalAccessToken({ token: Redacted.make("") }), {}],
    [
      "an empty literal session",
      fromSession({ accessToken: Redacted.make("access"), sessionToken: Redacted.make("") }),
      {},
    ],
  ])("%s fails the layer with ConfigError", async (_, layer, env) => {
    expect(await build(layer, env)).toBe("ConfigError");
  });
});
