/**
 * Docker credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the current
 * credentials on every request (the protocol resolves it per request
 * on the calling fiber). The Engine API is typically unauthenticated over a
 * local socket or TCP port; an optional bearer token covers TLS-proxied
 * remotes. Registry auth is a per-call `X-Registry-Auth` header, not a
 * credential here.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule, type SdkError } from "@distilled.cloud/core/sdk-error";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Headers from "effect/http/Headers";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as Url from "effect/http/Url";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Order from "effect/Order";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Str from "effect/String";
import { DockerVersionNegotiationError } from "./errors.ts";
import * as Retry from "./retry.ts";

export const DEFAULT_API_BASE_URL = "http://localhost/v1.56";

export interface Config {
  readonly apiKey?: Redacted.Redacted<string>;
  readonly apiBaseUrl: string;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<Credentials, Effect.Effect<Config>>()(
    "DockerCredentials",
  ) {}

/** Layer from an optional API key + optional base URL. */
export const fromApiKey = (config: {
  readonly apiKey?: Redacted.Redacted<string>;
  readonly apiBaseUrl?: string;
}): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    Effect.succeed({
      apiKey: config.apiKey,
      apiBaseUrl: config.apiBaseUrl ?? DEFAULT_API_BASE_URL,
    }),
  );

/** Discover the highest mutually supported API version once when the layer
 * is built. The caller supplies an unversioned HTTP(S) endpoint, the maximum
 * version it wants to use and an HTTP client that does not internally follow
 * redirects or retry. All subsequent operations use the negotiated URL. */
export const fromNegotiatedApiKey = (config: {
  readonly apiBaseUrl: string;
  readonly maxApiVersion: string;
  readonly apiKey?: Redacted.Redacted<string>;
}): Layer.Layer<
  Credentials,
  ConfigError | SdkError | DockerVersionNegotiationError,
  HttpClient.HttpClient
> =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const invalidBase = () =>
        new ConfigError({
          message:
            "Docker apiBaseUrl must be an unversioned HTTP(S) URL without credentials, a query or a fragment",
        });
      const url = yield* Effect.fromResult(Url.fromString(config.apiBaseUrl)).pipe(
        Effect.mapError(invalidBase),
      );
      if (
        !/^https?:\/\/[^/\s@?#]+(?:\/|$)/i.test(config.apiBaseUrl) ||
        /[\s\\?#]/.test(config.apiBaseUrl) ||
        url.username ||
        url.password
      ) {
        return yield* invalidBase();
      }
      const path = Str.replace(url.pathname, /\/+$/, "");
      const decodedPath = yield* Schema.decodeUnknownEffect(Schema.StringFromUriComponent)(
        path,
      ).pipe(Effect.mapError(invalidBase));
      if (/\/v\d+\.\d+\/?$/i.test(decodedPath) || /%2f|%5c|%25/i.test(path)) {
        return yield* invalidBase();
      }
      if (config.apiKey !== undefined && url.protocol !== "https:") {
        return yield* new ConfigError({
          message: "Docker negotiation with an API key requires HTTPS",
        });
      }
      if (config.apiKey !== undefined) {
        const apiKey = config.apiKey;
        const invalidKey = () => new ConfigError({ message: "Invalid Docker bearer API key" });
        yield* Effect.try({ try: () => Redacted.value(apiKey), catch: invalidKey }).pipe(
          Effect.filterOrFail((value) => /^[A-Za-z0-9._~+/-]+=*$/.test(value), invalidKey),
        );
      }
      const apiBaseUrl = url.origin + path;

      // Use decimal components rather than floats (1.10 is newer than 1.9).
      // Construct the full schemas only when negotiating, not on import.
      const part = Schema.NumberFromString.pipe(Schema.decodeTo(Schema.Natural));
      const version = Schema.String.check(
        Schema.isPattern(/^[1-9]\d{0,15}\.(?:0|[1-9]\d{0,15})$/),
      ).pipe(Schema.decodeTo(Schema.TemplateLiteralParser([part, ".", part])));
      const maximum = yield* Schema.decodeUnknownEffect(version)(config.maxApiVersion).pipe(
        Effect.mapError(() => new ConfigError({ message: "Invalid Docker maxApiVersion" })),
      );

      const { systemVersion2 } = yield* loadModule(() => import("./services/docker.ts"));
      const response = yield* Effect.scoped(
        Effect.gen(function* () {
          const scope = yield* Effect.scope;
          const client = (yield* HttpClient.HttpClient).pipe(
            HttpClient.filterStatusOk,
            HttpClient.withScope,
            HttpClient.transformResponse(Effect.provideService(Scope.Scope, scope)),
          );
          const defaults = yield* Effect.serviceOption(FetchHttpClient.RequestInit);
          return yield* systemVersion2({}).pipe(
            Retry.none,
            Effect.provide(lenient),
            Effect.provide(fromApiKey({ apiBaseUrl, apiKey: config.apiKey })),
            Effect.provideService(HttpClient.HttpClient, client),
            Effect.provideService(FetchHttpClient.RequestInit, {
              ...Option.getOrElse(defaults, () => ({})),
              headers: undefined,
              redirect: "error",
            }),
            Effect.updateService(Headers.CurrentRedactedNames, (names) => [
              ...names,
              "authorization",
            ]),
            Effect.mapError(
              (error) =>
                new DockerVersionNegotiationError({
                  reason: "DiscoveryFailed",
                  ...(HttpClientError.isHttpClientError(error) && "response" in error.reason
                    ? { status: error.reason.response.status }
                    : {}),
                }),
            ),
          );
        }),
      );
      const versions = yield* Schema.decodeUnknownEffect(
        Schema.Struct({ ApiVersion: version, MinAPIVersion: version }),
      )(response).pipe(
        Effect.mapError(
          () => new DockerVersionNegotiationError({ reason: "InvalidDaemonVersion" }),
        ),
      );
      const order = Order.Tuple([Order.Number, Order.String, Order.Number]);
      const selected = Order.min(order)(maximum, versions.ApiVersion);
      if (Order.isLessThan(order)(versions.ApiVersion, versions.MinAPIVersion)) {
        return yield* new DockerVersionNegotiationError({ reason: "InvalidDaemonVersion" });
      }
      if (Order.isLessThan(order)(selected, versions.MinAPIVersion)) {
        return yield* new DockerVersionNegotiationError({ reason: "IncompatibleVersion" });
      }
      return Effect.succeed({
        apiBaseUrl: `${apiBaseUrl}/v${selected[0]}.${selected[2]}`,
        apiKey: config.apiKey,
      });
    }),
  );

/**
 * Reads DOCKER_API_KEY (optional) and DOCKER_API_BASE_URL (optional).
 * Defaults to {@link DEFAULT_API_BASE_URL} with no Authorization header.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.gen(function* () {
    const apiKey = yield* EffectConfig.get("DOCKER_API_KEY");
    return Effect.succeed({
      apiKey: apiKey ? Redacted.make(apiKey) : undefined,
      apiBaseUrl: (yield* EffectConfig.get("DOCKER_API_BASE_URL")) ?? DEFAULT_API_BASE_URL,
    });
  }),
);
