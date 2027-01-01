/**
 * Resumable uploads the caller drives -- hand-written.
 *
 * A method that takes a file sends it whole in one call (`./media-upload.ts`):
 * its session lives and dies inside that call. A caller that must survive a
 * stopped process opens the session itself, keeps its URI, and sends the
 * file chunk by chunk; any process holding the URI asks the session how
 * much arrived and goes on from there
 * (https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol,
 * https://cloud.google.com/storage/docs/performing-resumable-uploads):
 *
 *   - `open`: the method's first request, `uploadType=resumable`, with its
 *     metadata as the body and `X-Upload-Content-Type` and
 *     `X-Upload-Content-Length`; answers the session's URI (`Location`),
 *     refused unless it is on the origin it was opened on or a
 *     `googleapis.com` host, since every request to it carries the token;
 *   - `send`: one chunk, a `PUT` with `Content-Range: bytes <first>-<last>/<size>`;
 *   - `status`: a `PUT` with no body and `Content-Range: bytes *\/<size>`.
 *
 * `send` and `status` answer `Incomplete` with the next byte the session
 * wants (from a `308`'s `Range`), or `Complete` with the method's own
 * output, decoded as its call would. A session that answers `404` or `410`
 * fails with `UploadSessionExpired`: start again with `open`. Any other
 * failure is the method's own error. Each function sends one request and
 * never retries it: what to send next is the caller's decision.
 */

import type * as API from "@distilled.cloud/core/api";
import type { DeclaredErrorClass } from "@distilled.cloud/core/protocol";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Send from "@distilled.cloud/core/send";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Option from "effect/Option";
import type * as AST from "effect/SchemaAST";
import * as Endpoint from "./endpoint.ts";
import { GcpServiceErrors, UploadSessionExpired } from "./errors.ts";
import {
  contentRange,
  isSessionHost,
  putToSession,
  receivedUpTo,
  sessionUriOf,
} from "./media-upload.ts";
import { authHeaders, build, decode } from "./protocol.ts";

/** Every chunk but the last is a multiple of this many bytes (256 KiB). */
export const CHUNK_MULTIPLE = 256 * 1024;

/** An open session. Keep `uri` to resume it from any process, until it expires. */
export interface UploadSession {
  readonly uri: string;
}

/** The file a session is opened for. */
export interface SessionFile {
  readonly contentType: string;
  /** Its length in bytes, when known before it is read. */
  readonly size?: number;
}

/** One chunk of the file, from `offset`. */
export interface Chunk {
  readonly offset: number;
  readonly bytes: Uint8Array;
  /** The file's length in bytes: required with its last chunk. */
  readonly size?: number;
  /** Defaults to `application/octet-stream`. */
  readonly contentType?: string;
}

/** The session has the bytes before `next`, and waits for the rest. */
export interface Incomplete {
  readonly _tag: "Incomplete";
  readonly next: number;
}

/** The session has the whole file: `value` is what the method made. */
export interface Complete<O> {
  readonly _tag: "Complete";
  readonly value: O;
}

export type Progress<O> = Incomplete | Complete<O>;

/** The input of a method that takes a file, without the file. */
export type SessionInput<I> = Omit<I, "media" | "mediaContentType">;

/** What `send` and `status` fail with besides the method's own errors. */
export type SessionError = UploadSessionExpired | HttpClientError.HttpClientError | SdkError;

/** The schemas and error classes of a generated operation. */
const partsOf = (operation: unknown) =>
  Effect.try({
    try: () => {
      const op = operation as {
        readonly input: { readonly ast: AST.AST };
        readonly output: { readonly ast: AST.AST };
        readonly errors: ReadonlyArray<DeclaredErrorClass>;
      };
      return {
        inputAst: op.input.ast,
        outputAst: op.output.ast,
        errors: [
          ...op.errors,
          ...(GcpServiceErrors as ReadonlyArray<unknown> as ReadonlyArray<DeclaredErrorClass>),
        ],
      };
    },
    catch: (cause) =>
      new SdkError({
        message: `the operation could not be loaded: ${cause instanceof Error ? cause.message : String(cause)}`,
      }),
  });

/** Runs `f` with the calling fiber's context and its HTTP client. */
const withClient = <A, E>(
  f: (context: Context.Context<any>, client: HttpClient.HttpClient) => Effect.Effect<A, E, any>,
) =>
  Effect.withFiber((fiber) => {
    const context = fiber.context as Context.Context<any>;
    return f(context, Context.get(context, HttpClient.HttpClient));
  });

/**
 * Opens a resumable session for `operation`: its input, less the file, is
 * the file's metadata. Answers the session to keep, before any byte of the
 * file is sent.
 *
 * ```ts
 * const session = yield* ResumableUpload.open(
 *   YouTube.insertVideos,
 *   { part: ["snippet", "status"], snippet: { title: "Launch" } },
 *   { contentType: "video/mp4", size: file.size },
 * );
 * ```
 */
