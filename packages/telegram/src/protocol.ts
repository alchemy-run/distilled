/**
 * Telegram protocol -- the shared REST protocol with the Bot API's envelope.
 *
 *   request:  every method is `POST /<method>` under
 *             `<apiBaseUrl>/bot<token>`: the bot token is in the path, and
 *             there is no auth header. Parameters go as JSON, or as
 *             multipart/form-data for a method with a parameter that can
 *             hold a file. A file nested in a parameter (`InputMedia.media`)
 *             goes as its own part, named in the parameter as
 *             `attach://<name>` (see `attachNestedFiles`).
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
 * `<token>`, and rebuilds the runtime's error under it from its message
 * alone, before the error leaves the SDK.
 */

import { TooManyRequests } from "@distilled.cloud/core/errors";
import type { ErrorOf, Operation, Protocol, ProtocolOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  unknownErrorProps,
  type RestErrorEnvelope,
  type RestErrorInfo,
} from "@distilled.cloud/core/protocol-rest";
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
const TOKEN_SEGMENTS = /\/bot[^/?#\s"']+/g;

const maskToken = (text: string): string => text.replace(TOKEN_SEGMENTS, "/bot<token>");

/**
 * The runtime's own error, rebuilt from its name, message, `code` and
 * cause (Node's `fetch failed` keeps `ECONNREFUSED` one level down). The
 * original can hold the request URL in fields of its own (Bun's fetch
 * error has it in `path`), so it does not leave the SDK.
 */
const maskedCause = (cause: unknown, depth = 0): Error => {
  const masked = new Error(
    maskToken(cause instanceof Error ? cause.message : typeof cause === "string" ? cause : ""),
  );
  if (cause instanceof Error) {
    masked.name = cause.name;
    if (cause.cause !== undefined && depth < 3) masked.cause = maskedCause(cause.cause, depth + 1);
  }
  const code = (cause as { readonly code?: unknown } | null)?.code;
  if (typeof code === "string") Object.assign(masked, { code });
  return masked;
};

/** `error` with `<token>` in place of the bot token in its request URL and cause. */
const withoutToken = (error: HttpClientError.HttpClientError): HttpClientError.HttpClientError => {
  const reason = error.reason;
  const url = reason.request.url;
  if (!TOKEN_SEGMENT.test(url)) return error;
  const request = HttpClientRequest.setUrl(reason.request, maskToken(url));
  const props: ReasonProps = {
    request,
    ...("response" in reason ? { response: reason.response } : {}),
    ...(reason.cause !== undefined ? { cause: maskedCause(reason.cause) } : {}),
    ...(reason.description !== undefined ? { description: maskToken(reason.description) } : {}),
  };
  // Every reason class takes these props; the response errors also need
  // `response`, which `props` carries for them.
  const Reason = reason.constructor as new (
    props: ReasonProps,
  ) => HttpClientError.HttpClientErrorReason;
  return new HttpClientError.HttpClientError({ reason: new Reason(props) });
};

type FileValue = Blob | Uint8Array | ArrayBuffer;

const isFile = (u: unknown): u is FileValue =>
  u instanceof Blob || u instanceof Uint8Array || u instanceof ArrayBuffer;

const isPlainObject = (u: unknown): u is Record<string, unknown> => {
  if (!isRecord(u)) return false;
  const proto = Object.getPrototypeOf(u);
  return proto === Object.prototype || proto === null;
};

/**
 * `input` with every file nested inside a parameter (`InputMedia.media`,
 * its `thumbnail`, `InputSticker.sticker`, ...) replaced by
 * `attach://<name>`, and the file itself added as a top-level `<name>`
 * parameter, which the multipart encoder sends as a file part
 * (https://core.telegram.org/bots/api#sending-files). A file that is itself
 * a parameter (`sendPhoto`'s `photo`) is already a part and stays. Names are
 * `file0`, `file1`, ..., skipping any name the input already has. An input
 * with no nested file is returned as it is.
 */
const attachNestedFiles = (input: unknown): unknown => {
  if (!isPlainObject(input)) return input;
  const parts: Record<string, FileValue> = {};
  let next = 0;
  const seen = new WeakSet<object>();
  const attach = (file: FileValue): string => {
    let name = `file${next++}`;
    while (Object.hasOwn(input, name)) name = `file${next++}`;
    parts[name] = file;
    return `attach://${name}`;
  };
  const walk = (value: unknown): unknown => {
    if (isFile(value)) return attach(value);
    if (Array.isArray(value)) {
      // An input that contains itself is left as it is; the REST protocol
      // refuses it. `seen` holds only the current path, so an object used
      // twice (`[item, item]`) is walked both times.
      if (seen.has(value)) return value;
      seen.add(value);
      const walked = value.map(walk);
      seen.delete(value);
      return walked.some((element, i) => element !== value[i]) ? walked : value;
    }
    if (isPlainObject(value)) {
      if (seen.has(value)) return value;
      seen.add(value);
      let changed = false;
      const walked: Record<string, unknown> = {};
      for (const [key, member] of Object.entries(value)) {
        walked[key] = walk(member);
        if (walked[key] !== member) changed = true;
      }
      seen.delete(value);
      return changed ? walked : value;
    }
    return value;
  };
  seen.add(input);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) out[key] = isFile(value) ? value : walk(value);
  return next === 0 ? input : { ...out, ...parts };
};

// Outside the object literal: there, `satisfies` would infer the effect's
// error and requirements from `Protocol<unknown, unknown>` as `unknown`.
const call = (op: Operation, input: unknown) =>
  Effect.catchIf(
    // The REST protocol always has `call`.
    RestProtocol.call!(op, attachNestedFiles(input)),
    HttpClientError.isHttpClientError,
    (error) => Effect.fail(withoutToken(error)),
  );

const encode: typeof RestProtocol.encode = (args) =>
  RestProtocol.encode({ ...args, input: attachNestedFiles(args.input) });

const telegramProtocolMethods = { ...RestProtocol, encode, call } satisfies Protocol<
  unknown,
  unknown
>;

export const TelegramProtocol: ProtocolOf<typeof telegramProtocolMethods> = telegramProtocolMethods;
