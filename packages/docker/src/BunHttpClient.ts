/**
 * Native Bun transport for Docker Engine REST and streamed HTTP responses.
 * Bun's Fetch client cannot hand over an upgraded TCP socket. Use the Node
 * adapter on Bun for attached exec or live attach.
 */

import { homedir } from "node:os";
import { createSecureContext } from "node:tls";
import { reveal } from "@distilled.cloud/core/redacted";
import * as BunFileSystem from "@effect/platform-bun/BunFileSystem";
import * as BunHttpClient from "@effect/platform-bun/BunHttpClient";
import * as BunPath from "@effect/platform-bun/BunPath";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import type * as Redacted from "effect/Redacted";
import * as Str from "effect/String";
import { fromApiKey } from "./credentials.ts";
import * as Endpoint from "./Endpoint.ts";
import { guardedHttpClient } from "./http.ts";
import { validateNativeHeaders } from "./nativeHeaders.ts";

export { DockerEndpointError, UnixSocketOptions } from "./Endpoint.ts";

/** Shared PEM-based TLS settings supported by native Bun Fetch. */
export interface TlsOptions {
  readonly ca?: string;
  readonly cert?: string;
  readonly key?: string | Redacted.Redacted<string>;
  readonly rejectUnauthorized?: boolean;
}

export interface TcpOptions extends Endpoint.HttpEndpointOptions {
  readonly tls?: TlsOptions;
}

export interface DockerHostOptions {
  readonly host: string;
  readonly apiVersion?: "auto" | string;
  readonly apiKey?: Redacted.Redacted<string>;
  readonly tls?: TlsOptions;
}

// Node's Fetch silently ignores Bun-only routing options. Reject an
// unsupported host at setup, never fall back to a different transport.
const requireBun = Effect.suspend(() =>
  process.versions.bun === undefined ? Endpoint.invalidConfig("UnsupportedRuntime") : Effect.void,
);

const nativeHttp = (origin: string, unix: string | undefined, tls: BunHttpClient.Options["tls"]) =>
  Layer.effect(
    HttpClient.HttpClient,
    Effect.map(HttpClient.HttpClient, HttpClient.mapRequestEffect(validateNativeHeaders(origin))),
  ).pipe(
    Layer.provide(
      BunHttpClient.layerOptions({
        unix,
        tls,
        // Native options win over ambient RequestInit. An inherited proxy, Unix
        // socket, client certificate, connection pool or headers could select
        // another Engine or disclose credentials. Keep only the request headers.
        proxy: false,
        session: undefined,
        headers: undefined,
        redirect: "manual",
        verbose: false,
        s3: undefined,
        protocol: undefined,
      }),
    ),
  );

/** Supply the native Bun HTTP client for an absolute Unix socket. Named
 * pipes are unsupported; use an explicit compatible transport instead. */
export const layerUnixSocket = (options: Endpoint.UnixSocketOptions) =>
  Layer.unwrap(
    Effect.gen(function* () {
      yield* requireBun;
      const config = yield* Endpoint.resolveUnixSocket(options);
      if (!Str.startsWith(config.socketPath, "/")) {
        return yield* Endpoint.invalidConfig("UnsupportedHost");
      }
      const native = nativeHttp(config.origin, config.socketPath, undefined);
      if (config.apiBaseUrl !== undefined || config.apiVersion === undefined) {
        const guarded = Layer.effect(
          HttpClient.HttpClient,
          Effect.map(HttpClient.HttpClient, (client) => guardedHttpClient(config.origin, client)),
        ).pipe(Layer.provide(native));
        return Layer.mergeAll(guarded, fromApiKey({ apiBaseUrl: config.apiBaseUrl }));
      }
      return Endpoint.layer({ origin: config.origin, apiVersion: config.apiVersion }).pipe(
        Layer.provide(native),
      );
    }),
  );

// Bun Fetch uses PEM options rather than a preconstructed secure context.
// Its native Node-compatible TLS context validates the certificate/key
// material at setup; the actual Fetch connection still verifies peer trust.
const tlsOptions = (tls: TlsOptions) =>
  Effect.try({
    try: () => {
      const options = {
        ca: tls.ca,
        cert: tls.cert,
        key: reveal(tls.key),
        rejectUnauthorized: tls.rejectUnauthorized,
      };
      createSecureContext(options);
      return options;
    },
    catch: () => Endpoint.invalidConfig("InvalidTlsConfiguration"),
  });

/** Native Bun Fetch over HTTP(S), including PEM-based mutual TLS. */
export const layerTcp = (options: TcpOptions) =>
  Layer.unwrap(
    Effect.gen(function* () {
      yield* requireBun;
      const endpoint = yield* Endpoint.resolveHttpEndpoint(options);
      if (options.tls !== undefined && !Str.startsWith(endpoint.origin, "https://")) {
        return yield* Endpoint.invalidConfig("InvalidHost");
      }
      const tls = options.tls === undefined ? undefined : yield* tlsOptions(options.tls);
      return Endpoint.layer(endpoint).pipe(
        Layer.provide(nativeHttp(endpoint.origin, undefined, tls)),
      );
    }),
  );

/** Interpret Docker's Engine host schemes through the shared resolver. */
export const layerDockerHost = (options: DockerHostOptions) =>
  Layer.unwrap(
    Effect.gen(function* () {
      yield* requireBun;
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

/** Read Docker configuration and certificate files using Bun's native
 * filesystem/path layers and the same ConfigProvider contract as Node. */
export const layerFromEnvironment = (
  options: {
    readonly env?: Readonly<Record<string, string | undefined>>;
  } = {},
) =>
  Layer.unwrap(
    Effect.gen(function* () {
      yield* requireBun;
      const homeDirectory = yield* Effect.try({
        try: homedir,
        catch: () => Endpoint.invalidConfig("InvalidContextConfiguration"),
      });
      const endpoint = yield* Endpoint.resolveEnvironment({
        homeDirectory,
        defaultHost:
          process.platform === "win32"
            ? "npipe:////./pipe/docker_engine"
            : "unix:///var/run/docker.sock",
        env: options.env,
      }).pipe(Effect.provide(Layer.merge(BunFileSystem.layer, BunPath.layer)));
      return layerDockerHost(endpoint);
    }),
  );
