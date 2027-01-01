import {
  HTTP_STATUS_MAP,
  InternalServerError,
  isRetryableServerStatus,
  RETRYABLE_HTTP_STATUSES,
} from "@distilled.cloud/core/errors";
import type { DecodeArgs, ErrorOf, Operation, Protocol } from "@distilled.cloud/core/protocol";
import { getAnn, InvalidInput, uriTemplate } from "@distilled.cloud/core/protocol-http";
import {
  restProtocol,
  type RestErrorEnvelope,
  type RestErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import { withResponseStatus } from "@distilled.cloud/core/response-status";
import { strict as strictResponse } from "@distilled.cloud/core/response-validation";
import { parseRetryAfter, parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import { send, withoutCredentials } from "@distilled.cloud/core/send";
import type * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import {
  ApiBaseUrl,
  Credentials,
  SessionCredentials,
  requestHeaders,
  type CredentialsConfig,
} from "./credentials.ts";
import {
  InstaboxAuthorizationError,
  InstaboxParseError,
  InstaboxRequestRejected,
  InstaboxRetryableConflict,
  UnknownInstaboxError,
  type InstaboxServiceError,
} from "./errors.ts";
import { acknowledgedResponseSymbol } from "./traits.ts";

const errorFields = (body: unknown) =>
  Predicate.isObject(body) && Predicate.isObject(body.error) ? body.error : undefined;

const errorEnvelope = (body: unknown): RestErrorEnvelope | undefined => {
  const fields = errorFields(body);
  if (fields === undefined) return undefined;
  const { code, message } = fields;
  return {
    code: typeof code === "string" ? code : undefined,
    message: typeof message === "string" ? message : undefined,
  };
};

/** Do not attach raw command output or an unparsed error frame to the public message. */
const safeError = (info: RestErrorInfo) => {
  const fields = errorFields(info.body);
  return {
    ...unknownErrorProps(info),
    message: "Instabox request failed",
    body: Redacted.make(info.body),
    requestId: typeof fields?.requestId === "string" ? fields.requestId : undefined,
    operationId:
      typeof fields?.operationId === "string" || fields?.operationId === null
        ? fields.operationId
        : undefined,
    retryable: typeof fields?.retryable === "boolean" ? fields.retryable : undefined,
  };
};

/**
 * Instabox's documented retryable flag is authoritative when it contradicts
 * the usual HTTP classification. Do not infer an exceptional retry from an
 * arbitrary body: only the documented conditional 409 conflicts are added.
 * The normal status classes and the core retry schedule remain in force.
 */
const classifyError = (info: RestErrorInfo, props = safeError) => {
  const fields = errorFields(info.body);
  if (typeof fields?.code !== "string" || typeof fields.message !== "string") return undefined;
  const normallyTransient =
    RETRYABLE_HTTP_STATUSES.has(info.status) || isRetryableServerStatus(info.status);
  if (fields.retryable === false && normallyTransient) {
    return new InstaboxRequestRejected(props(info));
  }
  if (
    fields.retryable === true &&
    info.status === 409 &&
    ["operation_conflict", "fork_unavailable", "machine_cooldown"].includes(fields.code)
  ) {
    return new InstaboxRetryableConflict({
      ...props(info),
      retryAfter: parseRetryAfter(info.headers),
    });
  }
  return undefined;
};

/** Session failures preserve the raw provider envelope only behind Redacted. */
const safeSessionError = (info: RestErrorInfo): ReturnType<typeof safeError> => ({
  ...safeError(info),
  code: undefined,
  requestId: undefined,
  operationId: undefined,
});

const classifySessionError = (info: RestErrorInfo) => {
  const explicit = classifyError(info, safeSessionError);
  if (explicit !== undefined) return explicit;
  const props = safeSessionError(info);
  const status = HTTP_STATUS_MAP[info.status as keyof typeof HTTP_STATUS_MAP];
  const response = { message: props.message, body: props.body };
  const retryAfter = parseRetryAfterForStatus(info.status, info.headers);
  if (status !== undefined) {
    return new status({ ...response, ...(retryAfter === undefined ? {} : { retryAfter }) });
  }
  if (isRetryableServerStatus(info.status)) {
    return new InternalServerError({
      ...response,
      ...(retryAfter === undefined ? {} : { retryAfter }),
    });
  }
  return new UnknownInstaboxError(props);
};

/** Expose only documented authorization outcomes; the raw envelope stays protected. */
const classifyBootstrapError = (info: RestErrorInfo) => {
  const fields = errorFields(info.body);
  const code = fields?.code;
  if (
    (info.status === 400 &&
      (code === "authorization_pending" ||
        code === "slow_down" ||
        code === "expired_token" ||
        code === "access_denied" ||
        code === "invalid_grant")) ||
    (info.status === 403 &&
      (code === "access_denied" || code === "invite_required" || code === "invite_invalid")) ||
    (info.status === 429 && code === "quota_exceeded")
  ) {
    const seconds = fields?.retryAfterSeconds;
    const retryAfter =
      code === "authorization_pending" || code === "slow_down" || code === "quota_exceeded"
        ? (parseRetryAfter(info.headers) ??
          (typeof seconds === "number" && Number.isSafeInteger(seconds) && seconds > 0
            ? Duration.seconds(seconds)
            : undefined))
        : undefined;
    return new InstaboxAuthorizationError({
      status: info.status,
      code,
      message: "Instabox authorization request failed",
      body: Redacted.make(info.body),
      retryAfter,
      reason:
        code === "expired_token" && fields?.reason === "key_revoked_unused"
          ? "key_revoked_unused"
          : undefined,
    });
  }
  return classifySessionError(info);
};

const errorOptions = {
  errorEnvelope,
  errorFieldsAt: "/error",
  parseError: ({ body, cause }: { body: unknown; cause: unknown }) =>
    new InstaboxParseError({
      body: Redacted.make(body),
      cause: Redacted.make(cause),
    }),
};

const authOptions = {
  ...errorOptions,
  baseUrl: (config: CredentialsConfig) => config.apiBaseUrl,
  headers: requestHeaders,
};

const keyRest = /*@__PURE__*/ restProtocol({
  ...authOptions,
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  classifyError: (info) => classifyError(info),
  unknownError: (info) => new UnknownInstaboxError(safeError(info)),
});

const sessionRest = /*@__PURE__*/ restProtocol({
  ...authOptions,
  credentials: /*@__PURE__*/ Effect.flatten(SessionCredentials),
  classifyError: classifySessionError,
  unknownError: (info) => new UnknownInstaboxError(safeSessionError(info)),
});

const requestReasons = {
  TransportError: HttpClientError.TransportError,
  EncodeError: HttpClientError.EncodeError,
  InvalidUrlError: HttpClientError.InvalidUrlError,
};
const responseReasons = {
  StatusCodeError: HttpClientError.StatusCodeError,
  DecodeError: HttpClientError.DecodeError,
  EmptyBodyError: HttpClientError.EmptyBodyError,
};

const detachedResponse = (response: HttpClientResponse.HttpClientResponse) =>
  HttpClientResponse.fromWeb(response.request, new Response(null, { status: response.status }));

/** Keep the native reason/category but not private transport diagnostics. */
const safeSessionTransport = <E>(error: E): E | HttpClientError.HttpClientError => {
  if (!HttpClientError.isHttpClientError(error)) return error;
  // Send already projects the operation route. Reuse its request sanitization
  // for direct protocol use as well, and drop untrusted cause/description.
  const { reason } = withoutCredentials(error);
  const request = reason.request;
  return new HttpClientError.HttpClientError({
    reason:
      "response" in reason
        ? new responseReasons[reason._tag]({
            request,
            response: detachedResponse(reason.response),
          })
        : new requestReasons[reason._tag]({ request }),
  });
};

// Public and explicit session credentials never use ambient browser cookies.
const noCookiesInit = /*@__PURE__*/ Effect.map(
  Effect.serviceOption(FetchHttpClient.RequestInit),
  (init) => ({ ...Option.getOrElse(init, () => ({})), credentials: "omit" as const }),
);

/** A private response cannot redirect a credential or body to another route. */
const privateHttp = /*@__PURE__*/ Effect.gen(function* () {
  const client = yield* HttpClient.HttpClient;
  const init = yield* noCookiesInit;
  const guarded = client.pipe(
    HttpClient.transformResponse(
      Effect.flatMap((response: HttpClientResponse.HttpClientResponse) => {
        if (response.status < 300 || response.status >= 400) return Effect.succeed(response);
        // Release the actual unread body, then refuse the sanitized response.
        const detached = detachedResponse(response);
        return Effect.scoped(Stream.toPull(response.stream)).pipe(
          Effect.andThen(HttpClientResponse.filterStatus(detached, () => false)),
        );
      }),
    ),
  );
  return {
    client: guarded,
    init: { ...init, redirect: "error" as const },
  };
});

const guardedProtocol = <E, R>(base: Protocol<E, R>) => {
  const { call, stream } = base;
  return {
    encode: base.encode,
    decode: (args: Parameters<typeof base.decode>[0]) =>
      base.decode(args).pipe(Effect.mapError(safeSessionTransport)),
    ...(call && {
      call: (op: Parameters<typeof call>[0], input: unknown) =>
        Effect.flatMap(privateHttp, ({ client, init }) =>
          call(op, input).pipe(
            Effect.provideService(HttpClient.HttpClient, client),
            Effect.provideService(FetchHttpClient.RequestInit, init),
            Effect.mapError(safeSessionTransport),
          ),
        ),
    }),
    ...(stream && {
      stream: (op: Parameters<typeof stream>[0], input: unknown) =>
        Stream.unwrap(
          Effect.map(privateHttp, ({ client, init }) =>
            stream(op, input).pipe(
              Stream.provideService(HttpClient.HttpClient, client),
              Stream.provideService(FetchHttpClient.RequestInit, init),
              Stream.mapError(safeSessionTransport),
            ),
          ),
        ),
    }),
  };
};

export const InstaboxSessionProtocol = /*@__PURE__*/ guardedProtocol(sessionRest);

const bootstrapRest = /*@__PURE__*/ restProtocol({
  ...errorOptions,
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (base) => base,
  headers: () => ({}),
  classifyError: classifyBootstrapError,
  unknownError: (info) => new UnknownInstaboxError(safeSessionError(info)),
});

const isAcknowledged = (ast: DecodeArgs["outputAst"]) =>
  getAnn(ast, acknowledgedResponseSymbol) === true;

const invalidAcknowledgement = (status: number, cause: string) =>
  withResponseStatus(
    new InstaboxParseError({ body: Redacted.make(undefined), cause: Redacted.make(cause) }),
    status,
  );

/** Validate token-bearing outputs regardless of the caller's usual lenient mode. */
const decodeBootstrap = (args: DecodeArgs) => {
  const { response, outputAst } = args;
  const ack = isAcknowledged(outputAst);
  if (ack && response.status === 204) {
    return response.text.pipe(
      Effect.flatMap((text) =>
        text === ""
          ? Effect.succeed(null)
          : Effect.fail(invalidAcknowledgement(204, "Expected an empty acknowledgement")),
      ),
      Effect.mapError(safeSessionTransport),
    );
  }
  return bootstrapRest.decode(args).pipe(
    Effect.provide(strictResponse),
    Effect.flatMap((value) =>
      ack && value === null
        ? Effect.fail(invalidAcknowledgement(response.status, "Expected the delivered key"))
        : Effect.succeed(value),
    ),
    Effect.mapError(safeSessionTransport),
  );
};

const callAcknowledged = (op: Operation, input: unknown) => {
  const ack = Predicate.isObject(input) ? input.ack : undefined;
  if (ack !== undefined && typeof ack !== "boolean") {
    return Effect.fail(
      new InvalidInput({ member: "ack", message: "Expected a boolean acknowledgement" }),
    );
  }
  // The response status and the caller's explicit ack are both required. Use
  // the native encode/send/decode seam only for this marked response.
  return Effect.flatMap(privateHttp, ({ client, init }) =>
    Effect.contextWith((context: Context.Context<HttpClient.HttpClient>) =>
      bootstrapRest.encode({ input, inputAst: op.inputAst, config: op.config }).pipe(
        Effect.flatMap((request) => send(context, client, request, true, uriTemplate(op.inputAst))),
        Effect.flatMap((response) =>
          response.status >= 200 &&
          response.status < 300 &&
          response.status !== (ack === true ? 204 : 200)
            ? Effect.scoped(Stream.toPull(response.stream)).pipe(
                Effect.andThen(
                  Effect.fail(
                    invalidAcknowledgement(response.status, "Unexpected acknowledgement status"),
                  ),
                ),
              )
            : decodeBootstrap({
                response,
                outputAst: op.outputAst,
                errors: op.errors,
                config: op.config,
              }),
        ),
        Effect.mapError(safeSessionTransport),
      ),
    ).pipe(
      Effect.provideService(HttpClient.HttpClient, client),
      Effect.provideService(FetchHttpClient.RequestInit, init),
    ),
  );
};

const bootstrap = /*@__PURE__*/ guardedProtocol(bootstrapRest);
const { call: bootstrapCall } = bootstrap;
export const InstaboxBootstrapProtocol = {
  ...bootstrap,
  decode: decodeBootstrap,
  ...(bootstrapCall && {
    call: (op: Operation, input: unknown) =>
      isAcknowledged(op.outputAst)
        ? callAcknowledged(op, input)
        : bootstrapCall(op, input).pipe(Effect.provide(strictResponse)),
  }),
};
export type InstaboxBootstrapOpError =
  | InstaboxServiceError
  | ErrorOf<typeof InstaboxBootstrapProtocol>;
export type InstaboxBootstrapOpContext = HttpClient.HttpClient;

// Common operations admit either credential. Resolve the calling-fiber
// snapshot once and provide it to the native REST protocol.
const { call: keyCall, stream: keyStream } = keyRest;
const { call: commonSessionCall, stream: commonSessionStream } = InstaboxSessionProtocol;
export const InstaboxProtocol = {
  ...keyRest,
  decode: (args: Parameters<typeof keyRest.decode>[0]) =>
    Effect.flatMap(Effect.flatten(Credentials), (config) =>
      config._tag === "SessionAccess"
        ? InstaboxSessionProtocol.decode(args).pipe(
            Effect.provideService(SessionCredentials, Effect.succeed(config)),
          )
        : keyRest.decode(args).pipe(Effect.provideService(Credentials, Effect.succeed(config))),
    ),
  ...(keyCall &&
    commonSessionCall && {
      call: (op: Parameters<typeof keyCall>[0], input: unknown) =>
        Effect.flatMap(Effect.flatten(Credentials), (config) =>
          config._tag === "SessionAccess"
            ? commonSessionCall(op, input).pipe(
                Effect.provideService(SessionCredentials, Effect.succeed(config)),
              )
            : keyCall(op, input).pipe(Effect.provideService(Credentials, Effect.succeed(config))),
        ),
    }),
  ...(keyStream &&
    commonSessionStream && {
      stream: (op: Parameters<typeof keyStream>[0], input: unknown) =>
        Stream.unwrap(
          Effect.map(Effect.flatten(Credentials), (config) =>
            config._tag === "SessionAccess"
              ? commonSessionStream(op, input).pipe(
                  Stream.provideService(SessionCredentials, Effect.succeed(config)),
                )
              : keyStream(op, input).pipe(
                  Stream.provideService(Credentials, Effect.succeed(config)),
                ),
          ),
        ),
    }),
};

const publicRest = /*@__PURE__*/ restProtocol({
  ...errorOptions,
  credentials: /*@__PURE__*/ Effect.flatten(ApiBaseUrl),
  baseUrl: (base) => base,
  headers: () => ({}),
  unknownError: (info) => new UnknownInstaboxError(safeError(info)),
});
const { call: publicCall, stream: publicStream } = publicRest;
export const InstaboxPublicProtocol = {
  ...publicRest,
  ...(publicCall && {
    call: (op: Parameters<typeof publicCall>[0], input: unknown) =>
      Effect.flatMap(noCookiesInit, (init) =>
        publicCall(op, input).pipe(Effect.provideService(FetchHttpClient.RequestInit, init)),
      ),
  }),
  ...(publicStream && {
    stream: (op: Parameters<typeof publicStream>[0], input: unknown) =>
      Stream.unwrap(
        Effect.map(noCookiesInit, (init) =>
          publicStream(op, input).pipe(Stream.provideService(FetchHttpClient.RequestInit, init)),
        ),
      ),
  }),
};

export type InstaboxOpError =
  | InstaboxServiceError
  | ErrorOf<typeof InstaboxProtocol>
  | ErrorOf<typeof InstaboxSessionProtocol>
  | ErrorOf<typeof InstaboxPublicProtocol>;
export type InstaboxOpContext = Credentials | HttpClient.HttpClient;
export type InstaboxSessionOpContext = SessionCredentials | HttpClient.HttpClient;
export type InstaboxPublicOpContext = HttpClient.HttpClient;
