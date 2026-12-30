/**
 * gRPC (binary protobuf) protocol for proto-sourced SDKs.
 *
 * Proto SDKs are generated as REST-shaped operations: each RPC is
 * `POST /<package>.<Service>/<Method>` with a proto3 JSON body. Servers that
 * accept JSON (Connect, grpc-gateway) use {@link restProtocol} directly.
 * Servers that only speak gRPC use this protocol, which builds the request
 * with the REST protocol and speaks gRPC on the wire. `grpcProtocol(options)`
 * builds a core protocol (core/protocol):
 *
 * - **Request**: the proto3 JSON body is transcoded to one protobuf message
 *   ({@link encodeMessageOrThrow}) in one gRPC frame, sent as `application/grpc`.
 * - **Transport**: the call goes through the `HttpClient` the
 *   `GrpcTransport` reference holds, or the caller's `HttpClient` when it
 *   holds none (see `@distilled.cloud/core/grpc-transport`). Plain `fetch`
 *   works where a proxy bridges HTTP/1.1 to gRPC (envoy).
 * - **gRPC-Web**: with `web: true` the request is sent as
 *   `application/grpc-web+proto`, which servers such as `tonic-web` answer
 *   over HTTP/1.1. The reply's trailers arrive as the last frame of its body,
 *   so plain `fetch` sees every status.
 * - **Status**: the call's `grpc-status` is read from the trailers, or from
 *   the headers of a trailers-only reply. A transport that can't see
 *   trailers (`fetch`) leaves only the headers; a reply with message frames
 *   and no status there is treated as OK.
 * - **Errors**: a non-zero status becomes the operation's typed error. The
 *   REST decoder receives `{ code, status, message }` (`{ code: 5, status:
 *   "NOT_FOUND", ... }`) with the HTTP status grpc-gateway maps the code to
 *   (`NOT_FOUND` -> 404, `UNAVAILABLE` -> 503, ...), so error matchers key on
 *   the numeric gRPC `code`, and categories and retries follow the HTTP
 *   status.
 * - **Response**: protobuf messages are transcoded back to proto3 JSON and
 *   decoded by the operation's output schema, so schemas, sensitive values
 *   and response validation behave exactly as for REST.
 *
 * A server-streaming method's output is `{ items: [message, ...] }`. Calling
 * the operation (see `API.makeStreaming`) returns a stream that emits each
 * message as it arrives, and stopping the stream cancels the call.
 *
 * A method whose request streams (client streaming or bidirectional, marked
 * in its descriptor) takes a `Stream` of input messages: each is encoded as a
 * unary request is and written as its own frame while the reply is read,
 * through a transport marked `fullDuplex` (`grpc-transport-node-http2`); any
 * other transport, and gRPC-Web, fail the call with an `SdkError` before
 * anything is sent. The input's failure fails the call with that same
 * failure, and the transport resets the stream. Such a call is never
 * retried: its body can be read only once.
 *
 * {@link Deadline} bounds calls in its scope: it is sent as `grpc-timeout`
 * and enforced here, and a call that runs past it fails with
 * `DEADLINE_EXCEEDED` (code 4).
 */

import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Stream from "effect/Stream";
import { fromBase64Url } from "./base64.ts";
import { GRPC_HTTP_STATUS, GRPC_STATUS_NAMES } from "./grpc-status.ts";
import {
  GrpcTransport,
  hasTrailers,
  isFullDuplex,
  type Metadata,
  trailersOf,
  withMetadata,
} from "./grpc-transport.ts";
import * as MaxMessageBytes from "./max-message-bytes.ts";
import {
  decodeMessageOrThrow,
  encodeMessageOrThrow,
  frame,
  FrameReader,
  FrameTooLargeError,
  type ProtoDescriptors,
} from "./protobuf.ts";
import { InvalidInput, matchTypedError, streamBodyBindings } from "./protocol-http.ts";
import {
  restPrepareEncoder,
  restProtocolMethods,
  type RestParseErrorInfo,
  type RestPrepareEncoder,
  type RestProtocolError,
  type RestProtocolOptions,
} from "./protocol-rest.ts";
import type {
  DeclaredError,
  DecodeArgs as ProtocolDecodeArgs,
  EncodeArgs,
  Operation,
  Protocol,
} from "./protocol.ts";
import { SdkError } from "./sdk-error.ts";
import * as Send from "./send.ts";

export { GRPC_HTTP_STATUS, GRPC_STATUS_NAMES } from "./grpc-status.ts";

