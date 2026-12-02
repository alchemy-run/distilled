import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Credentials from "../src/credentials.ts";
import * as Retry from "../src/retry.ts";

export interface Sent {
  readonly method: string;
  readonly url: URL;
  readonly headers: Readonly<Record<string, string>>;
  readonly request: HttpClientRequest.HttpClientRequest;
}

const urlOf = (request: HttpClientRequest.HttpClientRequest): URL => {
  const url = new URL(request.url);
  for (const [key, value] of request.urlParams) {
    url.searchParams.append(key, typeof value === "string" ? value : Redacted.value(value));
  }
  return url;
};

/** An `HttpClient` answering with `handler`, recording each request. */
export const mockClient = (
  handler: (sent: Sent) => Response | Promise<Response>,
): { readonly layer: Layer.Layer<HttpClient.HttpClient>; readonly sent: Array<Sent> } => {
  const sent: Array<Sent> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.promise(async () => {
        const entry: Sent = {
          method: request.method,
          url: urlOf(request),
          headers: request.headers,
          request,
        };
        sent.push(entry);
        return HttpClientResponse.fromWeb(request, await handler(entry));
      }),
    ),
  );
  return { layer, sent };
};

/** `fromApiKey` credentials scoped to sandbox `sbx`, with retries off. */
export const sandboxCredentials = (
  overrides: Partial<Credentials.ApiKeyConfig> = {},
): Layer.Layer<Credentials.Credentials, never> =>
  Layer.orDie(
    Credentials.fromApiKey({
      apiKey: Redacted.make("key-123"),
      apiBaseUrl: "https://api.example.test",
      sandboxId: "sbx",
      ...overrides,
    }),
  );

export const noRetry = Layer.succeed(Retry.Retry, { while: () => false });

/** The typed failure of `exit`, or `undefined`; a defect fails the test. */
export const failureOf = <A, E>(exit: Exit.Exit<A, E>): E | undefined => {
  if (Exit.isSuccess(exit)) return undefined;
  if (Cause.hasDies(exit.cause)) throw new Error(`defect: ${Cause.pretty(exit.cause)}`);
  const error = Cause.findErrorOption(exit.cause);
  return error._tag === "Some" ? error.value : undefined;
};

export const sseResponse = (chunks: ReadonlyArray<string | Uint8Array>, init: ResponseInit = {}) =>
  new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk);
        }
        controller.close();
      },
    }),
    { status: 200, headers: { "content-type": "text/event-stream" }, ...init },
  );
