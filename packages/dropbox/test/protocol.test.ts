import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { expect, test } from "vitest";
import { fromAccessToken } from "../src/credentials.ts";
import * as Files from "../src/services/files.ts";
import * as Users from "../src/services/users.ts";

test("each server's operations go to its base URL, and the notify host gets no bearer", async () => {
  const seen: Array<{ url: string; authorization: string | undefined }> = [];
  const http = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request, url) =>
      Effect.sync(() => {
        seen.push({ url: url.toString(), authorization: request.headers["authorization"] });
        return HttpClientResponse.fromWeb(request, new Response("{}", { status: 200 }));
      }),
    ),
  );
  const layer = Layer.mergeAll(
    http,
    fromAccessToken({
      accessToken: Redacted.make("sl.token"),
      apiBaseUrl: "http://api.test",
      contentBaseUrl: "http://content.test",
      notifyBaseUrl: "http://notify.test",
    }),
  );

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* Users.getCurrentAccount({});
      yield* Files.upload({ dropboxAPIArg: { path: "/a.txt" }, body: new Uint8Array([1]) });
      yield* Files.listFolderLongpoll({ cursor: "c" });
    }).pipe(Effect.provide(layer)),
  );

  expect(seen).toEqual([
    { url: "http://api.test/2/users/get_current_account", authorization: "Bearer sl.token" },
    { url: "http://content.test/2/files/upload", authorization: "Bearer sl.token" },
    { url: "http://notify.test/2/files/list_folder/longpoll", authorization: undefined },
  ]);
});