/**
 * The deadline of gRPC calls in its scope, from when each call starts.
 * `undefined` (the default) sets none.
 *
 * ```ts
 * router.taskExecWait(input).pipe(Effect.provideService(Deadline, "30 seconds"));
 * ```
 */
export const Deadline = /*@__PURE__*/ Context.Reference<Duration.Input | undefined>(
  "@distilled.cloud/core/protocol-grpc/Deadline",
  { defaultValue: () => undefined },
);

/**
 * Metadata sent when a call whose request streams opens, one header field
 * per entry, so a name can repeat (`[["x-a", "1"], ["x-a", "2"]]` sends two
 * `x-a` fields, which `Headers` would join into one). Names lowercase.
 * Custom gRPC metadata only: printable ASCII values, no reserved or configured headers.
 * Unary and server-streaming calls ignore it. Default none.
 *
 * ```ts
 * session(input).pipe(Stream.provideService(CallMetadata, [["x-a", "1"], ["x-a", "2"]]));
 * ```
 */
export const CallMetadata = /*@__PURE__*/ Context.Reference<Metadata>(
  "@distilled.cloud/core/protocol-grpc/CallMetadata",
  { defaultValue: () => [] },
);

/** Custom gRPC metadata: lowercase names and printable ASCII values; exclude transport-owned fields. */
const isField = ([name, value]: readonly [string, string]): boolean =>
  /^[0-9a-z_.-]+$/.test(name) &&
  /^[\x20-\x7e]*$/.test(value) &&
  !/^(?:grpc-|(?:connection|content-length|content-type|host|keep-alive|proxy-connection|te|transfer-encoding|upgrade|user-agent)$)/.test(
    name,
  );

/**
 * What this module's own code fails with, whatever the options: the errors
 * every gRPC protocol declares. They are the REST protocol's: a message the
 * descriptors can't encode (`InvalidInput`), a request or reply gRPC can't
 * use (`SdkError`), the transport, a body or its trailers
 * (`HttpClientError`), and a 5xx status that neither the operation nor its
 * service declares (`InternalServerError`).
 */
export type GrpcProtocolError = RestProtocolError;

/**
 * Options of {@link grpcProtocol}: the REST protocol's (see
 * {@link RestProtocolOptions} for the type parameters) and gRPC's own.
 * `StatusError` is what `statusError` returns.
 */
export interface GrpcProtocolOptions<
  Credentials,
  CredentialsError,
  CredentialsRequirements,
  RouteError,
  ClassifiedError,
  UnknownError,
  ParseError,
  StatusError,
> extends RestProtocolOptions<
  Credentials,
  CredentialsError,
  CredentialsRequirements,
  RouteError,
  ClassifiedError,
  UnknownError,
  ParseError
> {
  /** The SDK's generated descriptors (`src/descriptors.ts`). */
  readonly descriptors: ProtoDescriptors;
  /**
   * The error for a non-zero status no typed error matched, from its gRPC
   * code. By default the REST decoder classifies it by the HTTP status the
   * code maps to (`UNAVAILABLE` -> `ServiceUnavailable`, which retries), which
   * keeps retries working but merges codes that share a status
   * (`INVALID_ARGUMENT`, `FAILED_PRECONDITION` and `OUT_OF_RANGE` are all
   * `BadRequest`).
   */
  readonly statusError?: (info: StatusInfo) => StatusError;
  /**
   * Send gRPC-Web (`application/grpc-web+proto`) instead of gRPC, for a
   * server that answers HTTP/1.1 only that way (`tonic-web`). The reply
   * carries its trailers in its body, so `fetch` sees every status.
   */
  readonly web?: boolean;
  /**
   * The largest message the server may send, when neither the call's
   * `maxMessageBytes` nor the `MaxMessageBytes` layer sets one. Default
   * `DEFAULT_MAX_MESSAGE_BYTES` (16 MiB). See `max-message-bytes.ts`.
   */
  readonly maxMessageBytes?: number;
}

/** A non-OK gRPC status, as `statusError` receives it. */
export interface StatusInfo {
  readonly code: number;
  readonly message: string;
  /** `google.rpc.Status.details` from `grpc-status-details-bin`, as proto3 JSON `Any`s. */
  readonly details: ReadonlyArray<unknown>;
  readonly headers: Readonly<Record<string, string>>;
}

/** gRPC's mapping of an HTTP status, for a reply that carries no gRPC status. */
export const HTTP_GRPC_STATUS: Readonly<Record<number, number>> = {
  400: 13,
  401: 16,
  403: 7,
  404: 12,
  429: 14,
  502: 14,
  503: 14,
  504: 14,
};

