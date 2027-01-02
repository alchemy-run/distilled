/**
 * Media upload -- hand-written.
 *
 * A discovery method that takes a file declares `mediaUpload`; the
 * generated operation then has a `media` member (core `RawBody`), and its
 * `T.Http` trait names the upload URL (`media.root` + `media.path`).
 * GcpProtocol sends the file one of three ways
 * (https://cloud.google.com/storage/docs/uploads-downloads,
 * https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol):
 *
 *   - simple, `uploadType=media`: the file is the whole body, when there is
 *     no metadata;
 *   - simple, `uploadType=multipart`: a `multipart/related` body with the
 *     metadata as JSON then the file, when the method has no resumable
 *     protocol;
 *   - resumable, `uploadType=resumable`, when the method declares it and
 *     there is metadata, the file is a stream, or it is larger than one
 *     chunk. The first request sends the metadata and is answered with the
 *     session's URL in `Location`. Each chunk is then a `PUT` to it with
 *     `Content-Range`, answered `308` with the `Range` received until the
 *     last one, which is answered with the resource. After a lost answer or
 *     a 5xx, a `PUT` with `Content-Range: bytes *\/<size>` asks how much
 *     arrived, and the upload goes on from there.
 */

import { isEffectStream } from "@distilled.cloud/core/plain-values";
import type { RawBody, UploadStream } from "@distilled.cloud/core/protocol-rest";
import { SdkError } from "@distilled.cloud/core/sdk-error";
import * as Send from "@distilled.cloud/core/send";
import { type Chunk, chunksOf } from "@distilled.cloud/upload";
import type * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HttpBody from "effect/http/HttpBody";
import type * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import type * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Pull from "effect/Pull";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";

/**
 * Bytes sent per `PUT` of a resumable upload. Google asks for a multiple of
 * 256 KiB, and at least 8 MiB for throughput.
 */
export const CHUNK_SIZE = 8 * 1024 * 1024;

/** Status queries after a lost answer or a 5xx, with 1, 2, 4, 8 s between them. */
const STATUS_QUERIES = 4;

/** The unit Google asks chunk sizes in; a session that takes less per `PUT` over the whole upload is stuck. */
const RANGE_STEP = 256 * 1024;

const DEFAULT_CONTENT_TYPE = "application/octet-stream";

/** The file's size in bytes, when it is known before it is read. */
export { sizeOf } from "@distilled.cloud/upload";

/** The file's content type: the caller's, a Blob's own, then `application/octet-stream`. */
export const contentTypeOf = (media: RawBody, contentType: string | undefined): string =>
  contentType ?? (media instanceof Blob && media.type !== "" ? media.type : DEFAULT_CONTENT_TYPE);

/** The file as the whole body of a `uploadType=media` request. */
export const mediaBody = (media: RawBody, contentType: string): HttpBody.HttpBody =>
  isEffectStream(media)
    ? HttpBody.stream(media as UploadStream, contentType)
    : media instanceof Blob || media instanceof ArrayBuffer
      ? HttpBody.raw(media, { contentType })
      : media instanceof Uint8Array
        ? HttpBody.uint8Array(media, contentType)
        : HttpBody.text(media as string, contentType);

/**
 * The metadata and the file as one `multipart/related` body
 * (`uploadType=multipart`).
 */
