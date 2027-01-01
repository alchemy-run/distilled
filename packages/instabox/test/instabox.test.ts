import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Socket from "effect/socket/Socket";
import { expect, test } from "vitest";
import * as Instabox from "../src/index.ts";
import { authProviders } from "../src/services/auth.ts";
import { getMachine } from "../src/services/machines.ts";
import { openDesktopLink, openTerminal } from "../src/sockets.ts";

const apiBaseUrl = "https://instabox.test/base";
const apiKey = Instabox.fromApiKey({ apiKey: Redacted.make("key"), apiBaseUrl });
const accessToken = Instabox.fromAccessToken({ accessToken: Redacted.make("session"), apiBaseUrl });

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

const notFound = () =>
  Response.json({ error: { code: "not_found", message: "no such sandbox" } }, { status: 404 });

test.each([
  [apiKey, "Bearer key"],
  [accessToken, "Bearer session"],
])("sends either token as a bearer and keeps Instabox's message", async (credentials, header) => {
  const { seen, layer } = http(notFound);
  const error = await Effect.runPromise(
    Effect.flip(getMachine({ id: "box" })).pipe(Effect.provide([layer, credentials])),
  );
  expect(error).toMatchObject({ _tag: "NotFound", message: "no such sandbox" });
  expect(seen).toEqual([[`${apiBaseUrl}/v1/machines/box`, header]]);
});

test("a public operation sends no token, and uses the layer's base URL", async () => {
  const { seen, layer } = http(() => Response.json({ providers: [] }));
  await Effect.runPromise(authProviders({}).pipe(Effect.provide([layer, apiKey])));
  await Effect.runPromise(authProviders({}).pipe(Effect.provide(layer)));
  expect(seen).toEqual([
    [`${apiBaseUrl}/auth/providers`, undefined],
    [`${Instabox.DEFAULT_API_BASE_URL}/auth/providers`, undefined],
  ]);
});

test("a missing key and a malformed base URL fail the layer", async () => {
  const build = (env: Record<string, string>) =>
    Effect.runPromise(
      Effect.flip(Effect.scoped(Layer.build(Instabox.CredentialsFromEnv))).pipe(
        Effect.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(env))),
      ),
    );
  expect((await build({}))._tag).toBe("ConfigError");
  expect((await build({ INSTABOX_API_KEY: "key", INSTABOX_API_URL: "nope" }))._tag).toBe(
    "ConfigError",
  );
});

/** An open socket that replays `frames` once someone listens, and records what it is sent. */
const webSocket = (frames: ReadonlyArray<string | Uint8Array<ArrayBuffer>>) => {
  const dials: Array<readonly [string, unknown]> = [];
  const sent: unknown[] = [];
  const layer = Layer.succeed(Socket.WebSocketConstructor, (url, options) => {
    dials.push([url, options]);
    const target = new EventTarget();
    return Object.assign(target, {
      readyState: 1,
      binaryType: "arraybuffer",
      send: (data: unknown) => void sent.push(data),
      close: () => {},
      addEventListener: (type: string, listener: any, opts?: any) => {
        target.constructor.prototype.addEventListener.call(target, type, listener, opts);
        if (type === "message") {
          queueMicrotask(() =>
            frames.forEach((data) => target.dispatchEvent(new MessageEvent("message", { data }))),
          );
        }
      },
    }) as unknown as Socket.WebSocketLike;
  });
  return { dials, sent, layer };
};

test("a terminal decodes the server's messages and resizes", async () => {
  const session = { type: "session", session: "main", persistent: true };
  const { dials, sent, layer } = webSocket([JSON.stringify(session), new Uint8Array([104, 105])]);
  const frames = await Effect.runPromise(
    Effect.gen(function* () {
      const terminal = yield* openTerminal({ id: "box", cols: 120, wake: "0" });
      yield* terminal.resize(100, 30);
      const first = yield* terminal.pull;
      return first.length > 1 ? first : [...first, ...(yield* terminal.pull)];
    }).pipe(Effect.scoped, Effect.provide([layer, apiKey])),
  );
  expect(frames).toEqual([session, new Uint8Array([104, 105])]);
  expect(sent).toEqual(['{"type":"resize","cols":100,"rows":30}']);
  expect(dials).toEqual([
    [
      "wss://instabox.test/base/v1/machines/box/terminal?cols=120&wake=0",
      { protocols: undefined, headers: { Authorization: "Bearer key" } },
    ],
  ]);
});

test("a desktop link dials with its token alone", async () => {
  const { dials, layer } = webSocket([]);
  await Effect.runPromise(
    openDesktopLink({ id: "box", desktopToken: Redacted.make("link") }).pipe(
      Effect.scoped,
      Effect.provide([layer, apiKey]),
    ),
  );
  expect(dials).toEqual([
    [
      "wss://instabox.test/base/v1/machines/box/vnc",
      ["instabox-desktop.v1", "instabox-token.link"],
    ],
  ]);
});
