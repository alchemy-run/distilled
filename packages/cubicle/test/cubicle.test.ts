import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { expect, test } from "vitest";
import * as Cubicle from "../src/index.ts";

const apiBaseUrl = "https://cubicle.test/base";
const apiKey = Cubicle.fromApiKey({ apiKey: Redacted.make("key"), apiBaseUrl });
const session = Cubicle.fromSessionToken({ sessionToken: Redacted.make("session"), apiBaseUrl });

const http = (response: () => Response) => {
  const seen: Array<readonly [string, string | undefined]> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) => {
      seen.push([request.url, request.headers.authorization]);
      return Effect.succeed(HttpClientResponse.fromWeb(request, response()));
    }),
  );
  return { seen, layer };
};

test.each([
  [apiKey, "Bearer key"],
  [session, "Bearer session"],
])("sends either token as a bearer and keeps Cubicle's message", async (credentials, header) => {
  const { seen, layer } = http(() =>
    Response.json({ error: { code: "not_found", message: "box not found" } }, { status: 404 }),
  );
  const error = await Effect.runPromise(
    Effect.flip(Cubicle.getBox({ box: "acme/job-1" })).pipe(Effect.provide([layer, credentials])),
  );
  expect(error).toMatchObject({ _tag: "NotFound", message: "box not found" });
  expect(seen).toEqual([[`${apiBaseUrl}/v1/boxes/acme%2Fjob-1`, header]]);
});

test("a public operation sends no token, and uses the layer's base URL", async () => {
  const { seen, layer } = http(() => Response.json({ deviceCode: "jvd_x", userCode: "BCDF-GHJK" }));
  await Effect.runPromise(Cubicle.startDeviceSignIn({}).pipe(Effect.provide([layer, apiKey])));
  await Effect.runPromise(Cubicle.startDeviceSignIn({}).pipe(Effect.provide(layer)));
  expect(seen).toEqual([
    [`${apiBaseUrl}/v1/auth/device`, undefined],
    [`${Cubicle.DEFAULT_API_BASE_URL}/v1/auth/device`, undefined],
  ]);
});

test("a missing key and a malformed base URL fail the layer", async () => {
  const build = (env: Record<string, string>) =>
    Effect.runPromise(
      Effect.flip(Effect.scoped(Layer.build(Cubicle.CredentialsFromEnv))).pipe(
        Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(env))),
      ),
    );
  expect((await build({}))._tag).toBe("ConfigError");
  expect((await build({ CB_SDK_API_KEY: "key", CB_SDK_API_URL: "nope" }))._tag).toBe("ConfigError");
});