export const multipartBody = (
  metadata: unknown,
  media: RawBody,
  contentType: string,
): HttpBody.HttpBody => {
  const boundary = `distilled_${crypto.randomUUID().replaceAll("-", "")}`;
  const head =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- the metadata is the caller's request body, and the defect boundary reports one JSON cannot carry as `SdkError`
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`;
  const tail = `\r\n--${boundary}--`;
  const type = `multipart/related; boundary=${boundary}`;
  if (isEffectStream(media)) {
    const encoder = new TextEncoder();
    return HttpBody.stream(
      Stream.succeed(encoder.encode(head)).pipe(
        Stream.concat(media as UploadStream),
        Stream.concat(Stream.succeed(encoder.encode(tail))),
      ),
      type,
    );
  }
  return HttpBody.raw(new Blob([head, media as BlobPart, tail]), {
    contentType: type,
  });
};

/** The bytes of the file from an offset, and whether they reach its end. */
interface Piece {
  readonly bytes: Uint8Array;
  readonly last: boolean;
}

/**
 * Reads the file by offset. A file in memory reads from any offset; a
 * stream keeps the bytes from the last offset read on, so a chunk the
 * server did not fully receive can be sent again, but never earlier ones.
 */
interface Source {
  readonly size: number | undefined;
  readonly read: (
    offset: number,
    length: number,
  ) => Effect.Effect<Piece, SdkError | HttpClientError.HttpClientError>;
}

/** A failed read of the file, as the transport reports a request body it can't send. */
const readFailed = (request: HttpClientRequest.HttpClientRequest, cause: unknown) =>
  new HttpClientError.HttpClientError({
    reason: new HttpClientError.EncodeError({
      request,
      cause,
      description: "Reading the media to upload failed",
    }),
  });

const bytesSource = (bytes: Uint8Array): Source => ({
  size: bytes.byteLength,
  read: (offset, length) =>
    Effect.succeed({
      bytes: bytes.subarray(offset, offset + length),
      last: offset + length >= bytes.byteLength,
    }),
});

const blobSource = (blob: Blob, request: HttpClientRequest.HttpClientRequest): Source => ({
  size: blob.size,
  read: (offset, length) =>
    Effect.tryPromise({
      try: () => blob.slice(offset, offset + length).arrayBuffer(),
      catch: (cause) => readFailed(request, cause),
    }).pipe(
      Effect.map((buffer) => ({
        bytes: new Uint8Array(buffer),
        last: offset + length >= blob.size,
      })),
    ),
});

const streamSource = (stream: UploadStream, request: HttpClientRequest.HttpClientRequest) =>
  Effect.map(
    Stream.toPull(
      chunksOf(
        Stream.mapError(stream, (cause) => readFailed(request, cause)),
        CHUNK_SIZE,
      ),
    ),
    (pull): Source => {
      // The chunk that holds the next bytes to send, and the chunks pulled
      // after it. Only this chunk can be sent again.
      let current: Chunk | undefined;
      const pulled: Chunk[] = [];
      const next: Effect.Effect<Chunk | undefined, HttpClientError.HttpClientError> =
        Effect.suspend(() =>
          pulled.length > 0
            ? Effect.succeed(pulled.shift())
            : pull.pipe(
                Effect.map((chunks): Chunk | undefined => {
                  pulled.push(...chunks.slice(1));
                  return chunks[0];
                }),
                Pull.catchDone(() => Effect.succeed(undefined)),
              ),
        );
      return {
        size: undefined,
        read: (offset) =>
          Effect.gen(function* () {
            for (;;) {
              if (current !== undefined) {
                if (offset < current.offset) {
                  return yield* new SdkError({
                    message: `The media stream can't be read again from byte ${offset}`,
                  });
                }
                const end = current.offset + current.bytes.byteLength;
                if (offset < end || current.last) {
                  return {
                    bytes: current.bytes.subarray(Math.min(offset, end) - current.offset),
                    last: current.last,
                  };
                }
              }
              const chunk = yield* next;
              // `chunksOf` always ends with a chunk marked last.
              if (chunk === undefined) return { bytes: new Uint8Array(0), last: true };
              current = chunk;
            }
          }),
      };
    },
  );

const sourceOf = (media: RawBody, request: HttpClientRequest.HttpClientRequest) =>
  isEffectStream(media)
    ? streamSource(media as UploadStream, request)
    : Effect.succeed(
        media instanceof Blob
          ? blobSource(media, request)
          : bytesSource(
              typeof media === "string"
                ? new TextEncoder().encode(media)
                : media instanceof ArrayBuffer
                  ? new Uint8Array(media)
                  : (media as Uint8Array),
            ),
      );

/** What a resumable upload needs after its session is open. */
export interface ResumableUpload {
  readonly media: RawBody;
  readonly contentType: string;
  /** The request headers every `PUT` carries (credentials, quota project). */
  readonly headers: Record<string, string>;
  /** The file is the caller's stream: no request of the upload is sent twice by the retry layer. */
  readonly oneShot: boolean;
}

/** The next byte the server wants, from a `308`'s `Range: bytes=0-<last>`. */
export const receivedUpTo = (response: HttpClientResponse.HttpClientResponse): number => {
  const last = /^bytes=0-(\d+)$/.exec(response.headers.range ?? "")?.[1];
  return last === undefined ? 0 : Number(last) + 1;
};

/**
 * The `Content-Range` of a chunk of `length` bytes from `offset`, or of a
 * status query when `length` is 0. The size is `*` while it is unknown.
 */
export const contentRange = (offset: number, length: number, size: number | undefined) => {
  const of = size === undefined ? "*" : String(size);
  return length === 0 ? `bytes */${of}` : `bytes ${offset}-${offset + length - 1}/${of}`;
};

/**
 * Whether a session's URI may receive the caller's token: it is on
 * `origin` (the origin the session was opened on, or the endpoint
 * override's), or over HTTPS on a `googleapis.com` host.
 */
