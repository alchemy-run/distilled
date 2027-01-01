/**
 * GcpProtocol -- hand-written.
 *
 * Speaks Google's JSON REST protocol as the distilled gcp client did. The
 * generic trait helpers live in `@distilled.cloud/core/protocol-http`; this
 * module supplies what is GCP's own:
 *
 *   request:  credentials -> `Authorization: Bearer <access token>`; the
 *             per-service base URL (rootUrl + servicePath) read from the
 *             extended `T.Http({ ... baseUrl })` trait; `{+param}`
 *             path tokens (Google discovery paths like `v1/{+name}` carry
 *             multi-segment resource names) keep their `/` and `%XX`
 *             escapes and encode the rest, with core's label checks;
 *             query params (arrays as repeated `k=v`), plus `alt=json`
 *             on every request (`alt=media` on a download); a single
 *             `HttpBody()` member as the whole JSON request body; a
 *             `Media()` member as a file sent to the method's upload URL
 *             (`./media-upload.ts`), which `call` finishes for a
 *             resumable upload.
 *
 *   response: 2xx JSON body returned as-is (GCP wire names are already the
 *             TS-facing names), or a download's bytes as a stream.
 *             A server-streaming method answers a JSON array of messages:
 *             a plain call returns the array, and `.stream()` emits each
 *             message as it arrives (its `framing`, core `jsonArray`). Failures
 *             carry the standard GCP error envelope
 *             `{ error: { code, message, status, details } }` --
 *             dispatch is per-op matcher classes (`matchTypedError`, which
 *             reads their declared `status` and `details` under `error`)
 *             then core's class for the HTTP status, which the service
 *             declares (`GcpServiceErrors`); every error carries the body
 *             and headers. Unmatched statuses -> `UnknownGCPError`. A 2xx
 *             long-running operation that finished with an `error` fails
 *             the same way, with the HTTP status its code maps to.
 */

import { resolveNode } from "@distilled.cloud/core/annotations";
import * as API from "@distilled.cloud/core/api";
import { InternalServerError, isRetryableServerStatus } from "@distilled.cloud/core/errors";
import { GRPC_HTTP_STATUS, GRPC_STATUS_NAMES } from "@distilled.cloud/core/grpc-status";
import type {
  DecodeArgs,
  EncodeArgs,
  ErrorOf,
  Operation,
  Protocol,
  ProtocolOf,
} from "@distilled.cloud/core/protocol";
import {
  bigIntsBelow,
  encodeLabel,
  getAnn,
  getProps,
  hasPropAnn,
  checkLabel,
  InvalidInput,
  mapKeys,
  matchTypedError,
  nameOf,
  responseErrorFields,
} from "@distilled.cloud/core/protocol-http";
import {
  declaredStatusClass,
  type FramedBody,
  hasSensitiveMember,
  type RawBody,
  readBinaryResponse,
  type StreamFraming,
  unwrapRedactedDeep,
  validateSuccess,
} from "@distilled.cloud/core/protocol-rest";
import { withResponseStatus } from "@distilled.cloud/core/response-status";
import { parseRetryAfterForStatus } from "@distilled.cloud/core/retry-after";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Send from "@distilled.cloud/core/send";
import {
  bodySymbol,
  headerSymbol,
  httpBodySymbol,
  httpSymbol,
  labelSymbol,
  querySymbol,
} from "@distilled.cloud/core/trait";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import type * as AST from "effect/SchemaAST";
import type * as Stream from "effect/Stream";
import { Credentials, type Config } from "./credentials-service.ts";
import * as Endpoint from "./endpoint.ts";
import { type GcpServiceError, GCPParseError, UnknownGCPError } from "./errors.ts";
import {
  CHUNK_SIZE,
  contentTypeOf,
  mediaBody,
  multipartBody,
  type ResumableUpload,
  sizeOf,
  uploadResumable,
} from "./media-upload.ts";
import * as Region from "./region.ts";
import { type GcpHttpTrait, mediaContentTypeSymbol, mediaSymbol } from "./traits.ts";

/**
 * What every generated GCP operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials
 * fails with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, <Op>Error, GcpOpContext>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type GcpOpError = GcpServiceError | ErrorOf<typeof GcpProtocol | typeof GcpPublicProtocol>;

/** Context (requirements) shared by every generated GCP operation. */
export type GcpOpContext = Credentials | HttpClient.HttpClient;

