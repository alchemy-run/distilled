/**
 * WeChatProtocol -- hand-written.
 *
 * Speaks the Official Accounts Platform API's convention. The generic
 * request/response machinery (trait-driven request building, wire-name
 * mapping, typed-error matchers) lives in `@distilled.cloud/core/protocol-http`;
 * this module supplies what is WeChat's own:
 *
 *   request:  the account's access token goes in the query,
 *             `?access_token=...`, on every API whose reference lists it
 *             (every API but the token APIs). It is an optional member of
 *             those operations: the call's own value wins (the web
 *             authorization APIs, `/sns/*`, take a user's token there), and
 *             the protocol fills in the credentials' token when the call
 *             leaves it out. Parameters go in the query, a JSON body, or a
 *             multipart/form-data body for an upload.
 *
 *   response: the body is the payload. A failure is a non-zero `errcode`
 *             with `errmsg`, with HTTP 200: per-operation matcher classes
 *             first, then the global codes (see errors.ts) as core's shared
 *             classes, then {@link WeChatError} with the code. A successful
 *             body that is not JSON (a media file download) is returned as
 *             its bytes.
 *
 * Because the token is in the URL, an `HttpClientError` (a transport
 * failure, or a body read that breaks off) would name it in its request. The
 * protocol replaces the token in that error's request URL with `<redacted>`
 * before the error leaves the SDK.
 */

