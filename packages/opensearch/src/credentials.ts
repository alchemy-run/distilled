/**
 * OpenSearch credentials -- hand-written.
 *
 * The `Credentials` service holds an *effect* that resolves the cluster's
 * endpoint and how to authenticate; the protocol resolves it per
 * request on the calling fiber, so the effect can refresh credentials.
 *
 * `CredentialsFromEnv` reads and checks the environment when it is built: a
 * missing variable or an unknown `OPENSEARCH_AWS_SERVICE` is a `ConfigError`
 * at setup, and no call fails for it. The service's effect can still fail
 * with `ConfigError`: the `credentials` effect given to {@link fromSigV4}
 * runs on every request.
 *
 * A cluster authenticates in one of these ways:
 *
 *   - `basic`: HTTP basic auth, the security plugin's internal users
 *     (self-hosted clusters, Amazon OpenSearch Service with fine-grained
 *     access control and the internal user database).
 *   - `bearer`: `Authorization: Bearer <token>`, the security plugin's JWT
 *     authentication.
 *   - `sigv4`: AWS Signature Version 4, for Amazon OpenSearch Service
 *     (service `es`) and Amazon OpenSearch Serverless (service `aoss`).
 *   - `none`: no `Authorization` header (a local cluster without the
 *     security plugin).
 */

import * as EffectConfig from "@distilled.cloud/core/config";
import { ConfigError } from "@distilled.cloud/core/errors";
import { checkBaseUrl } from "@distilled.cloud/core/protocol-http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";
import { SigV4CredentialsFailed } from "./errors.ts";

/** The default endpoint of a local cluster. */
export const DEFAULT_ENDPOINT = "http://localhost:9200";

/** An AWS access key pair, plus the session token of temporary credentials. */
export interface AwsCredentials {
  readonly accessKeyId: string;
  readonly secretAccessKey: Redacted.Redacted<string>;
  readonly sessionToken?: Redacted.Redacted<string> | undefined;
}

/** How requests authenticate. */
export type Auth =
  | { readonly type: "none" }
  | {
      readonly type: "basic";
      readonly username: string;
      readonly password: Redacted.Redacted<string>;
    }
  | { readonly type: "bearer"; readonly token: Redacted.Redacted<string> }
  | {
      readonly type: "sigv4";
      /** `es` for Amazon OpenSearch Service, `aoss` for OpenSearch Serverless. */
      readonly service: "es" | "aoss";
      readonly region: string;
      readonly credentials: AwsCredentials;
    };

export interface Config {
  /** The cluster's base URL, such as `https://search-logs-abc.us-east-1.es.amazonaws.com`. */
  readonly endpoint: string;
  readonly auth: Auth;
}

export class Credentials
  extends /*@__PURE__*/ Context.Service<
    Credentials,
    Effect.Effect<Config, SigV4CredentialsFailed>
  >()("OpenSearchCredentials") {}

const layerOf = (
  givenEndpoint: string,
  auth: Effect.Effect<Auth, SigV4CredentialsFailed>,
): Layer.Layer<Credentials, ConfigError> =>
  Layer.effect(
    Credentials,
    Effect.map(checkBaseUrl("OpenSearch endpoint", givenEndpoint), (endpoint) =>
      Effect.map(auth, (auth) => ({ endpoint, auth })),
    ),
  );

/** A cluster without authentication (no security plugin). */
export const fromEndpoint = (config?: {
  readonly endpoint?: string;
}): Layer.Layer<Credentials, ConfigError> =>
  layerOf(config?.endpoint ?? DEFAULT_ENDPOINT, Effect.succeed({ type: "none" }));

/** HTTP basic auth with a security plugin user. */
export const fromBasicAuth = (config: {
  readonly endpoint?: string;
  readonly username: string;
  readonly password: Redacted.Redacted<string>;
}): Layer.Layer<Credentials, ConfigError> =>
  layerOf(
    config.endpoint ?? DEFAULT_ENDPOINT,
    Effect.succeed({ type: "basic", username: config.username, password: config.password }),
  );

/** `Authorization: Bearer <token>`, for the security plugin's JWT authentication. */
export const fromBearerToken = (config: {
  readonly endpoint?: string;
  readonly token: Redacted.Redacted<string>;
}): Layer.Layer<Credentials, ConfigError> =>
  layerOf(
    config.endpoint ?? DEFAULT_ENDPOINT,
    Effect.succeed({ type: "bearer", token: config.token }),
  );