/** Context of an operation that takes no credentials (Google's OAuth token endpoint). */
export type GcpPublicOpContext = HttpClient.HttpClient;

/** Serialize one query member: arrays as repeated `k=v`, scalars stringified. */
const appendQuery = (query: URLSearchParams, name: string, value: unknown): void => {
  if (Array.isArray(value)) {
    for (const v of value) appendQuery(query, name, v);
  } else if (value !== undefined && value !== null) {
    query.append(name, String(value));
  }
};

/** A body member as JSON: its `bigint` values as strings of digits. */
const toWire = (type: AST.AST, value: unknown): unknown =>
  bigIntsBelow(type) === undefined ? value : mapKeys(type, value, "encode", undefined, true);

/**
 * Shape of GCP's standard error envelope as documented at
 * <https://cloud.google.com/apis/design/errors>:
 *
 * ```json
 * { "error": { "code": 400, "message": "...", "status": "FAILED_PRECONDITION",
 *   "details": [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", ... }] } }
 * ```
 */
const extractGCPErrorEnvelope = (
  errorBody: unknown,
): {
  code: number | undefined;
  message: string | undefined;
  status: string | undefined;
  details: ReadonlyArray<unknown> | undefined;
} => {
  const none = {
    code: undefined,
    message: undefined,
    status: undefined,
    details: undefined,
  };
  if (typeof errorBody !== "object" || errorBody === null || !("error" in errorBody)) {
    return none;
  }
  const err = (errorBody as { error?: unknown }).error;
  if (typeof err !== "object" || err === null) return none;
  const e = err as {
    code?: unknown;
    message?: unknown;
    status?: unknown;
    details?: unknown;
  };
  return {
    code: typeof e.code === "number" ? e.code : undefined,
    message: typeof e.message === "string" ? e.message : undefined,
    status: typeof e.status === "string" ? e.status : undefined,
    details: Array.isArray(e.details) ? e.details : undefined,
  };
};

interface FailedOperation {
  readonly status: number | undefined;
  readonly code: string | undefined;
  readonly message: string | undefined;
}

/**
 * Read a finished, failed long-running operation from a 2xx body: a
 * `google.longrunning.Operation` (`done` with a `google.rpc.Status` error),
 * or a Compute-style operation (`status: "DONE"`, `error.errors[]`, and
 * `httpErrorStatusCode`).
 */
const failedOperation = (body: unknown): FailedOperation | undefined => {
  if (typeof body !== "object" || body === null) return undefined;
  const op = body as {
    done?: unknown;
    status?: unknown;
    httpErrorStatusCode?: unknown;
    error?: unknown;
  };
  if (typeof op.error !== "object" || op.error === null) return undefined;
  const error = op.error as { code?: unknown; message?: unknown; errors?: unknown };
  if (op.done === true && typeof error.code === "number" && error.code !== 0) {
    return {
      status: GRPC_HTTP_STATUS[error.code] ?? 500,
      code: GRPC_STATUS_NAMES[error.code],
      message: typeof error.message === "string" ? error.message : undefined,
    };
  }
  if (op.status === "DONE" && Array.isArray(error.errors) && error.errors.length > 0) {
    const first = (error.errors[0] ?? {}) as { code?: unknown; message?: unknown };
    const status = op.httpErrorStatusCode;
    return {
      status: typeof status === "number" && status >= 400 ? status : undefined,
      code: typeof first.code === "string" ? first.code : undefined,
      message: typeof first.message === "string" ? first.message : undefined,
    };
  }
  return undefined;
};

/** A call's first request, and what a resumable upload sends after it. */
interface Built {
  readonly request: HttpClientRequest.HttpClientRequest;
  readonly resumable?: ResumableUpload;
  /** The body is the caller's stream, sent once. */
  readonly oneShot: boolean;
  /** The request's path with its `{label}` names: the `template` of `Send.send`. */
  readonly template: string;
}

const templateOf = (base: string, path: string): string =>
  `${base.replace(/^[a-z][a-z\d+.-]*:\/\/[^/]*/i, "").replace(/^(?!\/)/, "/")}${path}`;