import {
  Forbidden,
  InternalServerError,
  ServiceUnavailable,
  TooManyRequests,
  Unauthorized,
  isRetryableServerStatus,
} from "@distilled.cloud/core/errors";
import type {
  DeclaredError,
  DeclaredErrorClass,
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Operation,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import {
  buildRequest,
  getProps,
  hasPropAnn,
  mapKeys,
  matchTypedError,
  uriTemplate,
} from "@distilled.cloud/core/protocol-http";
import {
  declaredStatusClass,
  unwrapRedactedDeep,
  validateSuccess,
} from "@distilled.cloud/core/protocol-rest";
import { parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Send from "@distilled.cloud/core/send";
import { querySymbol } from "@distilled.cloud/core/trait";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import { Credentials } from "./credentials.ts";
import {
  UnknownWeChatError,
  WeChatError,
  WeChatParseError,
  type WeChatServiceError,
} from "./errors.ts";

/**
 * What every generated WeChat operation fails with besides its own errors:
 * the service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, WeChatOpError, WeChatOpContext>` explicitly so
 * the compiler never infers these back out of the schema generics.
 */
export type WeChatOpError = WeChatServiceError | ErrorOf<typeof WeChatProtocol>;

/** Context (requirements) shared by every generated WeChat operation. */
export type WeChatOpContext = Credentials | HttpClient.HttpClient;

/** The query member that carries the account's access token. */
const ACCESS_TOKEN = "access_token";

const isRecord = (u: unknown): u is Record<string, unknown> =>
  typeof u === "object" && u !== null && !Array.isArray(u);

const takesToken = new WeakMap<AST.AST, boolean>();

/** Whether the operation sends an access token: its input has the query member. */
const sendsToken = (inputAst: AST.AST): boolean => {
  let known = takesToken.get(inputAst);
  if (known === undefined) {
    known = getProps(inputAst).some(
      (prop) => String(prop.name) === ACCESS_TOKEN && hasPropAnn(prop, querySymbol),
    );
    takesToken.set(inputAst, known);
  }
  return known;
};

/**
 * An instance of `cls`, a class of the service's errors, built from the
 * operation's own list: `undefined` when the operation does not list the
 * class (every generated operation lists `WeChatServiceErrors`).
 */
const declaredError = <Props>(
  errors: ReadonlyArray<DeclaredErrorClass>,
  cls: new (props: Props) => unknown,
  props: Props,
): DeclaredError | undefined => {
  const known: unknown = cls;
  const Declared = errors.find((declared) => declared === known);
  return Declared === undefined ? undefined : new Declared(props);
};

type ErrorProps = { readonly message: string; readonly body: unknown };

/**
 * The global error codes, the same on every API
 * (https://developers.weixin.qq.com/doc/oplatform/developers/errCode/README.html).
 */
const GLOBAL_CODES: Record<number, new (props: ErrorProps) => unknown> = {
  [-1]: ServiceUnavailable,
  40001: Unauthorized,
  40014: Unauthorized,
  41001: Unauthorized,
  42001: Unauthorized,
  48001: Forbidden,
  48004: Forbidden,
  40164: Forbidden,
  61004: Forbidden,
  45011: TooManyRequests,
};

// The protocol is one module-level value shared by every operation, so it
// must not capture credentials -- `encode` reads them from the calling
// fiber's context on every request instead.
const encode = ({ input, inputAst }: EncodeArgs) =>
  Effect.gen(function* () {
    const creds = yield* Credentials;
    let plain: unknown;
    try {
      plain = unwrapRedactedDeep(input);
    } catch (cause) {
      // An input that contains itself: the walk overflows the stack.
      return yield* new SdkError({ message: `Cannot send the input: ${String(cause)}` });
    }
    const fields = isRecord(plain) ? plain : {};
    if (sendsToken(inputAst) && fields[ACCESS_TOKEN] === undefined) {
      const token = yield* creds.accessToken;
      plain = { ...fields, [ACCESS_TOKEN]: Redacted.value(token) };
    }
    return yield* buildRequest({ input: plain, inputAst, baseUrl: creds.apiBaseUrl, headers: {} });
  });

const decode = ({ response, outputAst, errors: errorClasses }: DecodeArgs) =>
  Effect.gen(function* () {
    // Read as BYTES first: a media download answers with the file, which a
    // text read would corrupt. Everything else decodes from the same buffer.
    const bytes = new Uint8Array(yield* response.arrayBuffer);
    const text = new TextDecoder().decode(bytes);
    let json: unknown;
    let nonJson = false;
    if (text.trim().length > 0) {
      try {
        json = JSON.parse(text);
      } catch {
        // A file, or an HTML error page.
        nonJson = true;
      }
    }
    const status = response.status;
    const headers = response.headers as Record<string, string | undefined>;
    const envelope = isRecord(json) ? json : undefined;
    const errcode = typeof envelope?.errcode === "number" ? envelope.errcode : undefined;
    const failed = status < 200 || status >= 300 || (errcode !== undefined && errcode !== 0);

    if (failed) {
      const errmsg = typeof envelope?.errmsg === "string" ? envelope.errmsg : undefined;
      const message =
        errmsg ?? (errcode !== undefined ? `errcode ${errcode}` : text.trim() || `HTTP ${status}`);
      const body = nonJson ? text : json;
      const plainHeaders = Object.fromEntries(
        Object.entries(headers).filter(
          (entry): entry is [string, string] => entry[1] !== undefined,
        ),
      );

      // 1. A per-operation typed error (matcher metadata on the class: none
      //    are generated today, but patches can add them, keyed on errcode).
      const typed = matchTypedError(
        errorClasses,
        status,
        [{ ...(errcode !== undefined ? { code: errcode } : {}), message }],
        { body, headers },
      );
      if (typed !== undefined) return yield* Effect.fail(typed);

      if (errcode !== undefined && errcode !== 0) {
        // 2. A global code: core's shared class.
        const Global = GLOBAL_CODES[errcode];
        if (Global !== undefined) {
          const error = declaredError(errorClasses, Global, { message, body });
          if (error !== undefined) return yield* Effect.fail(error);
        }
        // 3. Any other code.
        const wechatError = declaredError(errorClasses, WeChatError, {
          code: errcode,
          message,
          body,
        });
        if (wechatError !== undefined) return yield* Effect.fail(wechatError);
      }

      // 4. No `errcode`: core's class for the status (which the service
      //    declares), a retryable 5xx, or the unknown error.
      const StatusErrorClass = declaredStatusClass(status, errorClasses);
      if (StatusErrorClass) {
        return yield* Effect.fail(
          new StatusErrorClass({
            message,
            body,
            headers: plainHeaders,
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }
      if (isRetryableServerStatus(status)) {
        return yield* Effect.fail(
          new InternalServerError({
            message,
            body,
            headers: plainHeaders,
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }
      return yield* Effect.fail(
        new UnknownWeChatError({
          status,
          ...(errcode !== undefined ? { code: String(errcode) } : {}),
          message,
          body,
        }),
      );
    }

    // A successful body is the payload. Wire->TS key mapping is
    // schema-driven; sensitive members (access tokens) wrap in Redacted.
    // A body that is not JSON (a media file) is returned as its bytes;
    // strict mode fails it for a struct output. Parse errors withhold a body
    // that can hold a secret (core `validateSuccess`).
    return yield* validateSuccess(
      outputAst,
      json === undefined
        ? { value: bytes, body: text, nonJson }
        : { value: mapKeys(outputAst, json, "decode"), body: json, nonJson },
      (info) => new WeChatParseError(info),
    );
  });

/** What every `HttpClientError` reason class takes. */
interface ReasonProps {
  readonly request: HttpClientRequest.HttpClientRequest;
  readonly response?: HttpClientResponse.HttpClientResponse;
  readonly cause?: unknown;
  readonly description?: string;
}

/** `access_token=<value>` in a request URL. */
const TOKEN_PARAM = /([?&]access_token=)[^&#]*/;

/** `error` with `<redacted>` in place of the access token in its request URL. */
const withoutToken = (error: HttpClientError.HttpClientError): HttpClientError.HttpClientError => {
  const reason = error.reason;
  const url = reason.request.url;
  if (!TOKEN_PARAM.test(url)) return error;
  const request = HttpClientRequest.setUrl(
    reason.request,
    url.replace(TOKEN_PARAM, "$1<redacted>"),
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

/** encode, send, decode -- what core runs for a protocol without `call`. */
const call = (op: Operation, input: unknown) =>
  Effect.catchIf(
    Effect.withFiber((fiber) => {
      const context = fiber.context as Context.Context<any>;
      const client = Context.get(context, HttpClient.HttpClient);
      return Effect.flatMap(
        encode({ input, inputAst: op.inputAst, config: op.config }),
        (request) =>
          Effect.flatMap(
            Send.send(context, client, request, undefined, uriTemplate(op.inputAst)),
            (response) =>
              decode({ response, outputAst: op.outputAst, errors: op.errors, config: op.config }),
          ),
      );
    }),
    HttpClientError.isHttpClientError,
    (error) => Effect.fail(withoutToken(error)),
  );

const wechatProtocolMethods = { encode, decode, call } satisfies Protocol<unknown, unknown>;

export const WeChatProtocol: ProtocolOf<typeof wechatProtocolMethods> = wechatProtocolMethods;
