import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
} from "@distilled.cloud/core/protocol-rest";
/**
 * DopplerProtocol -- hand-written.
 *
 * Doppler speaks plain bearer-authenticated JSON REST (no response envelope),
 * so the whole protocol is one `restProtocol` call from
 * `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <token>` + base URL
 *             (default https://api.doppler.com), resolved from the
 *             calling fiber on every request
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ messages?: string[], message? }`
 *             bodies map to the operation's typed error classes by status,
 *             then the shared HTTP-status classes, then
 *             {@link UnknownDopplerError}.
 */
import * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Record from "effect/Record";
import * as Redacted from "effect/Redacted";
import { Credentials, DEFAULT_API_BASE_URL } from "./credentials.ts";
import { UnknownDopplerError, DopplerParseError, type DopplerServiceError } from "./errors.ts";

/**
 * Doppler's error envelope is shared by authenticated and anonymous
 * endpoints. The API returns either a single message or a messages array.
 */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (!Predicate.isObject(body)) return undefined;
  const stringMember = (key: string) =>
    Record.get(body, key).pipe(Option.filter(Predicate.isString));
  const code = stringMember("code").pipe(Option.orElse(() => stringMember("error")));
  const message = stringMember("message").pipe(
    Option.orElse(() =>
      Record.get(body, "messages").pipe(
        Option.flatMap((messages) =>
          Arr.isArray(messages) ? Arr.findFirst(messages, Predicate.isString) : Option.none(),
        ),
      ),
    ),
  );
  return Option.isNone(code) && Option.isNone(message)
    ? undefined
    : { code: Option.getOrUndefined(code), message: Option.getOrUndefined(message) };
};

/**
 * What every generated Doppler operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, DopplerOpError, DopplerOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type DopplerOpError =
  | DopplerServiceError
  | ErrorOf<typeof DopplerProtocol | typeof DopplerPublicProtocol>;

/** Context (requirements) shared by every generated Doppler operation. */
export type DopplerOpContext = Credentials | HttpClient.HttpClient;

export const DopplerProtocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.apiKey)}`,
    // Download negotiates its default format from Accept; without it the
    // API returns 415 unless the caller explicitly supplies format=json.
    Accept: "application/json",
  }),
  errorEnvelope,
  unknownError: (info) => new UnknownDopplerError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new DopplerParseError({ body, cause }),
});

/** Anonymous authentication operations never resolve or send bearer credentials. */
export type DopplerPublicOpContext = HttpClient.HttpClient;
export const DopplerPublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: /*@__PURE__*/ Effect.succeed(undefined),
  baseUrl: () => DEFAULT_API_BASE_URL,
  headers: () => ({ Accept: "application/json" }),
  errorEnvelope,
  unknownError: (info) => new UnknownDopplerError({ ...unknownErrorProps(info), body: undefined }),
  parseError: ({ body, cause }) => new DopplerParseError({ body, cause }),
});
