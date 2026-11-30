import { TooManyRequests } from "@distilled.cloud/core/errors";
import type { ErrorOf, Operation, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
  type RestErrorInfo,
} from "@distilled.cloud/core/protocol-rest";
/**
 * Telegram protocol -- the shared REST protocol with the Bot API's envelope.
 *
 *   request:  every method is `POST /<method>` under
 *             `<apiBaseUrl>/bot<token>`: the bot token is in the path, and
 *             there is no auth header. Parameters go as JSON, or as
 *             multipart/form-data for a method with a file parameter.
 *
 *   response: `{ ok: true, result }` -- the operation's output is `result`.
 *             `{ ok: false, error_code, description, parameters? }` with the
 *             HTTP status `error_code` names -- core's class for the status,
 *             with `description` as the message. A 429 carries the wait in
 *             `parameters.retry_after` (seconds), which becomes the error's
 *             `retryAfter`, so the retry policy waits as long as Telegram
 *             asks.
 *
 * Because the token is in the URL, an `HttpClientError` (a transport failure,
 * or a body read that breaks off) would name it in its message and its
 * request. The protocol replaces the token in that error's request URL with
 * `<token>` before the error leaves the SDK.
 */
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import { TelegramParseError, UnknownTelegramError, type TelegramServiceError } from "./errors.ts";

/**
 * What every generated Telegram operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, TelegramOpError, TelegramOpContext>` explicitly
 * so the compiler never infers these back out of the schema generics.
 */
export type TelegramOpError = TelegramServiceError | ErrorOf<typeof TelegramProtocol>;

/** Context (requirements) shared by every generated Telegram operation. */
export type TelegramOpContext = Credentials | HttpClient.HttpClient;

const isRecord = (u: unknown): u is Record<string, unknown> =>
  typeof u === "object" && u !== null && !Array.isArray(u);

/** `{ ok: false, error_code, description }`. */
const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  if (!isRecord(body)) return undefined;
  return {
    code: typeof body.error_code === "number" ? body.error_code : undefined,
    message: typeof body.description === "string" ? body.description : undefined,
  };
};

/**
 * A 429 with the wait Telegram asks for in `parameters.retry_after`
 * (https://core.telegram.org/bots/api#responseparameters). Without it, core
 * reads the `Retry-After` header as for any other 429.
 */
const rateLimited = (info: RestErrorInfo): TooManyRequests | undefined => {
  if (info.status !== 429 || !isRecord(info.body) || !isRecord(info.body.parameters)) {
    return undefined;
  }
  const seconds = info.body.parameters.retry_after;
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return undefined;
  return new TooManyRequests({
    message: info.message,
    body: info.body,
    headers: Object.fromEntries(
      Object.entries(info.headers).filter(
        (entry): entry is [string, string] => entry[1] !== undefined,
      ),
    ),
    retryAfter: Duration.seconds(seconds),
  });
};

const RestProtocol = /*@__PURE__*/ restProtocol({
  // Resolved on the calling fiber per request.
  credentials: Credentials,
  baseUrl: (creds) => `${creds.apiBaseUrl}/bot${Redacted.value(creds.token)}`,
  headers: () => ({}),
  errorEnvelope,
  classifyError: rateLimited,
  // A successful response is `{ ok: true, result }`.
  transformResponse: (body) => (isRecord(body) && "result" in body ? body.result : body),
  unknownError: (info) => new UnknownTelegramError(unknownErrorProps(info)),
  parseError: ({ body, cause }) => new TelegramParseError({ body, cause }),
});

/** What every `HttpClientError` reason class takes. */
interface ReasonProps {
  readonly request: HttpClientRequest.HttpClientRequest;
  readonly response?: HttpClientResponse.HttpClientResponse;
  readonly cause?: unknown;
  readonly description?: string;
}

/** `/bot<token>` in a request URL. */
const TOKEN_SEGMENT = /\/bot[^/?#]+/;

/** `error` with `<token>` in place of the bot token in its request URL. */
const withoutToken = (error: HttpClientError.HttpClientError): HttpClientError.HttpClientError => {
  const reason = error.reason;
  const url = reason.request.url;
  if (!TOKEN_SEGMENT.test(url)) return error;
  const request = HttpClientRequest.setUrl(
    reason.request,
    url.replace(TOKEN_SEGMENT, "/bot<token>"),
  );
  const props: ReasonProps = {
    request,
    ...("response" in reason ? { response: reason.response } : {}),
    ...(reason.cause !== undefined ? { cause: reason.cause } : {}),
    ...(reason.description !== undefined ? { description: reason.description } : {}),
  };
  // Every reason class takes these props; the response errors also need
  // `response`, which `props` carries for them.
  const Reason = reason.constructor as new (
    props: ReasonProps,
  ) => HttpClientError.HttpClientErrorReason;
  return new HttpClientError.HttpClientError({ reason: new Reason(props) });
};

// Outside the object literal: there, `satisfies` would infer the effect's
// error and requirements from `Protocol<unknown, unknown>` as `unknown`.
const call = (op: Operation, input: unknown) =>
  Effect.catchIf(
    // The REST protocol always has `call`.
    RestProtocol.call!(op, input),
    HttpClientError.isHttpClientError,
    (error) => Effect.fail(withoutToken(error)),
  );

const telegramProtocolMethods = { ...RestProtocol, call } satisfies Protocol<unknown, unknown>;

export const TelegramProtocol: ProtocolOf<typeof telegramProtocolMethods> = telegramProtocolMethods;
