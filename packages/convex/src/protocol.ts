/**
 * The Convex protocols -- hand-written.
 *
 * Convex is plain JSON REST with no response envelope, and failures are
 * `{ code, message }`, which the factory's default extractor reads. Each API
 * differs in where it lives and how it authenticates, so each generated
 * service uses its own protocol:
 *
 * | Service      | Base URL                 | Authorization     |
 * | ------------ | ------------------------ | ----------------- |
 * | `management` | `apiBaseUrl`             | `Bearer <token>`  |
 * | `deployment` | `{deploymentUrl}/api/v1` | `Convex <token>`  |
 * | `functions`  | `{deploymentUrl}/api`    | explicit per call |
 *
 * CLI and dashboard management use the management host without /v1.
 * Admin calls use deployment credentials. Public version, login and
 * diagnostic routes never forward a bearer token or deployment key.
 *
 * Each API refuses the other's scheme: the Management API answers 401
 * `MissingAccessToken` to `Convex`, the Deployment API answers 401
 * `InvalidAuthHeader` to `Bearer`, and `functions` treats `Bearer` as a user
 * JWT.
 */

import { ConfigError } from "@distilled.cloud/core/errors";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import { InvalidInput, uriTemplate } from "@distilled.cloud/core/protocol-http";
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL, type Config } from "./credentials.ts";
import { ConvexParseError, UnknownConvexError, type ConvexServiceError } from "./errors.ts";

/**
 * What every generated Convex operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, ConvexOpError, ConvexOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type ConvexOpError =
  | ConvexServiceError
  | ErrorOf<
      | typeof ConvexProtocol
      | typeof ConvexDeploymentProtocol
      | typeof ConvexFunctionsProtocol
      | typeof ConvexCliProtocol
      | typeof ConvexAdminProtocol
      | typeof ConvexPublicCliProtocol
      | typeof ConvexDiagnosticProtocol
    >;

/** Context (requirements) shared by every generated Convex operation. */
export type ConvexOpContext = Credentials | HttpClient.HttpClient;

const resolveCredentials = /*@__PURE__*/ Effect.flatten(Credentials);

/** Credentials for an API that needs a token. */
const withToken = /*@__PURE__*/ Effect.flatMap(resolveCredentials, (creds) =>
  creds.token === undefined
    ? Effect.fail(new ConfigError({ message: "This Convex API needs a token in Credentials" }))
    : Effect.succeed({ ...creds, token: creds.token }),
);

/** A deployment's base URL; credentials without one refuse the route. */
const deploymentBaseUrl = (
  creds: Config,
  path: string,
): string | Effect.Effect<never, ConfigError> => {
  if (creds.deploymentUrl === undefined || creds.deploymentUrl === "") {
    return Effect.fail(
      new ConfigError({
        message: "This Convex API lives on a deployment: set deploymentUrl with fromDeployment",
      }),
    );
  }
  return `${creds.deploymentUrl.replace(/\/+$/, "")}${path}`;
};

const shared = {
  unknownError: (info: RestErrorInfo) => new UnknownConvexError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new ConvexParseError({ body, cause }),
};

/** The Management API, for the `convex` service. */
export const ConvexProtocol = /*@__PURE__*/ restProtocol({
  credentials: withToken,
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.token)}` }),
  ...shared,
});

/** The Deployment API, for the `deployment` service. */
export const ConvexDeploymentProtocol = /*@__PURE__*/ restProtocol({
  credentials: withToken,
  baseUrl: (creds) => deploymentBaseUrl(creds, "/api/v1"),
  headers: (creds) => ({ Authorization: `Convex ${Redacted.value(creds.token)}` }),
  ...shared,
});

/** The public HTTP API, for the `functions` service. */
export const ConvexFunctionsProtocol = /*@__PURE__*/ restProtocol({
  credentials: resolveCredentials,
  baseUrl: (creds) => deploymentBaseUrl(creds, "/api"),
  headers: () => ({}),
  ...shared,
});

/** The CLI and dashboard use the management host without the platform /v1 suffix. */
const cliBaseUrl = (apiBaseUrl: string) => apiBaseUrl.replace(/\/v1\/*$/, "").replace(/\/+$/, "");

export const ConvexCliProtocol = /*@__PURE__*/ restProtocol({
  credentials: withToken,
  // Like bigBrainAPIMaybeThrows, send {} on POST even with no input fields.
  emptyJsonBody: true,
  baseUrl: (creds) => cliBaseUrl(creds.apiBaseUrl),
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.token)}` }),
  ...shared,
});

const publicApiBaseUrl = /*@__PURE__*/ Effect.flatMap(
  /*@__PURE__*/ Effect.serviceOption(Credentials),
  (creds) =>
    Option.isSome(creds)
      ? Effect.map(creds.value, (config) => config.apiBaseUrl)
      : Effect.succeed(DEFAULT_API_BASE_URL),
);

/** Public version, login and self-hosted telemetry calls never receive a management token. */
export type PublicCliContext = HttpClient.HttpClient;
export const ConvexPublicCliProtocol = /*@__PURE__*/ restProtocol({
  credentials: publicApiBaseUrl,
  // Only sign-in and version checks have fixed hosts, validated at generation.
  baseUrl: (apiBaseUrl, { server }) =>
    server === undefined ? cliBaseUrl(apiBaseUrl) : "https://" + server,
  headers: () => ({}),
  ...shared,
});

/** Component administration, logs, and snapshots on a deployment. */
const adminRest = /*@__PURE__*/ restProtocol({
  credentials: withToken,
  baseUrl: (creds) => deploymentBaseUrl(creds, ""),
  headers: (creds) => ({ Authorization: `Convex ${Redacted.value(creds.token)}` }),
  ...shared,
});

export const ConvexAdminProtocol: typeof adminRest = {
  // Use core's encode/send/decode path so calls and API.encodeRequest validate alike.
  decode: (args) => adminRest.decode(args),
  encode(args) {
    const { input, inputAst } = args;
    // Convex silently returns all logs if it receives only half a request ID.
    if (uriTemplate(inputAst) === "/api/stream_function_logs" && Predicate.isObject(input)) {
      const { sessionId, clientRequestCounter } = input;
      if (
        (sessionId !== undefined || clientRequestCounter !== undefined) &&
        (typeof sessionId !== "string" || typeof clientRequestCounter !== "number")
      )
        return Effect.fail(
          new InvalidInput({
            member: typeof sessionId !== "string" ? "sessionId" : "clientRequestCounter",
            message:
              "Pass both sessionId and clientRequestCounter to filter function logs, or omit both.",
          }),
        );
    }
    return adminRest.encode(args);
  },
};

/** Network checks use the deployment URL without sending credentials. */
export type DiagnosticContext = ConvexOpContext;
export const ConvexDiagnosticProtocol = /*@__PURE__*/ restProtocol({
  credentials: resolveCredentials,
  baseUrl: (creds) => deploymentBaseUrl(creds, ""),
  headers: () => ({}),
  ...shared,
});
