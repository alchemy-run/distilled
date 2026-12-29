/** Scope one Engine request and refuse implicit Fetch redirects. */

import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Scope from "effect/Scope";

/** Keep Docker authorization headers out of opt-in HTTP span attributes,
 * including when a caller has replaced Effect's default redaction list.
 * The request itself still contains the original wire values. */
export const redactDockerHeaders = Effect.updateService(Headers.CurrentRedactedNames, (names) => [
  ...names,
  "authorization",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-registry-auth",
  "x-registry-config",
]);

/**
 * Bind response lifetime to the current scope, not the agent's lifetime.
 * Preserve caller Fetch options but refuse redirect following at the transport
 * boundary. Injected clients must likewise not implement their own redirects.
 */
export const scopedHttpClient = Effect.gen(function* () {
  const client = yield* HttpClient.HttpClient;
  const scope = yield* Effect.scope;
  const defaults = yield* Effect.serviceOption(FetchHttpClient.RequestInit);
  const init = {
    ...Option.getOrElse(defaults, () => ({})),
    redirect: "manual" as const,
  };
  return HttpClient.transformResponse(HttpClient.withScope(client), (response) =>
    response.pipe(
      redactDockerHeaders,
      Effect.provideService(Scope.Scope, scope),
      Effect.provideService(FetchHttpClient.RequestInit, init),
    ),
  );
});