/**
 * AWS SigV4 for Amazon OpenSearch Service (`service: "es"`, the default) or
 * OpenSearch Serverless (`service: "aoss"`). `credentials` can be an effect;
 * it runs on every request, so it can return refreshed temporary credentials.
 * When it fails, the call fails with {@link SigV4CredentialsFailed}, which
 * holds its error as `cause`.
 */
export const fromSigV4 = (config: {
  readonly endpoint: string;
  readonly region: string;
  readonly service?: "es" | "aoss";
  readonly credentials: AwsCredentials | Effect.Effect<AwsCredentials, unknown>;
}): Layer.Layer<Credentials, ConfigError> => {
  const credentials = Effect.isEffect(config.credentials)
    ? Effect.mapError(
        config.credentials,
        (cause) =>
          new SigV4CredentialsFailed({
            message: "The credentials effect given to OpenSearch.fromSigV4 failed",
            cause,
          }),
      )
    : Effect.succeed(config.credentials);
  return layerOf(
    config.endpoint,
    Effect.map(credentials, (keys) => ({
      type: "sigv4",
      service: config.service ?? "es",
      region: config.region,
      credentials: keys,
    })),
  );
};

const optional = (name: string) => EffectConfig.option(EffectConfig.String(name));
const optionalRedacted = (name: string) => EffectConfig.option(EffectConfig.Redacted(name));

const fromEnv: Effect.Effect<Config, ConfigError> = /*@__PURE__*/ Effect.gen(function* () {
  const endpoint = yield* checkBaseUrl(
    "OPENSEARCH_URL",
    Option.getOrElse(yield* optional("OPENSEARCH_URL"), () => DEFAULT_ENDPOINT),
  );

  const awsService = Option.getOrUndefined(yield* optional("OPENSEARCH_AWS_SERVICE"));
  if (awsService !== undefined) {
    if (awsService !== "es" && awsService !== "aoss") {
      return yield* new ConfigError({
        key: "OPENSEARCH_AWS_SERVICE",
        message: `OPENSEARCH_AWS_SERVICE must be "es" or "aoss", got "${awsService}"`,
      });
    }
    const region =
      Option.getOrUndefined(yield* optional("AWS_REGION")) ??
      Option.getOrUndefined(yield* optional("AWS_DEFAULT_REGION"));
    if (region === undefined) {
      return yield* new ConfigError({
        key: "AWS_REGION",
        message: "AWS_REGION environment variable is required for SigV4",
      });
    }
    return {
      endpoint,
      auth: {
        type: "sigv4",
        service: awsService,
        region,
        credentials: {
          accessKeyId: yield* EffectConfig.String("AWS_ACCESS_KEY_ID"),
          secretAccessKey: yield* EffectConfig.Redacted("AWS_SECRET_ACCESS_KEY"),
          sessionToken: Option.getOrUndefined(yield* optionalRedacted("AWS_SESSION_TOKEN")),
        },
      },
    } satisfies Config;
  }

  const token = Option.getOrUndefined(yield* optionalRedacted("OPENSEARCH_TOKEN"));
  if (token !== undefined) return { endpoint, auth: { type: "bearer", token } } satisfies Config;

  const username = Option.getOrUndefined(yield* optional("OPENSEARCH_USERNAME"));
  if (username !== undefined) {
    return {
      endpoint,
      auth: {
        type: "basic",
        username,
        password: yield* EffectConfig.Redacted("OPENSEARCH_PASSWORD"),
      },
    } satisfies Config;
  }

  return { endpoint, auth: { type: "none" } } satisfies Config;
}).pipe(
  // A provided ConfigProvider that cannot read its source fails with its
  // SourceError; report it as a configuration error like a missing value.
  Effect.mapError((error) =>
    error instanceof ConfigError
      ? error
      : new ConfigError({ message: `Cannot read OpenSearch configuration: ${error.message}` }),
  ),
);

/**
 * Reads the environment, and checks the values, once: when the layer is
 * built.
 *
 *   - `OPENSEARCH_URL`: the endpoint (default `http://localhost:9200`).
 *   - `OPENSEARCH_AWS_SERVICE` (`es` or `aoss`): sign with SigV4, using
 *     `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` and
 *     `AWS_REGION` (or `AWS_DEFAULT_REGION`).
 *   - else `OPENSEARCH_TOKEN`: `Authorization: Bearer <token>`.
 *   - else `OPENSEARCH_USERNAME` and `OPENSEARCH_PASSWORD`: basic auth.
 *   - else no authentication.
 */
export const CredentialsFromEnv: Layer.Layer<Credentials, ConfigError> = /*@__PURE__*/ Layer.effect(
  Credentials,
  /*@__PURE__*/ Effect.map(fromEnv, (config) => Effect.succeed(config)),
);
