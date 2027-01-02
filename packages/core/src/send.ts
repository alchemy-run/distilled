/**
 * Send one HTTP request for an operation: `Telemetry.execute` (spans, trace
 * headers, debug output), plus the facts the retry layer reads after a
 * failure (see `./retry-state.ts`): which host the request went to, whether
 * it succeeded, and the response's bounded retry hint.
 *
 * Every protocol sends through this, so the retry budget and the
 * `x-amz-retry-after` / `x-distilled-retry-after` headers work for all of
 * them. A protocol that calls `client.execute` directly still retries, on
 * the plain backoff, outside the budget.
 *
 * A body it cannot send twice (the caller's own stream) makes the call
 * `oneShot`: the retry layer then never sends it again. A stream body is
 * one-shot unless the protocol says otherwise (S3 replays a Blob's stream).
 *
 * Redirects are followed here, not by `fetch`. `fetch` removes only
 * `Authorization` and `Cookie` when a redirect goes to another origin, so
 * an API key in `x-api-key`, `DD-API-KEY` or `X-Auth-Token` would reach the
 * new host. A hop to the same origin keeps every header; a hop to another
 * origin keeps only {@link CROSS_ORIGIN_HEADERS}. Every `HttpClient` gets
 * the same rule: the Node clients hand a `3xx` back too.
 */

import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Headers from "effect/http/Headers";
import * as HttpBody from "effect/http/HttpBody";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Url from "effect/http/Url";
import * as UrlParams from "effect/http/UrlParams";
import * as Option from "effect/Option";
import * as Record from "effect/Record";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import * as RetryState from "./retry-state.ts";
import * as Telemetry from "./telemetry.ts";

/** Redirects followed before the last `3xx` is returned as the response. */
export const MAX_REDIRECTS = 5;

/**
 * The only request headers a redirect to another origin keeps. Credentials,
 * signatures and provider headers are all dropped.
 */
export const CROSS_ORIGIN_HEADERS: ReadonlySet<string> = new Set([
  "accept",
  "accept-encoding",
  "accept-language",
  "cache-control",
  "content-language",
  "content-length",
  "content-type",
  "if-match",
  "if-modified-since",
  "if-none-match",
  "if-range",
  "if-unmodified-since",
  "range",
  "user-agent",
]);

// A browser returns an opaque response with no `Location` for
// `redirect: "manual"`, so there the browser's own redirect rule stays.
const isBrowser =
  typeof (globalThis as { document?: unknown }).document !== "undefined" ||
  typeof (globalThis as { importScripts?: unknown }).importScripts === "function";

/**
 * The caller's `RequestInit` with `redirect: "manual"`, unless the caller
 * chose a redirect mode. Only the fetch client reads it.
 */
const manualRedirects = (context: Context.Context<any>): globalThis.RequestInit | undefined => {
  if (isBrowser) return undefined;
  const init = Context.getOrUndefined(context, FetchHttpClient.RequestInit);
  return init?.redirect !== undefined ? undefined : { ...init, redirect: "manual" };
};

/**
 * The request for the next hop of a redirect, or `undefined` when the
 * response is not one to follow.
 */
const nextHop = (
  request: HttpClientRequest.HttpClientRequest,
  response: HttpClientResponse.HttpClientResponse,
  replayable: boolean,
): HttpClientRequest.HttpClientRequest | undefined => {
  const status = response.status;
  const location = response.headers.location;
  if (status < 300 || status >= 400 || status === 304 || location === undefined) return undefined;
  const parsed = Url.fromString(location, request.url);
  if (Result.isFailure(parsed)) return undefined;
  const url = parsed.success;
  url.hash = "";

  let method = request.method;
  let body = request.body;
  let headers = request.headers;
  if (
    ((status === 301 || status === 302) && method === "POST") ||
    (status === 303 && method !== "GET" && method !== "HEAD")
  ) {
    method = "GET";
    body = HttpBody.empty;
    headers = Headers.remove(headers, "content-type");
    headers = Headers.remove(headers, "content-length");
    headers = Headers.remove(headers, "content-encoding");
  } else if (body._tag !== "Empty" && !replayable) {
    // A 307 or 308 sends the body again, and the caller's stream is spent.
    return undefined;
  }
  // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `Url.fromString(location, request.url)` above parsed `request.url` as its base, so it is a URL
  if (url.origin !== new URL(request.url).origin) {
    headers = Headers.fromInput(
      Object.entries(headers).filter(([name]) => CROSS_ORIGIN_HEADERS.has(name)),
    );
  }
  // The `Location` as sent: a `URL` object would re-encode a signed query.
  return HttpClientRequest.makeWith(
    method,
    url.href,
    UrlParams.empty,
    Option.none(),
    headers,
    body,
  );
};

