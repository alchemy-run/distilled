/**
 * Docker endpoint configuration and API-version negotiation.
 *
 * This module depends only on Effect services and the generated SDK. HTTP
 * transport, filesystem and host defaults are supplied by the caller.
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as HttpClient from "effect/http/HttpClient";
import * as Url from "effect/http/Url";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { Credentials, DEFAULT_API_BASE_URL, fromApiKey } from "./credentials.ts";
import { guardedHttpClient, scopedHttpClient } from "./http.ts";
import * as Retry from "./retry.ts";

const LATEST_GENERATED_API = DEFAULT_API_BASE_URL.split("/v").at(-1)!;

/** A version whose two components can be compared without numeric collisions. */
export const ApiVersion = Schema.String.check(
  Schema.isPattern(/^\d{1,16}\.\d{1,16}$/),
  Schema.makeFilter((value) =>
    value.split(".").every((part) => Number.isSafeInteger(Number(part))),
  ),
);

const ApiVersionOption = Schema.Union([Schema.Literal("auto"), ApiVersion]);
const DaemonVersion = Schema.Struct({
  ApiVersion,
  MinAPIVersion: Schema.optional(ApiVersion),
});

/** Negotiation failed because the daemon's version report was invalid or incompatible. */
export class DockerEndpointError extends Data.TaggedError("DockerEndpointError")<{
  readonly reason: "InvalidDaemonVersion" | "IncompatibleVersion";
}> {}

export const invalidConfig = (message: string) => new EffectConfig.ConfigError({ message });

/** A HTTP(S) origin, with no embedded credentials, path, query or fragment. */
export const HttpEndpointOptions = Schema.Struct({
  origin: Schema.String,
  apiVersion: Schema.optional(ApiVersionOption),
  apiKey: Schema.optional(Schema.Redacted(Schema.String)),
});
export type HttpEndpointOptions = Schema.Schema.Type<typeof HttpEndpointOptions>;

export const resolveHttpEndpoint = (options: HttpEndpointOptions) =>
  Effect.gen(function* () {
    const config = yield* Schema.decodeUnknownEffect(HttpEndpointOptions)(options).pipe(
      Effect.mapError(() => invalidConfig("Invalid Docker endpoint configuration")),
    );
    const url = yield* Effect.fromResult(Url.fromString(config.origin)).pipe(
      Effect.mapError(() => invalidConfig("InvalidHost")),
    );
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      (config.apiKey !== undefined && url.protocol !== "https:")
    ) {
      return yield* invalidConfig("InvalidHost");
    }
    return {
      origin: url.origin,
      apiVersion: config.apiVersion ?? "auto",
      apiKey: config.apiKey,
    };
  });

const compareVersions = (left: string, right: string) => {
  const [leftMajor, leftMinor] = left.split(".").map(Number);
  const [rightMajor, rightMinor] = right.split(".").map(Number);
  return leftMajor! === rightMajor! ? leftMinor! - rightMinor! : leftMajor! - rightMajor!;
};

/**
 * Supply Docker Credentials using the caller's Effect HTTP client. Automatic
 * negotiation makes one unversioned GET /version per layer construction and
 * refuses redirects; an explicit API version performs no discovery request.
 */
export const layerCredentials = (options: HttpEndpointOptions) =>
  Layer.effect(
    Credentials,
    Effect.gen(function* () {
      const endpoint = yield* resolveHttpEndpoint(options);
      if (endpoint.apiVersion !== "auto") {
        return Effect.succeed({
          apiBaseUrl: endpoint.origin + "/v" + endpoint.apiVersion,
          apiKey: endpoint.apiKey,
        });
      }
      const version = yield* Effect.scoped(
        Effect.gen(function* () {
          const client = (yield* scopedHttpClient).pipe(
            HttpClient.filterStatus((status) => status < 300 || status >= 400),
          );
          const { systemVersion2 } = yield* loadModule(() => import("./services/docker.ts"));
          return yield* systemVersion2({}).pipe(
            Retry.none,
            Effect.provide(fromApiKey({ apiBaseUrl: endpoint.origin, apiKey: endpoint.apiKey })),
            Effect.provideService(HttpClient.HttpClient, client),
            Effect.provide(lenient),
          );
        }),
      );
      const daemon = yield* Schema.decodeUnknownEffect(DaemonVersion)(version).pipe(
        Effect.mapError(() => new DockerEndpointError({ reason: "InvalidDaemonVersion" })),
      );
      const selected =
        compareVersions(daemon.ApiVersion, LATEST_GENERATED_API) < 0
          ? daemon.ApiVersion
          : LATEST_GENERATED_API;
      if (
        daemon.MinAPIVersion !== undefined &&
        compareVersions(daemon.MinAPIVersion, selected) > 0
      ) {
        return yield* new DockerEndpointError({ reason: "IncompatibleVersion" });
      }
      return Effect.succeed({
        apiBaseUrl: endpoint.origin + "/v" + selected,
        apiKey: endpoint.apiKey,
      });
    }),
  );