export const isSessionHost = (uri: URL, origin: string | undefined): boolean =>
  uri.origin === origin ||
  (uri.protocol === "https:" &&
    (uri.hostname === "googleapis.com" || uri.hostname.endsWith(".googleapis.com")));

/**
 * The session's URI from the first answer's `Location`, or a failure when
 * there is none or it is not on Google's API hosts: every `PUT` to it
 * carries the caller's token. It is accepted on the origin the session was
 * opened on (an endpoint override's too), or over HTTPS on a
 * `googleapis.com` host.
 */
export const sessionUriOf = (
  opened: HttpClientResponse.HttpClientResponse,
): Effect.Effect<string, SdkError> => {
  const location = opened.headers.location;
  if (location === undefined) {
    return Effect.fail(
      new SdkError({ message: "The resumable upload's session answered with no Location" }),
    );
  }
  const uri = URL.parse(location, opened.request.url);
  return uri !== null && isSessionHost(uri, URL.parse(opened.request.url)?.origin)
    ? Effect.succeed(uri.href)
    : Effect.fail(
        new SdkError({
          message: "The resumable upload's session is not on Google's upload host",
        }),
      );
};

/**
 * One `PUT` to an open session: a chunk, or with no bytes a status query.
 * The answer is `308` with the `Range` received while the file is
 * incomplete, the resource once it is complete, `404` or `410` once the
 * session is gone, or a failure.
 */
export const putToSession = (
  context: Context.Context<any>,
  client: HttpClient.HttpClient,
  session: string,
  put: {
    /** Credentials and quota project, as every request of the call carries. */
    readonly headers: Record<string, string>;
    readonly range: string;
    readonly bytes: Uint8Array;
    readonly contentType: string;
    /** No request of the upload is sent twice by the retry layer. */
    readonly oneShot: boolean;
  },
): Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> =>
  Send.send(
    context,
    client,
    HttpClientRequest.put(session).pipe(
      HttpClientRequest.setHeaders(put.headers),
      HttpClientRequest.setHeader("content-range", put.range),
      HttpClientRequest.setBody(HttpBody.uint8Array(put.bytes, put.contentType)),
    ),
    put.oneShot,
  );

/**
 * Send the file to an open session (the `Location` of `opened`) and answer
 * the response that completes it, or the one that ends it with a failure,
 * for the operation's decode.
 */
export const uploadResumable = (
  context: Context.Context<any>,
  client: HttpClient.HttpClient,
  upload: ResumableUpload,
  opened: HttpClientResponse.HttpClientResponse,
): Effect.Effect<
  HttpClientResponse.HttpClientResponse,
  SdkError | HttpClientError.HttpClientError
> =>
  Effect.scoped(
    Effect.gen(function* () {
      const session = yield* sessionUriOf(opened);
      const source = yield* sourceOf(upload.media, HttpClientRequest.put(session));
      const put = (range: string, bytes: Uint8Array) =>
        putToSession(context, client, session, {
          headers: upload.headers,
          range,
          bytes,
          contentType: upload.contentType,
          oneShot: upload.oneShot,
        });
      let offset = 0;
      let total: number | undefined = source.size;
      // 308s in a row that moved nothing on.
      let stalled = 0;
      let puts = 0;
      for (;;) {
        const piece = yield* source.read(offset, CHUNK_SIZE);
        if (piece.last) total = offset + piece.bytes.byteLength;
        let sent = yield* Effect.result(
          put(contentRange(offset, piece.bytes.byteLength, total), piece.bytes),
        );
        // A lost answer or a 5xx: ask how much arrived, until an answer that is neither.
        for (
          let query = 1;
          (Result.isFailure(sent) || sent.success.status >= 500) && query <= STATUS_QUERIES;
          query++
        ) {
          yield* Effect.sleep(Duration.seconds(2 ** (query - 1)));
          sent = yield* Effect.result(put(contentRange(offset, 0, total), new Uint8Array(0)));
        }
        if (Result.isFailure(sent)) return yield* Effect.fail(sent.failure);
        const response = sent.success;
        if (response.status !== 308) return response;
        const next = receivedUpTo(response);
        const end = offset + piece.bytes.byteLength;
        if (next > end) {
          return yield* new SdkError({
            message: `The resumable upload's session acknowledged ${next} bytes of the ${end} sent`,
          });
        }
        puts++;
        if (puts > next / RANGE_STEP + STATUS_QUERIES + 1) {
          return yield* new SdkError({
            message: `The resumable upload received only ${next} bytes in ${puts} chunks`,
          });
        }
        stalled = next > offset ? 0 : stalled + 1;
        if (stalled > STATUS_QUERIES) {
          return yield* new SdkError({
            message: `The resumable upload stopped receiving bytes at ${next}`,
          });
        }
        offset = next;
      }
    }),
  );