const redactRequest = (
  request: HttpClientRequest.HttpClientRequest,
  template: string | undefined,
): HttpClientRequest.HttpClientRequest => {
  const sensitive = Object.keys(request.headers).filter((name) => !CROSS_ORIGIN_HEADERS.has(name));
  const url = Url.fromString(request.url);
  const origin = Result.isSuccess(url) && url.success.origin !== "null" ? url.success.origin : "";
  return HttpClientRequest.makeWith(
    request.method,
    `${origin}${template ?? "/<redacted>"}`,
    UrlParams.empty,
    Option.none(),
    Headers.fromInput(Record.map(Headers.redact(request.headers, sensitive), String)),
    HttpBody.empty,
  );
};

const requestReasons = {
  TransportError: HttpClientError.TransportError,
  EncodeError: HttpClientError.EncodeError,
  InvalidUrlError: HttpClientError.InvalidUrlError,
};

const responseReasons = {
  StatusCodeError: HttpClientError.StatusCodeError,
  DecodeError: HttpClientError.DecodeError,
  EmptyBodyError: HttpClientError.EmptyBodyError,
};

const detachedResponse = (
  request: HttpClientRequest.HttpClientRequest,
  { status, headers, cookies, remoteAddress }: HttpClientResponse.HttpClientResponse,
): HttpClientResponse.HttpClientResponse =>
  Object.create(HttpClientResponse.fromWeb(request, new Response(null)), {
    status: { value: status, enumerable: true },
    headers: { value: headers, enumerable: true },
    cookies: { value: cookies, enumerable: true },
    remoteAddress: { value: remoteAddress, enumerable: true },
  });

const sentUrls = (request: HttpClientRequest.HttpClientRequest): ReadonlyArray<string> => {
  const url = Url.fromString(request.url);
  if (Result.isFailure(url)) return [request.url];
  const full = Url.make(request.url, request.urlParams, Option.getOrUndefined(request.hash));
  const { pathname, search, hash } = Result.isSuccess(full) ? full.success : url.success;
  const href = Result.isSuccess(full) ? full.success.href : url.success.href;
  const path = `${pathname}${search}`;
  return [href, hash === "" ? href : href.slice(0, -hash.length), request.url, path].filter(
    (text) => text.length > 1,
  );
};

const holdsUrl = (value: unknown, sent: ReadonlyArray<string>, depth = 0): boolean => {
  if (typeof value === "string") return sent.some((url) => value.includes(url));
  if (typeof value !== "object" || value === null || depth > 3) return false;
  return Reflect.ownKeys(value).some((key) =>
    holdsUrl(Reflect.getOwnPropertyDescriptor(value, key)?.value, sent, depth + 1),
  );
};

// A runtime's own error can hold the request URL: Bun's fetch error has it in `path`.
const redactCause = (cause: unknown, redactText: (text: string) => string, depth = 0): unknown => {
  if (typeof cause === "string") return redactText(cause);
  const redacted = new Error(cause instanceof Error ? redactText(cause.message) : "");
  if (cause instanceof Error) {
    redacted.name = cause.name;
    if (cause.cause !== undefined && depth < 3) {
      redacted.cause = redactCause(cause.cause, redactText, depth + 1);
    }
  }
  const code = (cause as { readonly code?: unknown } | null)?.code;
  if (typeof code === "string") Object.assign(redacted, { code });
  return redacted;
};

/** The error with no request body, every header outside {@link CROSS_ORIGIN_HEADERS} redacted, and the origin plus `template` (or `/<redacted>`) as its URL. */
export const withoutCredentials = (
  { reason }: HttpClientError.HttpClientError,
  template?: string,
): HttpClientError.HttpClientError => {
  const { cause, description } = reason;
  const request = redactRequest(reason.request, template);
  const sent = sentUrls(reason.request);
  const redactText = (text: string) =>
    sent.reduce((shown, url) => shown.replaceAll(url, request.url), text);
  const props = {
    request,
    ...(cause === undefined
      ? {}
      : { cause: holdsUrl(cause, sent) ? redactCause(cause, redactText) : cause }),
    ...(description === undefined ? {} : { description: redactText(description) }),
  };
  return new HttpClientError.HttpClientError({
    reason:
      "response" in reason
        ? new responseReasons[reason._tag]({
            ...props,
            response: detachedResponse(request, reason.response),
          })
        : new requestReasons[reason._tag](props),
  });
};