/**
 * Complete Engine layer using the supplied Effect HTTP client. The layer
 * provides both negotiated Credentials and the client guarded for this
 * authority. Injected transports must not follow redirects internally.
 */
export const layer = (options: HttpEndpointOptions) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const endpoint = yield* resolveHttpEndpoint(options);
      const client = yield* HttpClient.HttpClient;
      return Layer.provideMerge(
        layerCredentials(endpoint),
        Layer.succeed(HttpClient.HttpClient, guardedHttpClient(endpoint.origin, client)),
      );
    }),
  );

/** Socket configuration; the request URL and socket transport remain independent. */
export const UnixSocketOptions = Schema.Struct({
  socketPath: Schema.String.check(Schema.isNonEmpty()),
  apiBaseUrl: Schema.optional(Schema.String),
  apiVersion: Schema.optional(ApiVersionOption),
});
export type UnixSocketOptions = Schema.Schema.Type<typeof UnixSocketOptions>;

export const resolveUnixSocket = (options: UnixSocketOptions) =>
  Effect.gen(function* () {
    const config = yield* Schema.decodeUnknownEffect(UnixSocketOptions)(options).pipe(
      Effect.mapError(() => invalidConfig("Invalid Docker socket configuration")),
    );
    if (
      config.socketPath.includes("\0") ||
      (!config.socketPath.startsWith("/") && !config.socketPath.startsWith("\\\\.\\pipe\\"))
    ) {
      return yield* invalidConfig("Expected an absolute Docker socket or named pipe path");
    }
    if (config.apiBaseUrl !== undefined && config.apiVersion !== undefined) {
      return yield* invalidConfig("Specify a valid Docker API base URL or API version");
    }
    const url = yield* Effect.fromResult(
      Url.fromString(config.apiBaseUrl ?? DEFAULT_API_BASE_URL),
    ).pipe(Effect.mapError(() => invalidConfig("Invalid Docker socket API base URL")));
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      return yield* invalidConfig("Invalid Docker socket API base URL");
    }
    return { ...config, origin: url.origin };
  });

/** Interpret an Engine host without choosing or creating a platform HTTP client. */
export const resolveDockerHost = (options: {
  readonly host: string;
  readonly tls: boolean;
  readonly apiKey?: Redacted.Redacted<string>;
}) =>
  Effect.gen(function* () {
    const host = yield* Schema.decodeUnknownEffect(Schema.String)(options.host).pipe(
      Effect.mapError(() => invalidConfig("InvalidHost")),
    );
    if (host.startsWith("unix://")) {
      const socketPath = host.slice("unix://".length);
      if (!socketPath.startsWith("/") || options.tls || options.apiKey !== undefined) {
        return yield* invalidConfig("InvalidHost");
      }
      return { _tag: "Socket", socketPath } as const;
    }
    if (host.startsWith("npipe:////")) {
      if (options.tls || options.apiKey !== undefined) {
        return yield* invalidConfig("InvalidHost");
      }
      const rest = host.slice("npipe:////".length);
      if (!rest.startsWith("./pipe/") || rest.includes("..")) {
        return yield* invalidConfig("InvalidHost");
      }
      return { _tag: "Socket", socketPath: "\\\\" + rest.replaceAll("/", "\\") } as const;
    }
    if (host.startsWith("tcp://")) {
      return {
        _tag: "Http",
        origin: (options.tls ? "https://" : "http://") + host.slice(6),
      } as const;
    }
    if (host.startsWith("http://") || host.startsWith("https://")) {
      return { _tag: "Http", origin: host } as const;
    }
    return yield* invalidConfig("UnsupportedHost");
  });

const Environment = Schema.Struct({
  DOCKER_CONTEXT: Schema.optional(Schema.String),
  DOCKER_CONFIG: Schema.optional(Schema.String),
  DOCKER_HOST: Schema.optional(Schema.String),
  DOCKER_API_VERSION: Schema.optional(ApiVersionOption),
  DOCKER_API_KEY: Schema.optional(Schema.RedactedFromValue(Schema.String)),
  DOCKER_TLS_VERIFY: Schema.optional(Schema.String),
  DOCKER_TLS: Schema.optional(Schema.String),
  DOCKER_CERT_PATH: Schema.optional(Schema.String),
});