/**
 * The headers every request of a call carries: the bearer token, and the
 * project quota is billed to (user credentials need it for many APIs).
 * The Credentials service holds an effect -- resolving it on each request
 * picks up externally-rotated tokens.
 */
export const authHeaders = Effect.gen(function* () {
  const resolveCredentials = yield* Credentials;
  const creds: Config = yield* resolveCredentials;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${Redacted.value(creds.accessToken)}`,
  };
  if (creds.quotaProject) headers["X-Goog-User-Project"] = creds.quotaProject;
  return headers;
});

/**
 * Encode a `{+name}` label the way RFC 6570 reserved expansion and Google's
 * own clients do: keep the `/` separators and any `%XX` escape, encode the
 * rest of each segment. Google documents IDs that hold a `/` as one escaped
 * segment, e.g. the quota metric in
 * `.../consumerQuotaMetrics/compute.googleapis.com%2Fcpus/limits/%2Fproject%2Fregion`;
 * encoding that `%` again (`%252F`) addresses another resource.
 */
const encodeReservedLabel = Effect.fnUntraced(function* (member: string, value: unknown) {
  yield* checkLabel(member, value, true);
  const segments = String(value).replace(/^\/+/, "").split("/");
  // A URL parser reads `%2e` as `.`, so an escaped dot segment moves up a level too.
  if (segments.some((s) => /^(\.|%2e){1,2}$/i.test(s))) {
    return yield* new InvalidInput({
      member,
      message: `Input member ${member} cannot be ${JSON.stringify(String(value))}: as a path label it would address another resource`,
    });
  }
  return yield* Effect.try({
    try: () =>
      segments
        .map((segment) =>
          segment
            .split(/(%[0-9A-Fa-f]{2})/)
            .map((part, i) => (i % 2 === 1 ? part : encodeURIComponent(part)))
            .join(""),
        )
        .join("/"),
    catch: (cause) =>
      new InvalidInput({
        member,
        message: `Input member ${member} cannot be ${JSON.stringify(String(value))}: ${String(cause)}`,
      }),
  });
});

/** The file of a resumable session opened without it (`./resumable-upload.ts`). */
export interface SessionFile {
  readonly contentType: string;
  readonly size: number | undefined;
}

// The protocol is one module-level value shared by every operation, so it
// must not capture credentials -- `build` resolves Credentials from the
// calling fiber's context on every request. With `session`, the request is
// the first of a resumable upload whose file the caller sends itself: the
// input's `media` is not read.
const buildWith =
  <E, R>(headersOf: Effect.Effect<Record<string, string>, E, R>) =>
  ({ input, inputAst }: Pick<EncodeArgs, "input" | "inputAst">, session?: SessionFile) =>
    Effect.gen(function* () {
      const headers = { ...(yield* headersOf) };
      const http = getAnn(inputAst, httpSymbol) as GcpHttpTrait | undefined;
      if (!http) {
        return yield* Effect.fail(
          new SdkError({ message: "operation input is missing the Http() trait" }),
        );
      }
      // Sensitive members are `Redacted<string>`; the wire wants the string.
      const inputObj = unwrapRedactedDeep(input ?? {}) as Record<string, unknown>;

      const query = new URLSearchParams();
      let uri = http.uri;
      let mediaUri = http.media?.path;
      let rawBody: unknown;
      const bodyBag: Record<string, unknown> = {};
      let hasBodyBag = false;
      let media: RawBody | undefined;
      let mediaContentType: string | undefined;

      for (const prop of getProps(inputAst)) {
        const value = inputObj[String(prop.name)];
        if (value === undefined) continue;

        if (hasPropAnn(prop, labelSymbol)) {
          const token = nameOf(prop, labelSymbol);
          // `{+name}` is a multi-segment resource name (`projects/p/secrets/s`):
          // RFC 6570 reserved expansion keeps `/` and `%XX` escapes
          // (`encodeReservedLabel`). Plain `{name}` is fully encoded.
          const greedy = uri.includes(`{+${token}}`);
          const label = yield* greedy
            ? encodeReservedLabel(String(prop.name), value)
            : encodeLabel(String(prop.name), value);
          uri = uri.replace(greedy ? `{+${token}}` : `{${token}}`, () => label);
          // The upload path carries the same tokens.
          mediaUri = mediaUri?.replace(greedy ? `{+${token}}` : `{${token}}`, () => label);
        } else if (hasPropAnn(prop, mediaSymbol)) {
          media = value as RawBody;
        } else if (hasPropAnn(prop, mediaContentTypeSymbol)) {
          mediaContentType = String(value);
        } else if (hasPropAnn(prop, querySymbol)) {
          appendQuery(query, nameOf(prop, querySymbol), value);
        } else if (hasPropAnn(prop, headerSymbol)) {
          headers[nameOf(prop, headerSymbol).toLowerCase()] = String(value);
        } else if (hasPropAnn(prop, httpBodySymbol)) {
          // The generated `body` member IS the whole JSON request body.
          rawBody = toWire(prop.type, value);
        } else {
          // Plain members (patch-introduced) become JSON body fields.
          bodyBag[nameOf(prop, bodySymbol)] = toWire(prop.type, value);
          hasBodyBag = true;
        }
      }
      // Ask for JSON: an API whose discovery `alt` defaults to something else
      // (Groups Settings defaults to `atom`) answers in that format otherwise.
      // Google's own clients send `alt=json` on every request.
      if (http.download) query.set("alt", "media");
      else if (!query.has("alt")) query.set("alt", "json");

      // Optional overrides, read from the calling fiber like Credentials but
      // never listed in an operation's requirements.
      const override = Option.getOrUndefined(
        Option.flatten(yield* Effect.serviceOption(Endpoint.Endpoint)),
      );
      const mode = Option.getOrElse(
        yield* Effect.serviceOption(Region.RegionalEndpoints),
        () => "required" as const,
      );
      const resolve = (base: string) =>
        override !== undefined
          ? Endpoint.withEndpoint(base, override)
          : Region.endpointFor(base, uri, mode);
      const body = rawBody !== undefined ? rawBody : hasBodyBag ? bodyBag : undefined;
      // A request to the method's upload URL (see ./media-upload.ts).
      const toUpload = (root: string, path: string, uploadType: string) => {
        query.set("uploadType", uploadType);
        return HttpClientRequest.make(http.method)(
          `${resolve(root)}${path}?${query.toString()}`,
        ).pipe(HttpClientRequest.setHeaders(headers));
      };
      // A session's first request: the metadata, and what the file will be.
      const opening = (root: string, path: string, contentType: string, size: number | undefined) =>
        toUpload(root, path, "resumable").pipe(
          HttpClientRequest.setHeaders({
            "x-upload-content-type": contentType,
            ...(size === undefined ? {} : { "x-upload-content-length": String(size) }),
          }),
          body === undefined ? (r) => r : HttpClientRequest.bodyJsonUnsafe(body),
        );

      if (session !== undefined) {
        if (http.media === undefined || mediaUri === undefined || !http.media.resumable) {
          return yield* Effect.fail(
            new SdkError({ message: "operation takes no resumable upload" }),
          );
        }
        return {
          request: opening(http.media.root, mediaUri, session.contentType, session.size),
          oneShot: false,
          template: templateOf(http.media.root, http.media.path),
        } satisfies Built;
      }

      if (media === undefined) {
        const qs = query.toString();
        const url = `${resolve(http.baseUrl)}${uri}${qs ? `?${qs}` : ""}`;
        let request = HttpClientRequest.make(http.method)(url).pipe(
          HttpClientRequest.setHeaders(headers),
        );
        if (body !== undefined && http.method !== "GET" && http.method !== "HEAD") {
          request = request.pipe(HttpClientRequest.bodyJsonUnsafe(body));
        }
        return {
          request,
          oneShot: false,
          template: templateOf(http.baseUrl, http.uri),
        } satisfies Built;
      }

      // A file goes to the method's upload URL (see ./media-upload.ts).
      if (http.media === undefined || mediaUri === undefined) {
        return yield* Effect.fail(
          new SdkError({ message: "operation takes no media, but its input has one" }),
        );
      }
      const contentType = contentTypeOf(media, mediaContentType);
      const size = sizeOf(media);
      const oneShot = size === undefined;
      const resumable =
        http.media.resumable && (body !== undefined || size === undefined || size > CHUNK_SIZE);
      if (!resumable) {
        const request = toUpload(
          http.media.root,
          mediaUri,
          body === undefined ? "media" : "multipart",
        );
        return {
          request: request.pipe(
            HttpClientRequest.setBody(
              body === undefined
                ? mediaBody(media, contentType)
                : multipartBody(body, media, contentType),
            ),
          ),
          oneShot,
          template: templateOf(http.media.root, http.media.path),
        } satisfies Built;
      }
      return {
        request: opening(http.media.root, mediaUri, contentType, size),
        resumable: { media, contentType, headers, oneShot },
        oneShot,
        template: templateOf(http.media.root, http.media.path),
      } satisfies Built;
    });

export const build = buildWith(authHeaders);
const buildPublic = buildWith(Effect.succeed<Record<string, string>>({}));

const encode = (args: EncodeArgs) => Effect.map(build(args), (built) => built.request);
const encodePublic = (args: EncodeArgs) => Effect.map(buildPublic(args), (built) => built.request);

export const decode = ({ response, outputAst, errors }: DecodeArgs) =>
  Effect.gen(function* () {
    if (response.status >= 200 && response.status < 300) {
      const download = readBinaryResponse(response, outputAst);
      if (download !== undefined) return yield* download;
    }
    // Read as text and parse tolerantly -- some error responses (proxies,
    // HTML error pages) carry non-JSON bodies. A body read that fails (reset
    // or abort mid-body) fails the call with its `HttpClientError`.
    const text = (yield* response.text) ?? "";
    let json: unknown;
    let nonJson = false;
    if (text.trim().length > 0) {
      try {
        json = JSON.parse(text);
      } catch {
        nonJson = true;
      }
    }
    const operation = response.status < 400 && !nonJson ? failedOperation(json) : undefined;
    const status = operation?.status ?? response.status;

    if (response.status >= 400 || operation !== undefined) {
      const headers = response.headers as Record<string, string | undefined>;
      const envelope = extractGCPErrorEnvelope(json);
      const message =
        operation?.message ?? envelope.message ?? (nonJson && text ? text : String(status));

      // 1. Per-operation typed error (matcher metadata on the class). A
      //    message-or-status matcher (e.g. IAM ServiceAccountQuotaExceeded)
      //    has to win over the generic HTTP_STATUS_MAP class, or quota
      //    lands as UnknownGCPError / TooManyRequests with no catchable tag.
      // The envelope's fields sit under `error`; core reads a typed error's
      // declared `status` and `details` there.
      const failure = { body: nonJson ? text : json, headers, fieldsAt: "/error" };
      const code = operation === undefined ? envelope.code : undefined;
      const typed = matchTypedError(errors, status, [{ code, message }], failure);
      if (typed !== undefined) return yield* Effect.fail(typed);

      // 2. Status dispatch: core's class for the status, which the service
      //    declares. The constructed instance shares its `_tag` with the
      //    per-service typed error classes and carries the body (the
      //    envelope's `status` and `details` are under `body.error`).
      const ErrorClass = declaredStatusClass(status, errors);
      if (ErrorClass) {
        return yield* Effect.fail(
          new ErrorClass({
            message,
            ...responseErrorFields(undefined, failure),
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }

      // 3. Any other retryable 5xx -> retryable server error, as in core's REST
      //    protocol.
      if (isRetryableServerStatus(status)) {
        return yield* Effect.fail(
          new InternalServerError({
            message,
            ...responseErrorFields(undefined, failure),
            retryAfter: parseRetryAfterForStatus(status, headers),
          }),
        );
      }

      return yield* Effect.fail(
        new UnknownGCPError({
          status,
          code: operation?.code ?? envelope.status,
          message,
          details: envelope.details,
          body: json ?? text,
        }),
      );
    }

    // Empty bodies (204 / empty 200) decode to an empty object so
    // `<Op>Response {}` outputs stay well-typed, and to `[]` for the array a
    // server-streaming method answers.
    return yield* decodeSuccess(
      outputAst,
      json === undefined && !nonJson ? (resolveNode(outputAst)._tag === "Arrays" ? [] : {}) : json,
      text,
      nonJson,
    );
  });

/**
 * A 2xx JSON body (or one message of a stream) as the payload: GCP wire
 * names are already the TS-facing names, and its 64-bit integers are read
 * as `bigint`. Strict mode (core/response-validation) checks it against
 * the schema, and sensitive members come back Redacted (core
 * `validateSuccess`).
 */
const decodeSuccess = (ast: AST.AST, json: unknown, text: string, nonJson: boolean) =>
  validateSuccess(
    ast,
    {
      value: nonJson
        ? text
        : bigIntsBelow(ast) === undefined
          ? json
          : mapKeys(ast, json, "decode", undefined, true),
      body: nonJson ? text : json,
      nonJson,
    },
    (info) => new GCPParseError(info),
  );

// Core's encode -> send -> decode, with the rest of a resumable upload
// between the session's first answer and the decode.
const callWith =
  <E, R>(builder: ReturnType<typeof buildWith<E, R>>) =>
  (op: Operation, input: unknown) =>
    Effect.withFiber((fiber) => {
      const context = fiber.context as Context.Context<any>;
      const client = Context.get(context, HttpClient.HttpClient);
      const finish = (response: HttpClientResponse.HttpClientResponse) =>
        Effect.mapError(
          decode({ response, outputAst: op.outputAst, errors: op.errors, config: op.config }),
          (error) => withResponseStatus(error, response.status),
        );
      return Effect.flatMap(builder({ input, inputAst: op.inputAst }), (built) =>
        Effect.flatMap(
          Send.send(context, client, built.request, built.oneShot, built.template),
          (response) =>
            built.resumable === undefined || response.status < 200 || response.status >= 300
              ? finish(response)
              : Effect.flatMap(uploadResumable(context, client, built.resumable, response), finish),
        ),
      );
    });

type Failure = Effect.Error<ReturnType<typeof decode>> | Effect.Error<ReturnType<typeof build>>;

/**
 * `.stream()` of a server-streaming method: the request a plain call sends,
 * and each message of the answer's JSON array as it arrives. A failed
 * status fails as a plain call does, before any message.
 */
const streamWith =
  <E, R>(builder: ReturnType<typeof buildWith<E, R>>) =>
  (op: Operation, input: unknown): Stream.Stream<unknown, Failure | E | SdkError, R> => {
    const framing = op.config.framing as StreamFraming | undefined;
    if (framing === undefined) return API.cannotStream(op);
    const itemAst = op.config.items?.ast ?? op.outputAst;
    const open = Effect.withFiber((fiber) => {
      const context = fiber.context as Context.Context<any>;
      const client = Context.get(context, HttpClient.HttpClient);
      return Effect.flatMap(builder({ input, inputAst: op.inputAst }), (built) =>
        Effect.flatMap(
          Send.send(context, client, built.request, built.oneShot, built.template),
          (response) =>
            response.status >= 400
              ? Effect.flatMap(
                  Effect.mapError(
                    decode({
                      response,
                      outputAst: op.outputAst,
                      errors: op.errors,
                      config: op.config,
                    }),
                    (error) => withResponseStatus(error, response.status),
                  ),
                  // A failed status always decodes to a failure.
                  () =>
                    Effect.fail(
                      new SdkError({ message: `HTTP ${response.status} decoded as a success` }),
                    ),
                )
              : Effect.succeed<FramedBody<Failure | E | SdkError>>({
                  body: response.stream,
                  item: (json, text) => decodeSuccess(itemAst, json, text, false),
                  invalid: (text) =>
                    new GCPParseError({
                      body: hasSensitiveMember(itemAst) ? "[REDACTED]" : text,
                      cause: "Invalid JSON frame",
                    }),
                  error: (json, text) =>
                    new UnknownGCPError({
                      status: response.status,
                      message:
                        extractGCPErrorEnvelope(json).message ?? `the stream failed: ${text}`,
                      body: json ?? text,
                    }),
                }),
        ),
      );
    });
    return framing.stream(open);
  };

const gcpProtocolMethods = {
  encode,
  decode,
  call: callWith(build),
  stream: streamWith(build),
} satisfies Protocol<unknown, unknown>;

export const GcpProtocol: ProtocolOf<typeof gcpProtocolMethods> = gcpProtocolMethods;

const gcpPublicProtocolMethods = {
  encode: encodePublic,
  decode,
  call: callWith(buildPublic),
  stream: streamWith(buildPublic),
};

/** The protocol of an operation that takes no credentials: no `Authorization` header. */
export const GcpPublicProtocol: ProtocolOf<typeof gcpPublicProtocolMethods> =
  gcpPublicProtocolMethods;
