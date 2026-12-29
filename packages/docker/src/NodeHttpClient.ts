/**
 * Node/Bun transport for the generated Docker Engine SDK.
 *
 * Endpoint policy and version negotiation live in Endpoint; this module
 * supplies Effect's scoped Node HTTP agent and the host-specific defaults.
 * SSH and Docker CLI contexts require a different transport.
 */

import { validateHeaderName, validateHeaderValue } from "node:http";
import { homedir } from "node:os";
import { createSecureContext } from "node:tls";
import { reveal } from "@distilled.cloud/core/redacted";
import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodeHttpClient from "@effect/platform-node/NodeHttpClient";
import * as NodePath from "@effect/platform-node/NodePath";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Url from "effect/http/Url";
import * as Layer from "effect/Layer";
import type * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import { fromApiKey } from "./credentials.ts";
import * as Endpoint from "./Endpoint.ts";
import { redactDockerHeaders } from "./http.ts";

export { DockerEndpointError, UnixSocketOptions } from "./Endpoint.ts";

type NativeTlsOptions = Pick<
  NodeHttpClient.HttpAgentOptions,
  "ca" | "cert" | "key" | "servername" | "rejectUnauthorized"
>;

/**
 * TCP endpoint with optional standard TLS options. Redacted PEM keys are
 * accepted alongside the original Node TLS key type for compatibility.
 */
export interface TcpOptions {
  /** HTTP(S) origin, e.g. https://docker.example.com:2376. */
  readonly origin: string;
  /** Default: negotiate with the daemon. An explicit version disables probing. */
  readonly apiVersion?: "auto" | string;
  /** Optional bearer token for an authenticated HTTPS Engine proxy. */
  readonly apiKey?: Redacted.Redacted<string>;
  readonly tls?: Omit<NativeTlsOptions, "key"> & {
    readonly key?: NativeTlsOptions["key"] | Redacted.Redacted<string>;
  };
}

/** Docker's documented DOCKER_HOST schemes, with opt-in TLS configuration. */
export interface DockerHostOptions {
  readonly host: string;
  readonly apiVersion?: "auto" | string;
  readonly apiKey?: Redacted.Redacted<string>;
  readonly tls?: TcpOptions["tls"];
}

// The native agent owns one Engine authority, especially when it carries a
// client TLS identity. Core redirect handling can replay a body on a 307/308,
// so validate every actual hop before the agent opens a connection.
const guardedHttp = (origin: string, agent: NodeHttpClient.HttpAgentOptions) =>
  Layer.effect(
    HttpClient.HttpClient,
    Effect.map(HttpClient.HttpClient, (client) =>
      client.pipe(
        HttpClient.mapRequestEffect((request) => {
          // Report the method and configured origin only on refusal: an invalid
          // header or redirect URL itself may contain confidential material.
          const denied = HttpClientRequest.makeWith(
            request.method,
            origin,
            HttpClientRequest.empty.urlParams,
            HttpClientRequest.empty.hash,
            HttpClientRequest.empty.headers,
            HttpClientRequest.empty.body,
          );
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
                  request: denied,
                  description: "Request outside the configured Docker Engine origin",
                }),
              }),
            );
          }
          // Node's request constructor can throw synchronously for invalid
          // headers. Use its native validators inside the typed error channel.
          return Effect.try({
            try: () => {
              for (const [name, value] of Object.entries(request.headers)) {
                validateHeaderName(name);
                validateHeaderValue(name, value);
              }
              return request;
            },
            catch: () =>
              new HttpClientError.HttpClientError({
                reason: new HttpClientError.EncodeError({
                  request: denied,
                  description: "Invalid Docker Engine request header",
                }),
              }),
          });
        }),
        HttpClient.transformResponse(redactDockerHeaders),
      ),
    ),
  ).pipe(Layer.provide(NodeHttpClient.layerNodeHttpOptions(agent)));