const readEnvironment = Effect.all({
  DOCKER_CONTEXT: EffectConfig.get("DOCKER_CONTEXT"),
  DOCKER_CONFIG: EffectConfig.get("DOCKER_CONFIG"),
  DOCKER_HOST: EffectConfig.get("DOCKER_HOST"),
  DOCKER_API_VERSION: EffectConfig.get("DOCKER_API_VERSION"),
  DOCKER_API_KEY: EffectConfig.get("DOCKER_API_KEY"),
  DOCKER_TLS_VERIFY: EffectConfig.get("DOCKER_TLS_VERIFY"),
  DOCKER_TLS: EffectConfig.get("DOCKER_TLS"),
  DOCKER_CERT_PATH: EffectConfig.get("DOCKER_CERT_PATH"),
}).pipe(Effect.mapError(() => invalidConfig("Docker environment could not be read")));

/**
 * Resolve Docker's environment variables and certificate files through the
 * caller's ConfigProvider, FileSystem and Path services. Host defaults are
 * supplied explicitly, so this function imports no platform implementation.
 */
export const resolveEnvironment = (options: {
  readonly homeDirectory: string;
  readonly defaultHost: string;
  readonly env?: Readonly<Record<string, string | undefined>>;
}) =>
  Effect.gen(function* () {
    const values = options.env ?? (yield* readEnvironment);
    const env = yield* Schema.decodeUnknownEffect(Environment)({
      ...values,
      DOCKER_API_KEY: values.DOCKER_API_KEY || undefined,
    }).pipe(Effect.mapError(() => invalidConfig("Invalid Docker environment configuration")));
    if (
      (env.DOCKER_CONTEXT && env.DOCKER_CONTEXT !== "default") ||
      (env.DOCKER_CONTEXT === "default" && env.DOCKER_HOST)
    ) {
      return yield* invalidConfig("UnsupportedContext");
    }
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const configDirectory = env.DOCKER_CONFIG || path.join(options.homeDirectory, ".docker");
    if (!env.DOCKER_HOST && !env.DOCKER_CONTEXT) {
      const configFile = path.join(configDirectory, "config.json");
      const exists = yield* fs
        .exists(configFile)
        .pipe(Effect.mapError(() => invalidConfig("InvalidContextConfiguration")));
      if (exists) {
        const content = yield* fs
          .readFileString(configFile)
          .pipe(Effect.mapError(() => invalidConfig("InvalidContextConfiguration")));
        const config = yield* Schema.decodeUnknownEffect(
          Schema.fromJsonString(Schema.Struct({ currentContext: Schema.optional(Schema.String) })),
        )(content).pipe(Effect.mapError(() => invalidConfig("InvalidContextConfiguration")));
        if (config.currentContext && config.currentContext !== "default") {
          return yield* invalidConfig("UnsupportedContext");
        }
      }
    }
    const host = env.DOCKER_HOST || options.defaultHost;
    const apiVersion = env.DOCKER_API_VERSION ?? "auto";
    const apiKey = env.DOCKER_API_KEY;
    // Docker treats every nonempty DOCKER_TLS_VERIFY value, including "0",
    // as enabling verification. Never silently downgrade that intent.
    const tlsVerify = Boolean(env.DOCKER_TLS_VERIFY);
    if (
      (env.DOCKER_TLS && !tlsVerify) ||
      (!tlsVerify && env.DOCKER_CERT_PATH && host.startsWith("tcp://")) ||
      (tlsVerify && !host.startsWith("tcp://"))
    ) {
      return yield* invalidConfig("InvalidTlsConfiguration");
    }
    if (!tlsVerify) return { host, apiVersion, apiKey };

    const certDirectory = env.DOCKER_CERT_PATH || configDirectory;
    const readPem = (name: string) =>
      fs
        .readFileString(path.join(certDirectory, name))
        .pipe(Effect.mapError(() => invalidConfig("InvalidTlsConfiguration")));
    const tls = yield* Effect.all(
      {
        ca: readPem("ca.pem"),
        cert: readPem("cert.pem"),
        key: readPem("key.pem").pipe(Effect.map(Redacted.make)),
      },
      { concurrency: 3 },
    );
    return { host, apiVersion, apiKey, tls };
  });