const STATUS_DESCRIPTORS: ProtoDescriptors = {
  messages: {
    "google.rpc.Status": [
      [1, "code", "int32"],
      [2, "message", "string"],
      [3, "details", "message", "google.protobuf.Any", 1],
    ],
  },
  enums: {},
  methods: {},
};

/** The details of `grpc-status-details-bin` (base64, padding optional). */
const detailsOf = (raw: string | undefined): ReadonlyArray<unknown> => {
  const bytes = raw ? fromBase64Url(raw) : undefined;
  if (bytes === undefined) return [];
  try {
    // oxlint-disable-next-line distilled/or-throw -- a plain value on the error path: the catch below returns no details for malformed ones
    const status = decodeMessageOrThrow(STATUS_DESCRIPTORS, "google.rpc.Status", bytes) as {
      readonly details: ReadonlyArray<unknown>;
    };
    return status.details;
  } catch {
    // Malformed details don't hide the status itself.
    return [];
  }
};

type Headers = Readonly<Record<string, string | undefined>>;

const textDecoder = /*@__PURE__*/ new TextDecoder();

/**
 * The SDK can't make the call (a broken descriptor table, or a REST
 * encode/decode result gRPC can't use).
 */
const sdkFailure = (message: string): Effect.Effect<never, SdkError> =>
  Effect.fail(new SdkError({ message }));

const methodPath = (url: string): string => {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
};

const jsonResponse = (
  request: HttpClientRequest.HttpClientRequest,
  status: number,
  headers: Record<string, string>,
  value: unknown,
): HttpClientResponse.HttpClientResponse =>
  HttpClientResponse.fromWeb(
    request,
    // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `value` is a status body built here or what decodeMessageOrThrow returned: JSON values, with no bigint and no cycle
    new Response(JSON.stringify(value), {
      status,
      headers: { ...headers, "content-type": "application/json" },
    }),
  );

const plainHeaders = (headers: Headers) => {
  const out: Record<string, string> = {};
  for (const key in headers) {
    const v = headers[key];
    if (v !== undefined && key !== "content-length" && key !== "content-type") out[key] = v;
  }
  return out;
};

/** A gRPC-Web reply, whose trailers are the last frame of its body. */
const isWeb = (headers: Headers): boolean =>
  (headers["content-type"] ?? "").startsWith("application/grpc-web");

const statusOf = (value: string | undefined): number | undefined =>
  value === undefined || value === "" ? undefined : Number(value);

/** `text` percent-decoded, or as sent when it is not percent-encoded. */
const percentDecoded = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

const messageOf = (raw: string | undefined, status: number): string =>
  percentDecoded(raw ?? "") || GRPC_STATUS_NAMES[status] || `gRPC status ${status}`;

/** A `grpc-timeout` value for `ms` (at most 8 digits per the spec). */
const grpcTimeout = (ms: number): string => {
  const rounded = Math.max(1, Math.ceil(ms));
  if (rounded < 1e8) return `${rounded}m`;
  const seconds = Math.ceil(rounded / 1000);
  return seconds < 1e8 ? `${seconds}S` : `${Math.min(99_999_999, Math.ceil(seconds / 3600))}H`;
};

type DecodeArgs = Omit<ProtocolDecodeArgs, "response">;

/** The options {@link grpcMethods} reads; the REST methods read the rest. */
interface GrpcOptions<ParseError, StatusError> {
  readonly descriptors: ProtoDescriptors;
  readonly statusError?: (info: StatusInfo) => StatusError;
  readonly web?: boolean;
  readonly maxMessageBytes?: number;
  readonly parseError: (info: RestParseErrorInfo) => ParseError;
}

/**
 * The gRPC methods over the REST protocol `rest`. See the module
 * documentation for the wire behavior.
 */