const redactBodyErrors = (
  response: HttpClientResponse.HttpClientResponse,
  template?: string,
): HttpClientResponse.HttpClientResponse => {
  const redact = (error: HttpClientError.HttpClientError) => withoutCredentials(error, template);
  return Object.create(response, {
    stream: { get: () => Stream.mapError(response.stream, redact) },
    arrayBuffer: { get: () => Effect.mapError(response.arrayBuffer, redact) },
    text: { get: () => Effect.mapError(response.text, redact) },
    json: { get: () => Effect.mapError(response.json, redact) },
    formData: { get: () => Effect.mapError(response.formData, redact) },
    urlParamsBody: { get: () => Effect.mapError(response.urlParamsBody, redact) },
  });
};

const unsendableHeader = (headers: Headers.Headers): string | undefined =>
  Object.keys(headers).find((name) =>
    /[\0\r\n]/.test(headers[name]!.replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, "")),
  );

const unsendable = (
  request: HttpClientRequest.HttpClientRequest,
): HttpClientError.HttpClientError | undefined => {
  const name = unsendableHeader(request.headers);
  return name === undefined
    ? undefined
    : new HttpClientError.HttpClientError({
        reason: new HttpClientError.EncodeError({
          request,
          description: `the ${name} header has a line break or a null character`,
        }),
      });
};

/** `client.execute(request)` whose errors, and its body's, hold no credentials. */
export const execute = (
  client: HttpClient.HttpClient,
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> =>
  Effect.suspend(() => {
    const refused = unsendable(request);
    return refused !== undefined
      ? Effect.fail(withoutCredentials(refused))
      : Effect.mapBoth(client.execute(request), {
          onFailure: (error) => withoutCredentials(error),
          onSuccess: (response) => redactBodyErrors(response),
        });
  });

/** `client.execute(request)` that follows redirects as {@link send} does: a hop to another origin keeps only {@link CROSS_ORIGIN_HEADERS}. */
export const followRedirects = <E, R>(
  client: HttpClient.HttpClient.With<E, R>,
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<HttpClientResponse.HttpClientResponse, E, R> =>
  Effect.flatMap(Effect.context<never>(), (context) => {
    const replayable = request.body._tag !== "Stream";
    const hop = (
      request: HttpClientRequest.HttpClientRequest,
      redirects: number,
    ): Effect.Effect<HttpClientResponse.HttpClientResponse, E, R> =>
      Effect.flatMap(client.execute(request), (response) => {
        const next = redirects < MAX_REDIRECTS ? nextHop(request, response, replayable) : undefined;
        return next === undefined ? Effect.succeed(response) : hop(next, redirects + 1);
      });
    const init = manualRedirects(context);
    const sent = hop(request, 0);
    return init === undefined
      ? sent
      : Effect.provideService(sent, FetchHttpClient.RequestInit, init);
  });

/** `template` is the operation's `T.Http` uri: an `HttpClientError` of the first hop shows it after the origin. */
export const send = (
  context: Context.Context<any>,
  client: HttpClient.HttpClient,
  request: HttpClientRequest.HttpClientRequest,
  oneShot?: boolean,
  template?: string,
): Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> => {
  const once = oneShot ?? request.body._tag === "Stream";
  const hop = (
    request: HttpClientRequest.HttpClientRequest,
    redirects: number,
  ): Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> => {
    const shown = redirects === 0 ? template : undefined;
    const redact = (error: HttpClientError.HttpClientError) => withoutCredentials(error, shown);
    // Inside `suspend`: the retry layer runs this same effect again for each
    // attempt, and each attempt must record its own request.
    return Effect.suspend(() => {
      RetryState.recordRequest(request.url, once);
      const refused = unsendable(request);
      if (refused !== undefined) return Effect.fail(redact(refused));
      return Effect.flatMap(
        Effect.mapError(Telemetry.execute(context, client, request), redact),
        (response) => {
          const next = redirects < MAX_REDIRECTS ? nextHop(request, response, !once) : undefined;
          if (next !== undefined) return hop(next, redirects + 1);
          RetryState.recordResponse(
            response.status,
            response.headers as Readonly<Record<string, string | undefined>>,
          );
          return Effect.succeed(redactBodyErrors(response, shown));
        },
      );
    });
  };
  const init = manualRedirects(context);
  const sent = hop(request, 0);
  return init === undefined ? sent : Effect.provideService(sent, FetchHttpClient.RequestInit, init);
};
