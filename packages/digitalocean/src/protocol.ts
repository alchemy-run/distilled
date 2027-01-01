/**
 * DigitalOceanProtocol -- hand-written.
 *
 * DigitalOcean speaks plain bearer-authenticated JSON REST (no success
 * envelope), so the whole protocol is one `restProtocol` call from
 * `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <apiKey>` + base URL
 *             (default https://api.digitalocean.com), resolved from the
 *             calling fiber on every request. Generated operations carry
 *             `/v2/...` routes; Serverless Inference and Action Gateway
 *             operations name their own host (see `baseUrlFor`).
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ id, message, request_id? }` bodies
 *             map to the operation's typed error classes by status, then
 *             the shared HTTP-status classes, then
 *             {@link UnknownDigitalOceanError}.
 */

import { toBase64 } from "@distilled.cloud/core/base64";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import {
  ApiBaseUrls,
  type BaseUrls,
  Credentials,
  DEFAULT_ACTIONS_BASE_URL,
  DEFAULT_INFERENCE_BASE_URL,
  FunctionsCredentials,
} from "./credentials.ts";
import {
  UnknownDigitalOceanError,
  DigitalOceanParseError,
  type DigitalOceanServiceError,
} from "./errors.ts";

/**
 * What every generated DigitalOcean operation fails with besides its own
 * errors: the service's errors, the protocol's, and what resolving the
 * credentials fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, DigitalOceanOpError, DigitalOceanOpContext>`
 * explicitly so the compiler never infers these back out of the schema
 * generics.
 */
export type DigitalOceanOpError =
  | DigitalOceanServiceError
  | ErrorOf<
      typeof DigitalOceanProtocol | typeof DigitalOceanPublicProtocol | typeof FunctionsProtocol
    >;

/** Context (requirements) shared by every generated DigitalOcean operation. */
export type DigitalOceanOpContext = Credentials | HttpClient.HttpClient;

/** Context of the operations that send no credentials (`DigitalOceanPublicProtocol`). */
export type DigitalOceanPublicOpContext = HttpClient.HttpClient;

/**
 * DigitalOcean error bodies are `{ id, message, request_id? }` -- `id` is the
 * machine-readable half (`not_found`, `forbidden`, ...). A response that
 * arrives without that envelope falls through to the protocol's `HTTP
 * <status>` default.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const code = typeof b.id === "string" ? b.id : typeof b.code === "string" ? b.code : undefined;
  const message = typeof b.message === "string" ? b.message : undefined;
  if (code === undefined && message === undefined) return undefined;
  return { code, message };
};

/**
 * The base URL for an operation's host. Serverless Inference and the Action
 * Gateway run on their own hosts (`T.Http({ server })`, named from the
 * spec's operation `servers` in scripts/convert.ts); every other operation
 * runs on `apiBaseUrl`. The URL always comes from the credentials.
 */
const baseUrlFor = (
  creds: BaseUrls,
  server: string | undefined,
): string | Effect.Effect<never, SdkError> => {
  switch (server) {
    case undefined:
      return creds.apiBaseUrl;
    case "inference":
      return creds.inferenceBaseUrl ?? DEFAULT_INFERENCE_BASE_URL;
    case "actions":
      return creds.actionsBaseUrl ?? DEFAULT_ACTIONS_BASE_URL;
    default:
      // Refuses the route: the call fails with this error.
      return Effect.fail(
        new SdkError({
          message: `DigitalOcean operation runs on server "${server}", which has no base URL in the credentials`,
        }),
      );
  }
};

const failures = {
  errorEnvelope,
  unknownError: (info: RestErrorInfo) => new UnknownDigitalOceanError(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new DigitalOceanParseError({ body, cause }),
};

export const DigitalOceanProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds, target) => baseUrlFor(creds, target.server),
  // DigitalOcean expects JSON on every request; DELETE /v2/projects/{id}
  // answers 415 without the header even though it carries no body.
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
    "Content-Type": "application/json",
  }),
  ...failures,
});

/** The operations the spec marks public (`security: []`): no `Authorization` header. */
export const DigitalOceanPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrls),
  baseUrl: (baseUrls, target) => baseUrlFor(baseUrls, target.server),
  headers: () => ({ "Content-Type": "application/json" }),
  ...failures,
});

/** Context (requirements) of the generated Functions (OpenWhisk) operations. */
export type FunctionsOpContext = FunctionsCredentials | HttpClient.HttpClient;

// OpenWhisk error bodies are `{ error, code }`; `code` is a request id.
const functionsErrorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  return typeof b.error === "string" ? { message: b.error } : undefined;
};

/**
 * The OpenWhisk REST API a Functions namespace serves at its `api_host`,
 * signed with HTTP basic auth: a namespace access key (`<id>:<secret>`) or
 * the namespace's own `<uuid>:<key>`.
 */
export const FunctionsProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(FunctionsCredentials),
  baseUrl: (creds) => creds.apiHost,
  headers: (creds) => ({
    Authorization: `Basic ${toBase64(`${creds.user}:${Redacted.value(creds.secret)}`)}`,
    "Content-Type": "application/json",
  }),
  errorEnvelope: functionsErrorEnvelope,
  unknownError: (info) => new UnknownDigitalOceanError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new DigitalOceanParseError({ body, cause }),
});