export const open = <I, O, E, R>(
  operation: API.OperationMethod<I, O, E, R>,
  input: SessionInput<I>,
  file: SessionFile,
): Effect.Effect<UploadSession, E, R> =>
  withClient((context, client) =>
    Effect.gen(function* () {
      const { inputAst, outputAst, errors } = yield* partsOf(operation);
      const built = yield* build(
        { input, inputAst },
        { contentType: file.contentType, size: file.size },
      );
      const response = yield* Send.send(context, client, built.request, undefined, built.template);
      if (response.status < 200 || response.status >= 300) {
        // The method's own failure, decoded as its call would.
        yield* decode({ response, outputAst, errors, config: {} });
        return yield* new SdkError({
          message: `The resumable upload's session answered ${response.status}`,
        });
      }
      const uri = yield* sessionUriOf(response);
      return { uri } satisfies UploadSession;
    }),
  ) as Effect.Effect<UploadSession, E, R>;

/** What a session's answer to a chunk or a status query says. */
const progressOf = (
  response: HttpClientResponse.HttpClientResponse,
  outputAst: AST.AST,
  errors: ReadonlyArray<DeclaredErrorClass>,
) =>
  Effect.gen(function* () {
    const status = response.status;
    if (status === 308) {
      return { _tag: "Incomplete", next: receivedUpTo(response) } as Incomplete;
    }
    if (status === 404 || status === 410) {
      return yield* new UploadSessionExpired({
        status,
        message: `The resumable upload's session answered ${status}`,
      });
    }
    if (status >= 200 && status < 300) {
      const value = yield* decode({ response, outputAst, errors, config: {} });
      return { _tag: "Complete", value } as Complete<unknown>;
    }
    if (status >= 400) {
      // The method's own failure, decoded as its call would.
      yield* decode({ response, outputAst, errors, config: {} });
    }
    return yield* new SdkError({
      message: `The resumable upload's session answered ${status}`,
    });
  });

/** The `PUT` of a chunk, or of a status query when `bytes` is empty, and its answer. */
const putAndRead = (
  operation: unknown,
  session: UploadSession,
  range: string,
  bytes: Uint8Array,
  contentType: string,
) =>
  withClient((context, client) =>
    Effect.gen(function* () {
      // The URI comes back from the caller's storage: the token goes only
      // where `open` would have accepted the session.
      const override = Option.getOrUndefined(
        Option.flatten(yield* Effect.serviceOption(Endpoint.Endpoint)),
      );
      const uri = URL.parse(session.uri);
      if (uri === null || !isSessionHost(uri, override?.origin)) {
        return yield* new InvalidInput({
          member: "session",
          message: "The session's uri is not on Google's upload host or the endpoint override",
        });
      }
      const { outputAst, errors } = yield* partsOf(operation);
      const headers = yield* authHeaders;
      const response = yield* putToSession(context, client, uri.href, {
        headers,
        range,
        bytes,
        contentType,
        oneShot: false,
      });
      return yield* progressOf(response, outputAst, errors);
    }),
  );

/**
 * Sends one chunk of the file to an open session, from `chunk.offset`.
 * Every chunk but the last is a multiple of `CHUNK_MULTIPLE` bytes; the
 * last one names the file's `size`. Answers `Incomplete` with the next
 * byte the session wants (it may have kept less than it was sent), or
 * `Complete` with what the method made. A lost answer fails with the
 * transport's error: ask `status` before sending again.
 */
export const send = <I, O, E, R>(
  operation: API.OperationMethod<I, O, E, R>,
  session: UploadSession,
  chunk: Chunk,
): Effect.Effect<Progress<O>, E | SessionError | InvalidInput, R> =>
  // One type for the refusals and the request, narrowed by the cast below.
  Effect.suspend((): Effect.Effect<Progress<unknown>, unknown, any> => {
    const { offset, bytes, size } = chunk;
    const end = offset + bytes.byteLength;
    const refuse = (message: string) => Effect.fail(new InvalidInput({ member: "chunk", message }));
    if (!Number.isSafeInteger(offset) || offset < 0) {
      return refuse("The chunk's offset is not a byte of the file");
    }
    if (bytes.byteLength === 0) return refuse("The chunk is empty: ask the session's status");
    if (size !== undefined && (!Number.isSafeInteger(size) || end > size)) {
      return refuse("The chunk ends past the file's size");
    }
    if (end !== size && bytes.byteLength % CHUNK_MULTIPLE !== 0) {
      return refuse(`A chunk but the last is a multiple of ${CHUNK_MULTIPLE} bytes`);
    }
    return putAndRead(
      operation,
      session,
      contentRange(offset, bytes.byteLength, size),
      bytes,
      chunk.contentType ?? "application/octet-stream",
    );
  }) as Effect.Effect<Progress<O>, E | SessionError | InvalidInput, R>;

/**
 * Asks an open session how much of the file it has: `Incomplete` with the
 * next byte it wants, or `Complete` with what the method made when the
 * last chunk arrived although its answer was lost. Give the file's `size`
 * when it is known.
 */
export const status = <I, O, E, R>(
  operation: API.OperationMethod<I, O, E, R>,
  session: UploadSession,
  file: { readonly size?: number } = {},
): Effect.Effect<Progress<O>, E | SessionError | InvalidInput, R> =>
  putAndRead(
    operation,
    session,
    contentRange(0, 0, file.size),
    new Uint8Array(0),
    "application/octet-stream",
  ) as Effect.Effect<Progress<O>, E | SessionError | InvalidInput, R>;