const makeLayer = (
  endpoint: Endpoint.HttpEndpointOptions,
  agent: NodeHttpClient.HttpAgentOptions,
) => Layer.provideMerge(Endpoint.layerCredentials(endpoint), guardedHttp(endpoint.origin, agent));

/**
 * A complete Effect Layer for the existing Docker Engine operations.
 * The request URL controls the request path and Host header; the connection
 * itself goes through the provided Unix socket or Windows named pipe.
 */
export const layerUnixSocket = (options: Endpoint.UnixSocketOptions) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const config = yield* Endpoint.resolveUnixSocket(options);
      if (config.apiBaseUrl !== undefined || config.apiVersion === undefined) {
        return Layer.mergeAll(
          guardedHttp(config.origin, { socketPath: config.socketPath }),
          fromApiKey({ apiBaseUrl: config.apiBaseUrl }),
        );
      }
      return makeLayer(
        { origin: "http://localhost", apiVersion: config.apiVersion },
        { socketPath: config.socketPath },
      );
    }),
  );

// Node's HTTPS agent constructs its TLS context on demand. Build a secure
// context at Layer setup to type failures from malformed key/cert material,
// and reuse it for requests. Trust and hostname validation still occur at
// the handshake; a syntactically acceptable CA is not a verified peer.
const tlsAgent = (tls: NonNullable<TcpOptions["tls"]>) =>
  Effect.try({
    try: (): NodeHttpClient.HttpAgentOptions => {
      const secureContext = createSecureContext({
        ca: tls.ca,
        cert: tls.cert,
        key: reveal(tls.key),
      });
      return {
        secureContext,
        servername: tls.servername,
        rejectUnauthorized: tls.rejectUnauthorized,
      };
    },
    catch: () => Endpoint.invalidConfig("InvalidTlsConfiguration"),
  });

/** Connect to a TCP Engine endpoint; TLS verification is enabled by default. */
export const layerTcp = (options: TcpOptions) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const endpoint = yield* Endpoint.resolveHttpEndpoint(options);
      if (options.tls !== undefined && !endpoint.origin.startsWith("https://")) {
        return yield* Endpoint.invalidConfig("InvalidHost");
      }
      const agent = options.tls === undefined ? {} : yield* tlsAgent(options.tls);
      return makeLayer(endpoint, agent);
    }),
  );

/** Interpret a Docker Engine endpoint without spawning the Docker CLI. */
export const layerDockerHost = (options: DockerHostOptions) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const endpoint = yield* Endpoint.resolveDockerHost({
        host: options.host,
        tls: options.tls !== undefined,
        apiKey: options.apiKey,
      });
      if (endpoint._tag === "Socket") {
        return layerUnixSocket({
          socketPath: endpoint.socketPath,
          apiVersion: options.apiVersion ?? "auto",
        });
      }
      return layerTcp({
        origin: endpoint.origin,
        tls: options.tls,
        apiVersion: options.apiVersion,
        apiKey: options.apiKey,
      });
    }),
  );

/**
 * Resolve connection variables once at Layer construction, including the
 * caller's ConfigProvider. Supply native Path/FileSystem and host defaults
 * here; Endpoint.resolveEnvironment can be used with other implementations.
 */
export const layerFromEnvironment = (
  options: {
    readonly env?: Readonly<Record<string, string | undefined>>;
  } = {},
) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const homeDirectory = yield* Effect.try({
        try: homedir,
        catch: () => Endpoint.invalidConfig("InvalidContextConfiguration"),
      });
      const resolved = yield* Endpoint.resolveEnvironment({
        homeDirectory,
        defaultHost:
          process.platform === "win32"
            ? "npipe:////./pipe/docker_engine"
            : "unix:///var/run/docker.sock",
        env: options.env,
      }).pipe(Effect.provide(Layer.merge(NodeFileSystem.layer, NodePath.layer)));
      return layerDockerHost(resolved);
    }),
  );
