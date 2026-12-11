/**
 * Viber protocol -- the shared REST protocol with Viber's status envelope.
 *
 *   request:  every method is `POST /<method>` under `<apiBaseUrl>`
 *             (`https://chatapi.viber.com/pa`), with the token in the
 *             `X-Viber-Auth-Token` header and the parameters as JSON. A
 *             method with no parameters (`get_account_info`) sends `{}`.
 *
 *   response: HTTP 200 and `{ status, status_message, ... }`. `status` 0 is
 *             success, and the whole object is the output. Any other
 *             `status` is a failure (the reference's error codes table):
 *             2 (`invalidAuthToken`) fails with `Unauthorized`, 12
 *             (`tooManyRequests`) with `TooManyRequests`, and any other with
 *             `ViberError`, which carries the code. Viber's own Node.js and
 *             Python bot libraries read the answer the same way.
 *             A non-2xx answer maps through core's status classes.
 */

import { TooManyRequests, Unauthorized } from "@distilled.cloud/core/errors";
import type { ErrorOf, Operation, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import { restProtocol, unknownErrorProps } from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import {
  UnknownViberError,
  ViberError,
  ViberParseError,
  type ViberServiceError,
} from "./errors.ts";

/**
 * What every generated Viber operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, ViberOpError, ViberOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type ViberOpError = ViberServiceError | ErrorOf<typeof ViberProtocol>;

/** Context (requirements) shared by every generated Viber operation. */
export type ViberOpContext = Credentials | HttpClient.HttpClient;

/** `status` of an answer that means the token is no good. */
const INVALID_AUTH_TOKEN = 2;
/** `status` of an answer that means the rate limit was reached. */
const TOO_MANY_REQUESTS = 12;

const RestProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request.
  credentials: Credentials,
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({ "x-viber-auth-token": Redacted.value(creds.token) }),
  // `get_account_info` takes no parameters, but is a JSON POST all the same.
  emptyJsonBody: true,
  unknownError: (info) => new UnknownViberError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new ViberParseError({ body, cause }),
});

/** A decoded answer whose `status` is not 0, as the error it stands for. */
const refused = (
  output: unknown,
): Effect.Effect<unknown, ViberError | Unauthorized | TooManyRequests> => {
  if (typeof output !== "object" || output === null || !("status" in output)) {
    return Effect.succeed(output);
  }
  const { status } = output;
  if (typeof status !== "number" || status === 0) return Effect.succeed(output);
  const statusMessage = "status_message" in output ? output.status_message : undefined;
  const message =
    typeof statusMessage === "string" && statusMessage !== ""
      ? statusMessage
      : `Viber answered status ${status}`;
  if (status === INVALID_AUTH_TOKEN)
    return Effect.fail(new Unauthorized({ message, body: output }));
  if (status === TOO_MANY_REQUESTS) {
    return Effect.fail(new TooManyRequests({ message, body: output }));
  }
  return Effect.fail(new ViberError({ status, message, body: output }));
};

// Outside the object literal: there, `satisfies` would infer the effect's
// error and requirements from `Protocol<unknown, unknown>` as `unknown`.
const call = (op: Operation, input: unknown) =>
  // The REST protocol always has `call`.
  RestProtocol.call!(op, input).pipe(Effect.flatMap(refused));

const viberProtocolMethods = { ...RestProtocol, call } satisfies Protocol<unknown, unknown>;

export const ViberProtocol: ProtocolOf<typeof viberProtocolMethods> = viberProtocolMethods;
