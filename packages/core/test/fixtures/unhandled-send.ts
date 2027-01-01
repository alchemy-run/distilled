import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Send from "../../src/send.ts";

const request = HttpClientRequest.get(process.env.TARGET_URL!).pipe(
  HttpClientRequest.setHeaders({
    authorization: `Bearer ${process.env.FAKE_TOKEN}`,
    "x-organization-uuid": process.env.FAKE_ORGANIZATION!,
  }),
);

void Effect.runPromise(
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient;
    const context = (yield* Effect.context<never>()) as Context.Context<any>;
    const response = yield* Send.send(context, client, request);
    return yield* response.text;
  }).pipe(Effect.provide(FetchHttpClient.layer)),
);
