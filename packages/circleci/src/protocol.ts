/**
 * CircleCIProtocol -- hand-written.
 *
 * CircleCI's v3 API speaks plain JSON REST:
 *
 *   request:  credentials -> `Authorization: Bearer <token>` + API origin
 *             (default https://circleci.com; every route carries `/api/v3`),
 *             resolved on the calling fiber per request
 *
 *   response: 2xx JSON is the payload (`{ data }` for one resource,
 *             `{ data, page }` for a collection); job logs and JSON Lines
 *             test results stream as `BinaryStream` alongside `contentType`;
 *             a failure is `{ "error": { type?, id?, title?, detail?, source? } }`,
 *             mapped to the operation's typed errors, then core's HTTP status
 *             classes, then {@link UnknownCircleCIError}.
 */

import type { ErrorOf } from "@distilled.cloud/core/protocol";
import type { RestErrorEnvelope } from "@distilled.cloud/core/protocol-rest";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { CircleCIParseError, UnknownCircleCIError, type CircleCIServiceError } from "./errors.ts";

/**
 * What every generated CircleCI operation fails with besides its own errors:
 * the service's errors and the protocol's.
 */
export type CircleCIOpError = CircleCIServiceError | ErrorOf<typeof CircleCIProtocol>;

/** Context (requirements) shared by every generated CircleCI operation. */
export type CircleCIOpContext = Credentials | HttpClient.HttpClient;

/**
 * Read `{ "error": { type, title, detail } }`: `type` is the code (a bare
 * token such as `validation_error`, or the status), `detail` the message,
 * else `title`. A body without that object (an unknown route answers
 * `{ "message": "Route Not Found." }`) falls back to a top-level `message`.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (body === null || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  const error = b.error;
  if (error !== null && typeof error === "object") {
    const e = error as Record<string, unknown>;
    return {
      code: typeof e.type === "string" ? e.type : undefined,
      message:
        typeof e.detail === "string" ? e.detail : typeof e.title === "string" ? e.title : undefined,
    };
  }
  return { message: typeof b.message === "string" ? b.message : undefined };
};

export const CircleCIProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({ Authorization: `Bearer ${Redacted.value(creds.token)}` }),
  errorEnvelope,
  errorFieldsAt: "/error",
  unknownError: (info) => new UnknownCircleCIError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new CircleCIParseError({ body, cause }),
});
