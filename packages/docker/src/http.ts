/** Shared Engine HTTP policy and scoped requests. */

import * as API from "@distilled.cloud/core/api";
import { ConfigError } from "@distilled.cloud/core/config";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import { execute, withoutCredentials } from "@distilled.cloud/core/send";
import * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Url from "effect/http/Url";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Scope from "effect/Scope";
import * as Str from "effect/String";

/** The generic operation type does not separate encode and response errors.
 * Preserve known typed pre-send failures and never expose unknown material. */
export const encodeRequest = <I, O, E, R>(operation: API.OperationMethod<I, O, E, R>, input: I) =>
  API.encodeRequest(operation, input).pipe(
    Effect.mapError((error) => {
      if (
        error instanceof SdkError ||
        error instanceof ConfigError ||
        error instanceof InvalidInput
      ) {
        return error;
      }
      if (HttpClientError.isHttpClientError(error)) return withoutCredentials(error);
      return new SdkError({ message: "Could not encode Docker Engine request" });
    }),
  );

/** Keep Docker authorization headers out of opt-in HTTP span attributes,
 * including when a caller has replaced Effect's default redaction list.
 * The request itself still contains the original wire values. */
const redactDockerHeaders = Effect.updateService(Headers.CurrentRedactedNames, (names) => [
  ...names,
  "authorization",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-registry-auth",
  "x-registry-config",
]);

const requestPolicy = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  Effect.gen(function* () {
    const defaults = yield* Effect.serviceOption(FetchHttpClient.RequestInit);
    const init: globalThis.RequestInit = Option.getOrElse(defaults, () => ({}));
    return yield* effect.pipe(
      redactDockerHeaders,
      Effect.provideService(FetchHttpClient.RequestInit, {
        ...init,
        redirect: init.redirect === "error" ? "error" : "manual",
      }),
    );
  });

// A refused URL or header could itself carry confidential material. Preserve
// only the method and the known Engine origin, without headers or body.
export const deniedRequest = (request: HttpClientRequest.HttpClientRequest, origin: string) =>
  HttpClientRequest.makeWith(
    request.method,
    origin,
    HttpClientRequest.empty.urlParams,
    HttpClientRequest.empty.hash,
    HttpClientRequest.empty.headers,
    HttpClientRequest.empty.body,
  );

/** Protect every HTTP hop the supplied client receives, before sending it.
 * Custom transports must also honor the no-implicit-redirect contract. */
export const guardedHttpClient = (origin: string, client: HttpClient.HttpClient) =>
  client.pipe(
    HttpClient.mapRequestEffect((request) => {
      const url = Url.fromString(request.url);
      if (
        Result.isFailure(url) ||
        url.success.origin !== origin ||
        url.success.username ||
        url.success.password
      ) {
        return Effect.fail(
          new HttpClientError.HttpClientError({
            reason: new HttpClientError.InvalidUrlError({
              request: deniedRequest(request, origin),
              description: "Request outside the configured Docker Engine origin",
            }),
          }),
        );
      }
      return Effect.succeed(request);
    }),
    HttpClient.transformResponse(requestPolicy),
  );

/**
 * Bind response lifetime to the current scope, not the agent's lifetime.
 * Preserve caller Fetch options but refuse implicit redirect following.
 */
export const scopedHttpClient = Effect.gen(function* () {
  const client = yield* HttpClient.HttpClient;
  const scope = yield* Effect.scope;
  return HttpClient.transformResponse(HttpClient.withScope(client), (response) =>
    requestPolicy(response.pipe(Effect.provideService(Scope.Scope, scope))),
  );
});

/** Acquire a generated Engine request's native upgraded socket in the
 * caller's scope. A failed handshake closes its child scope immediately. */
export const openUpgrade = <I, O, E, R>(operation: API.OperationMethod<I, O, E, R>, input: I) =>
  Effect.gen(function* () {
    const connectionScope = yield* Scope.fork(yield* Effect.scope);
    return yield* Effect.gen(function* () {
      const client = yield* scopedHttpClient;
      const request = HttpClientRequest.upgrade(yield* encodeRequest(operation, input), "tcp");
      const response = yield* execute(client, request);
      if (response.status !== 101) {
        return yield* withoutCredentials(
          new HttpClientError.HttpClientError({
            reason: new HttpClientError.StatusCodeError({
              request,
              response,
              description: "Expected 101 Switching Protocols for Docker Engine",
            }),
          }),
        );
      }
      const normalizeToken = (token: string) => Str.toLowerCase(Str.trim(token));
      const connection = Arr.some(
        Str.split(response.headers.connection ?? "", ","),
        (token) => normalizeToken(token) === "upgrade",
      );
      if (!connection || normalizeToken(response.headers.upgrade ?? "") !== "tcp") {
        return yield* withoutCredentials(
          new HttpClientError.HttpClientError({
            reason: new HttpClientError.DecodeError({
              request,
              response,
              description: "Invalid Docker Engine TCP upgrade response",
            }),
          }),
        );
      }
      return yield* response.upgrade.pipe(Effect.mapError(withoutCredentials));
    }).pipe(
      Effect.provideService(Scope.Scope, connectionScope),
      Effect.onExit((exit) =>
        Exit.isFailure(exit) ? Scope.close(connectionScope, exit) : Effect.void,
      ),
    );
  });