const grpcMethods = <RestError, Requirements, ParseError, StatusError>(
  rest: Protocol<RestError, Requirements>,
  prepareEncoder: RestPrepareEncoder<RestError, Requirements>,
  options: GrpcOptions<ParseError, StatusError>,
): Protocol<RestError | ParseError | StatusError | GrpcProtocolError, Requirements> => {
  /** What building the request fails with. */
  type EncodeError = RestError | InvalidInput | SdkError;
  /** Everything a call fails with. */
  type Failure =
    | DeclaredError
    | RestError
    | ParseError
    | StatusError
    | InvalidInput
    | SdkError
    | HttpClientError.HttpClientError;

  const d = options.descriptors;
  const methodOf = (url: string) => d.methods[methodPath(url)];

  /** Transcode the shared request builder's JSON body to one gRPC frame. */
  const encodeFrame = (
    request: HttpClientRequest.HttpClientRequest,
    requestType: string,
  ): Uint8Array | InvalidInput | SdkError => {
    const body = request.body;
    if (body._tag !== "Empty" && body._tag !== "Uint8Array" && body._tag !== "Raw") {
      return new SdkError({ message: `gRPC requests need a JSON body, got ${body._tag}` });
    }
    try {
      // The JSON the REST request carries; an empty body is `{}`.
      let json: unknown;
      if (body._tag === "Uint8Array") {
        const text = textDecoder.decode(body.body);
        json = text ? JSON.parse(text) : undefined;
      } else if (body._tag === "Raw") {
        json = typeof body.body === "string" && body.body ? JSON.parse(body.body) : body.body;
      }
      // oxlint-disable-next-line distilled/or-throw -- per-message path, so no Effect.try step: the catch returns InvalidInput
      return frame(encodeMessageOrThrow(d, requestType, json ?? {}));
    } catch (cause) {
      return new InvalidInput({
        member: requestType,
        message: cause instanceof Error ? cause.message : String(cause),
      });
    }
  };

  /** The REST request as one gRPC frame of protobuf. */
  const encode = (
    args: EncodeArgs,
  ): Effect.Effect<HttpClientRequest.HttpClientRequest, EncodeError, Requirements> =>
    Effect.flatMap(
      rest.encode(args),
      (request): Effect.Effect<HttpClientRequest.HttpClientRequest, InvalidInput | SdkError> => {
        const method = methodOf(request.url);
        if (!method) return sdkFailure(`no gRPC descriptor for ${request.url}`);
        const encoded = encodeFrame(request, method[0]);
        if (!(encoded instanceof Uint8Array)) return Effect.fail(encoded);
        return Effect.succeed(
          options.web
            ? request.pipe(
                HttpClientRequest.bodyUint8Array(encoded, "application/grpc-web+proto"),
                HttpClientRequest.setHeader("x-grpc-web", "1"),
              )
            : request.pipe(
                HttpClientRequest.bodyUint8Array(encoded, "application/grpc"),
                HttpClientRequest.setHeader("te", "trailers"),
              ),
        );
      },
    );

  /** An unread response can still own a transport (and its request writer). Close its body without pulling. */
  const releaseUnread = (response: HttpClientResponse.HttpClientResponse) =>
    Effect.scoped(Stream.toPull(response.stream)).pipe(Effect.asVoid);

  /** A gRPC status as the operation's typed error. */
  const failWith = (
    args: DecodeArgs,
    request: HttpClientRequest.HttpClientRequest,
    headers: Headers,
    status: number,
    message: string | undefined,
    details: ReadonlyArray<unknown> = [],
  ): Effect.Effect<never, Failure, Requirements> => {
    const httpStatus = GRPC_HTTP_STATUS[status] ?? 500;
    const body = {
      code: status,
      status: GRPC_STATUS_NAMES[status] ?? String(status),
      message: messageOf(message, status),
      details,
    };
    if (options.statusError !== undefined) {
      const plain = plainHeaders(headers);
      const typed = matchTypedError(
        args.errors,
        httpStatus,
        [{ code: status, message: body.message }],
        { body, headers: plain },
      );
      return Effect.fail(
        typed ??
          options.statusError({ code: status, message: body.message, details, headers: plain }),
      );
    }
    return Effect.flatMap(
      rest.decode({
        ...args,
        response: jsonResponse(request, httpStatus, plainHeaders(headers), body),
      }),
      () => sdkFailure(`gRPC status ${status} decoded as a success`),
    );
  };

  /**
   * The call's failure, if any, once its body has ended. The status is in
   * the trailers, or in the headers of a trailers-only reply (one with no
   * body); a status in the headers of a reply with a body is ignored. A
   * transport that reads trailers must deliver one, and so must a
   * gRPC-Web reply, in its trailer frame; over `fetch`, which can't read
   * trailers, a gRPC reply with messages and no status is OK.
   */
  const endOf = (
    args: DecodeArgs,
    response: HttpClientResponse.HttpClientResponse,
    trailers: Readonly<Record<string, string>>,
    sawBody: boolean,
  ): Effect.Effect<void, Failure, Requirements> => {
    const headers = response.headers as Headers;
    const readsTrailers = hasTrailers(response) || isWeb(headers);
    const source =
      trailers["grpc-status"] !== undefined
        ? trailers
        : !sawBody || !readsTrailers
          ? headers
          : undefined;
    const status = statusOf(source?.["grpc-status"]);
    if (source === undefined || status === undefined) {
      if (readsTrailers) {
        return failWith(
          args,
          response.request,
          headers,
          13,
          "server ended the call without a grpc-status",
        );
      }
      return sawBody
        ? Effect.void
        : failWith(
            args,
            response.request,
            headers,
            2,
            "gRPC response carried no message and no grpc-status",
          );
    }
    return status === 0
      ? Effect.void
      : failWith(
          args,
          response.request,
          headers,
          status,
          source["grpc-message"],
          detailsOf(source["grpc-status-details-bin"]),
        );
  };

  /** A malformed frame (compressed, truncated): gRPC's INTERNAL. */
  const badFrame = (
    args: DecodeArgs,
    response: HttpClientResponse.HttpClientResponse,
    cause: unknown,
  ) =>
    failWith(
      args,
      response.request,
      response.headers as Headers,
      13,
      cause instanceof Error ? cause.message : String(cause),
    );

  /**
   * A reply that isn't gRPC: a status other than 200, or another content
   * type. The REST decoder classifies a non-200 by its HTTP status (so a
   * status under 400 is its value); with `statusError`, it maps as gRPC
   * specifies (503 -> UNAVAILABLE, ...).
   */
  const notGrpc = (
    args: DecodeArgs,
    response: HttpClientResponse.HttpClientResponse,
  ): Effect.Effect<unknown, Failure, Requirements> | undefined => {
    const headers = response.headers as Headers;
    const isGrpc = (headers["content-type"] ?? "").startsWith("application/grpc");
    if (response.status === 200 && isGrpc) return undefined;
    if (response.status !== 200 && options.statusError === undefined) {
      return rest.decode({ ...args, response });
    }
    if (response.status !== 200) {
      return failWith(
        args,
        response.request,
        headers,
        HTTP_GRPC_STATUS[response.status] ?? 2,
        `HTTP ${response.status}`,
      ).pipe(Effect.ensuring(releaseUnread(response)));
    }
    return failWith(
      args,
      response.request,
      headers,
      2,
      `unexpected content-type ${JSON.stringify(String(headers["content-type"] ?? ""))}`,
    ).pipe(Effect.ensuring(releaseUnread(response)));
  };

  /** A reply value decoded by the operation's output schema. */
  const succeedWith = (
    args: DecodeArgs,
    request: HttpClientRequest.HttpClientRequest,
    headers: Headers,
    value: unknown,
  ) =>
    rest.decode({
      ...args,
      response: jsonResponse(request, 200, plainHeaders(headers), value),
    });

  const parseFailure = (body: unknown, cause: unknown): Effect.Effect<never, ParseError> =>
    Effect.fail(options.parseError({ body, cause }));

  const deadlineMillis = (context: Context.Context<any>): number | undefined => {
    const deadline = Context.get(context, Deadline);
    return deadline === undefined ? undefined : Duration.toMillis(deadline);
  };

  /** Send a call through the transport in scope, with the deadline in scope. */
  const send = (
    context: Context.Context<any>,
    operation: Operation,
    input: unknown,
    ms: number | undefined,
  ) =>
    Effect.flatMap(
      encode({ input, inputAst: operation.inputAst, config: operation.config }),
      (
        encoded,
      ): Effect.Effect<
        HttpClientResponse.HttpClientResponse,
        HttpClientError.HttpClientError | SdkError
      > => {
        // A method whose request streams goes through `duplex` only.
        if (methodOf(encoded.url)![3] === 1) {
          return sdkFailure(
            `${methodPath(encoded.url)} takes a stream of requests, not one request`,
          );
        }
        const request =
          ms === undefined
            ? encoded
            : HttpClientRequest.setHeader(encoded, "grpc-timeout", grpcTimeout(ms));
        const client =
          Context.get(context, GrpcTransport) ?? Context.get(context, HttpClient.HttpClient);
        return Send.send(context, client, request);
      },
    );

  /** The call's message size limit, or `InvalidInput` for a bad `maxMessageBytes`. */
  const limitOf = (
    context: Context.Context<any>,
    input: unknown,
  ): Effect.Effect<number, InvalidInput> => {
    const limit = MaxMessageBytes.resolve(context, input, options.maxMessageBytes);
    return typeof limit === "number"
      ? Effect.succeed(limit)
      : Effect.fail(new InvalidInput({ member: "maxMessageBytes", message: limit.invalid }));
  };

  /** A frame the reader refused: over the size limit (the SDK's parse error), or malformed. */
  const frameFailure = (
    args: DecodeArgs,
    response: HttpClientResponse.HttpClientResponse,
    cause: unknown,
  ): Effect.Effect<never, Failure, Requirements> =>
    cause instanceof FrameTooLargeError
      ? parseFailure(undefined, cause.message)
      : badFrame(args, response, cause);

  /** Decode a whole reply (its body read to the end), with the limit in scope. */
  const decode = (args: ProtocolDecodeArgs): Effect.Effect<unknown, Failure, Requirements> =>
    Effect.withFiber((fiber) =>
      Effect.flatMap(limitOf(fiber.context as Context.Context<any>, undefined), (limit) =>
        decodeWith(args, limit),
      ),
    );

  /** Decode a whole reply (its body read to the end). */
  const decodeWith = (
    args: ProtocolDecodeArgs,
    limit: number,
  ): Effect.Effect<unknown, Failure, Requirements> => {
    const { response } = args;
    const failed = notGrpc(args, response);
    if (failed) return failed;
    const headers = response.headers as Headers;
    const request = response.request;
    const method = methodOf(request.url);
    if (!method) return sdkFailure(`no gRPC descriptor for ${request.url}`);
    // A body or trailers read that fails (reset or abort mid-body) fails the
    // call with its `HttpClientError`, a protocol error.
    return Effect.flatMap(response.arrayBuffer, (buffer) =>
      Effect.flatMap(
        trailersOf(response),
        (trailers): Effect.Effect<unknown, Failure, Requirements> => {
          const reader = new FrameReader(limit);
          let frames: Uint8Array[];
          try {
            // oxlint-disable-next-line distilled/or-throw -- per-call path, so no Effect.try step: the catch below fails with the frame's error
            frames = reader.pushOrThrow(new Uint8Array(buffer));
          } catch (cause) {
            return Effect.flatMap(endOf(args, response, trailers, true), () =>
              frameFailure(args, response, cause),
            );
          }
          const all = { ...trailers, ...reader.trailers };
          return Effect.flatMap(
            endOf(args, response, all, buffer.byteLength > 0),
            (): Effect.Effect<unknown, Failure, Requirements> => {
              if (reader.rest !== 0) return badFrame(args, response, "truncated gRPC frame");
              const [, responseType, stream] = method;
              if (!stream && frames.length !== 1) {
                return failWith(
                  args,
                  request,
                  headers,
                  12,
                  `expected one response message, got ${frames.length}`,
                );
              }
              let value: unknown;
              try {
                value = stream
                  ? // oxlint-disable-next-line distilled/or-throw -- per-call path, so no Effect.try step: the catch below fails with the SDK's parse error
                    { items: frames.map((f) => decodeMessageOrThrow(d, responseType, f)) }
                  : // oxlint-disable-next-line distilled/or-throw -- per-call path, so no Effect.try step: the catch below fails with the SDK's parse error
                    decodeMessageOrThrow(d, responseType, frames[0]!);
              } catch (cause) {
                return parseFailure(buffer, cause);
              }
              return succeedWith(args, request, headers, value);
            },
          );
        },
      ),
    );
  };

  const deadlineExceeded = (args: DecodeArgs, url: string) =>
    failWith(args, HttpClientRequest.post(url), {}, 4, "Deadline Exceeded");

  /**
   * A call whose request streams: resolve one route and header block, then
   * build each input's message body with the same prepared request encoder.
   * The daemon may respond before a single input message. A failure of
   * `input` fails the reply with that same failure.
   */
  const duplex = (
    context: Context.Context<any>,
    args: DecodeArgs,
    operation: Operation,
    input: Stream.Stream<unknown, unknown, unknown>,
    ms: number | undefined,
  ): Effect.Effect<Stream.Stream<unknown, Failure, Requirements>, EncodeError, Requirements> => {
    const invalid = streamBodyBindings(operation.inputAst);
    if (invalid !== undefined) return Effect.fail(invalid);
    return Effect.flatMap(
      prepareEncoder({ inputAst: operation.inputAst, config: operation.config }),
      (prepare) =>
        Effect.flatMap(
          prepare({}),
          (opening): Effect.Effect<Stream.Stream<unknown, Failure, Requirements>, SdkError> => {
            const path = methodPath(opening.url);
            const method = methodOf(opening.url);
            if (method === undefined) return sdkFailure(`no gRPC descriptor for ${opening.url}`);
            if (method[3] !== 1) return sdkFailure(`${path} doesn't stream its request`);
            // A client stream answers once; only a bidirectional call is read as a stream.
            if (method[2] !== 1) {
              return sdkFailure(`${path}: client streaming with one response is not supported`);
            }
            if (options.web) return sdkFailure(`${path} streams its request, which gRPC-Web can't`);
            const client =
              Context.get(context, GrpcTransport) ?? Context.get(context, HttpClient.HttpClient);
            if (!isFullDuplex(client)) {
              return sdkFailure(
                `${path} streams its request: it needs a full-duplex gRPC transport (grpc-transport-node-http2)`,
              );
            }
            const metadata = Context.get(context, CallMetadata);
            const refused = metadata.find(
              (field) => !isField(field) || opening.headers[field[0]] !== undefined,
            );
            if (refused !== undefined) {
              return sdkFailure(
                `${path}: ${JSON.stringify(String(refused[0]))} is no valid metadata field`,
              );
            }
            const failed = Deferred.makeUnsafe<never, unknown>();
            const frames = input.pipe(
              Stream.mapEffect((message) =>
                Effect.flatMap(prepare(message), (request) => {
                  const encoded = encodeFrame(request, method[0]);
                  return encoded instanceof Uint8Array
                    ? Effect.succeed(encoded)
                    : Effect.fail(encoded);
                }),
              ),
              // The input's own failure, which the reply then fails with.
              // The full-duplex transport distinguishes the producer's own
              // interruption from cancellation when the call ends.
              Stream.catchCause((cause) =>
                Cause.hasInterruptsOnly(cause)
                  ? Stream.failCause(cause)
                  : Stream.fromEffect(
                      Effect.andThen(Deferred.failCause(failed, cause), Effect.failCause(cause)),
                    ),
              ),
              Stream.provideContext(context),
            );
            const body = HttpClientRequest.setBody(
              HttpClientRequest.setHeader(opening, "te", "trailers"),
              withMetadata(HttpBody.stream(frames, "application/grpc"), metadata),
            );
            const request =
              ms === undefined
                ? body
                : HttpClientRequest.setHeader(body, "grpc-timeout", grpcTimeout(ms));
            // A streaming call must not follow a redirect or treat a non-gRPC 2xx as a value.
            // A rejected response still owns the writer: acquire and close its body without reading it.
            const checked = HttpClient.transformResponse(
              client,
              Effect.flatMap((response) =>
                HttpClientResponse.filterStatus(
                  response,
                  (status) => status === 200 || status >= 400,
                ).pipe(Effect.onError(() => releaseUnread(response))),
              ),
            );
            return Effect.succeed(
              Stream.unwrap(
                Effect.flatMap(limitOf(context, undefined), (limit) =>
                  Effect.map(Send.send(context, checked, request), (response) =>
                    streamReply(args, response, limit),
                  ),
                ),
              ).pipe(
                Stream.interruptWhen(Deferred.await(failed)),
                // The transport fails too when the input does; the input's failure wins.
                Stream.catchCause((cause) =>
                  Deferred.isDoneUnsafe(failed)
                    ? Stream.fromEffect(Deferred.await(failed))
                    : Stream.failCause(cause),
                ),
              ) as Stream.Stream<unknown, Failure, Requirements>,
            );
          },
        ),
    );
  };

  return {
    encode,
    decode,
    call: (operation, input) =>
      Effect.withFiber((fiber) => {
        const context = fiber.context as Context.Context<any>;
        const args: DecodeArgs = {
          outputAst: operation.outputAst,
          errors: operation.errors,
          config: operation.config,
        };
        const ms = deadlineMillis(context);
        const run = Effect.flatMap(limitOf(context, input), (limit) =>
          Effect.flatMap(send(context, operation, input, ms), (response) =>
            decodeWith({ ...args, response }, limit),
          ),
        );
        return ms === undefined
          ? run
          : Effect.timeoutOrElse(run, {
              duration: ms,
              orElse: () => deadlineExceeded(args, ""),
            });
      }),
    stream: (operation, input) =>
      Stream.unwrap(
        Effect.withFiber((fiber) => {
          const context = fiber.context as Context.Context<any>;
          const args: DecodeArgs = {
            outputAst: operation.outputAst,
            errors: operation.errors,
            config: operation.config,
          };
          const ms = deadlineMillis(context);
          const messages = Effect.flatMap(limitOf(context, input), (limit) =>
            Effect.map(send(context, operation, input, ms), (response) =>
              streamReply(args, response, limit),
            ),
          );
          const stream = Stream.unwrap(messages);
          return Effect.succeed(
            ms === undefined
              ? stream
              : Stream.interruptWhen(
                  stream,
                  Effect.flatMap(Effect.sleep(ms), () => deadlineExceeded(args, "")),
                ),
          );
        }),
      ),
    duplex: (operation, input) =>
      Stream.unwrap(
        Effect.withFiber((fiber) => {
          const context = fiber.context as Context.Context<any>;
          const args: DecodeArgs = {
            outputAst: operation.outputAst,
            errors: operation.errors,
            config: operation.config,
          };
          const ms = deadlineMillis(context);
          const stream = Stream.unwrap(duplex(context, args, operation, input, ms));
          return Effect.succeed(
            ms === undefined
              ? stream
              : Stream.interruptWhen(
                  stream,
                  Effect.flatMap(Effect.sleep(ms), () => deadlineExceeded(args, "")),
                ),
          );
        }),
      ),
  };

  /** Each message of a server stream, decoded as it arrives. */
  function streamReply(
    args: DecodeArgs,
    response: HttpClientResponse.HttpClientResponse,
    limit: number,
  ): Stream.Stream<unknown, Failure, Requirements> {
    const headers = response.headers as Headers;
    const request = response.request;
    const failed = notGrpc(args, response);
    if (failed) return Stream.fromEffect(failed);
    const method = methodOf(request.url);
    if (!method) return Stream.fromEffect(sdkFailure(`no gRPC descriptor for ${request.url}`));
    const [, responseType] = method;
    const reader = new FrameReader(limit);
    const item = (payload: Uint8Array): Effect.Effect<unknown, Failure, Requirements> => {
      let value: unknown;
      try {
        // oxlint-disable-next-line distilled/or-throw -- runs for every message, so no Effect.try step: the catch below fails with the SDK's parse error
        value = decodeMessageOrThrow(d, responseType, payload);
      } catch (cause) {
        return parseFailure(payload, cause);
      }
      return Effect.map(
        succeedWith(args, request, headers, { items: [value] }),
        (decoded) => (decoded as { readonly items: ReadonlyArray<unknown> }).items[0],
      );
    };
    const messages = Stream.flatMap(response.stream, (chunk) =>
      Stream.fromIterableEffect(
        Effect.suspend((): Effect.Effect<ReadonlyArray<unknown>, Failure, Requirements> => {
          if (chunk.length > 0) sawBody = true;
          let frames: Uint8Array[];
          try {
            // oxlint-disable-next-line distilled/or-throw -- runs for every chunk, so no Effect.try step: the catch below fails with the frame's error
            frames = reader.pushOrThrow(chunk);
          } catch (cause) {
            return frameFailure(args, response, cause);
          }
          return Effect.forEach(frames, item);
        }),
      ),
    );
    let sawBody = false;
    const end = Effect.flatMap(trailersOf(response), (trailers) =>
      Effect.flatMap(endOf(args, response, { ...trailers, ...reader.trailers }, sawBody), () =>
        reader.rest !== 0 ? badFrame(args, response, "truncated gRPC frame") : Effect.void,
      ),
    );
    return Stream.concat(messages, Stream.drain(Stream.fromEffect(end)));
  }
};

/**
 * The gRPC protocol (core/protocol), over the options of
 * {@link restProtocol}. Assign the result to a module-level const in the
 * provider's `protocol.ts`:
 *
 *   export const ModalProtocol = grpcProtocol({ ... });
 *
 * A non-zero status becomes a class the operation or its service declares,
 * as a failed REST response does (see {@link restProtocol}). The protocol
 * declares what the options and {@link GrpcProtocolError} fail with.
 */
export const grpcProtocol = <
  Credentials,
  CredentialsError = never,
  CredentialsRequirements = never,
  RouteError = never,
  ClassifiedError = never,
  UnknownError = never,
  ParseError = never,
  StatusError = never,
>(
  options: GrpcProtocolOptions<
    Credentials,
    CredentialsError,
    CredentialsRequirements,
    RouteError,
    ClassifiedError,
    UnknownError,
    ParseError,
    StatusError
  >,
): Protocol<
  | CredentialsError
  | RouteError
  | ClassifiedError
  | UnknownError
  | ParseError
  | StatusError
  | GrpcProtocolError,
  CredentialsRequirements
> =>
  grpcMethods(
    restProtocolMethods(options, { defaultAccept: false }),
    restPrepareEncoder(options, { defaultAccept: false }),
    options,
  );
