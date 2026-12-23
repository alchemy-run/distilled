/**
 * Video file chunk uploads for TikTok Content Posting API (`FILE_UPLOAD`) --
 * hand-written.
 *
 * When a post or draft is initialized with `source_info.source = "FILE_UPLOAD"`
 * via `initVideoPublish` (`/v2/post/publish/video/init/`) or
 * `initInboxVideoPublish` (`/v2/post/publish/inbox/video/init/`), TikTok
 * returns a short-lived signed `upload_url` on `open-upload.tiktokapis.com`.
 *
 * The caller sends the raw video bytes (in one or more ordered chunks) with
 * `PUT <upload_url>` and no `Authorization` header, carrying `Content-Type`,
 * `Content-Length`, and `Content-Range: bytes FIRST-LAST/TOTAL`. TikTok
 * responds with HTTP 206 Partial Content after intermediate chunks and HTTP
 * 201 Created after the final chunk, returning the received byte range in the
 * `Content-Range` response header.
 *
 * Reference:
 * https://developers.tiktok.com/docs/en/content-posting-api-reference-send-video-file
 *
 * @example
 * ```ts
 * import * as Upload from "@distilled.cloud/tiktok/Upload";
 *
 * const init = yield* Tiktok.initVideoPublish({ ... });
 * yield* Upload.uploadVideoFile({
 *   uploadUrl: init.data!.upload_url!,
 *   data: videoBytes,
 *   contentType: "video/mp4",
 * });
 * ```
 */

import * as Category from "@distilled.cloud/core/category";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Send from "@distilled.cloud/core/send";
import { chunksOf, sizeOf, streamOf, type UploadBody } from "@distilled.cloud/upload";
import * as Effect from "effect/Effect";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Stream from "effect/Stream";

export type { UploadBody };

/** Supported media types for TikTok `FILE_UPLOAD` video chunks. */
export type VideoContentType =
  | "video/mp4"
  | "video/quicktime"
  | "video/webm"
  | "application/octet-stream";

/** Minimum chunk size for multi-chunk uploads (5 MB). */
export const MIN_CHUNK_SIZE = 5 * 1024 * 1024;
/** Default chunk size for multi-chunk uploads (10 MB). */
export const DEFAULT_CHUNK_SIZE = 10 * 1024 * 1024;
/** Maximum standard chunk size (64 MB); videos <= 64 MB can be sent in one chunk. */
export const MAX_CHUNK_SIZE = 64 * 1024 * 1024;

/** A refused `PUT <upload_url>` chunk upload. */
export class TiktokUploadError
  extends /*@__PURE__*/ Schema.TaggedError<TiktokUploadError>()("TiktokUploadError", {
    message: Schema.String,
    status: Schema.Number,
    contentRange: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withBadRequestError) {}

export type UploadError = TiktokUploadError | InvalidInput | HttpClientError.HttpClientError;

/** Result of a single chunk or completed file upload. */
export interface UploadVideoResult {
  /** HTTP status code: `201` when all chunks are uploaded, `206` when more chunks remain. */
  readonly status: number;
  /** `true` when TikTok answered `201 Created` (all chunks received). */
  readonly complete: boolean;
  /** The `Content-Range` response header echoed by TikTok, if present. */
  readonly contentRange?: string;
}

export interface UploadVideoChunkRequest {
  /** The full `upload_url` returned by `initVideoPublish` or `initInboxVideoPublish`. */
  readonly uploadUrl: string;
  /** The raw bytes of this chunk. */
  readonly data: Uint8Array | ArrayBuffer | Blob;
  /** Media type of the video (`video/mp4`, `video/quicktime`, or `video/webm`). */
  readonly contentType: VideoContentType;
  /** Zero-based byte offset of the first byte in this chunk. */
  readonly rangeStart: number;
  /** Total size of the full video file in bytes. */
  readonly totalSize: number;
}

export interface UploadVideoFileRequest {
  /** The full `upload_url` returned by `initVideoPublish` or `initInboxVideoPublish`. */
  readonly uploadUrl: string;
  /** Full video bytes or stream to upload in order. */
  readonly data: UploadBody;
  /** Media type of the video (`video/mp4`, `video/quicktime`, or `video/webm`). */
  readonly contentType: VideoContentType;
  /**
   * Total size of the video file in bytes. Optional for `Uint8Array`,
   * `ArrayBuffer`, `Blob`, and `string`; required for streams.
   */
  readonly totalSize?: number;
  /**
   * Chunk size in bytes matching `source_info.chunk_size` from the init call.
   * Defaults to `totalSize` when `totalSize <= 64 MB`, or {@link DEFAULT_CHUNK_SIZE}
   * otherwise.
   */
  readonly chunkSize?: number;
}

const isValidUploadUrl = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const parsed = new URL(value);
  return parsed.protocol === "https:" || parsed.protocol === "http:";
};

const chunkLengthOf = (data: Uint8Array | ArrayBuffer | Blob): number => {
  if (data instanceof Uint8Array) return data.byteLength;
  if (data instanceof ArrayBuffer) return data.byteLength;
  return data.size;
};

const chunkBodyOf = (
  data: Uint8Array | ArrayBuffer | Blob,
  contentType: string,
): HttpBody.HttpBody => {
  if (data instanceof Uint8Array) return HttpBody.uint8Array(data, contentType);
  if (data instanceof ArrayBuffer) {
    return HttpBody.raw(data, { contentType, contentLength: data.byteLength });
  }
  return HttpBody.raw(data, { contentType, contentLength: data.size });
};

const unreadable = (cause: unknown) =>
  new InvalidInput({
    member: "data",
    message: `the upload body could not be read: ${cause instanceof Error ? cause.message : String(cause)}`,
  });

/**
 * Send a single video chunk to TikTok's signed `upload_url` (`PUT`).
 *
 * Sets `Content-Type`, `Content-Length`, and `Content-Range` as required by
 * the Content Posting API and returns `{ status, complete, contentRange }`.
 */
export const uploadVideoChunk = (
  request: UploadVideoChunkRequest,
): Effect.Effect<UploadVideoResult, UploadError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    if (!isValidUploadUrl(request.uploadUrl)) {
      return yield* new InvalidInput({
        member: "uploadUrl",
        message: "uploadUrl must be an absolute http(s) URL",
      });
    }
    const length = chunkLengthOf(request.data);
    if (length <= 0) {
      return yield* new InvalidInput({
        member: "data",
        message: "chunk data must not be empty",
      });
    }
    if (
      !Number.isInteger(request.rangeStart) ||
      request.rangeStart < 0 ||
      !Number.isInteger(request.totalSize) ||
      request.rangeStart + length > request.totalSize
    ) {
      return yield* new InvalidInput({
        member: "rangeStart",
        message: `invalid byte range ${request.rangeStart}-${request.rangeStart + length - 1}/${request.totalSize}`,
      });
    }
    const rangeEnd = request.rangeStart + length - 1;
    const contentRange = `bytes ${request.rangeStart}-${rangeEnd}/${request.totalSize}`;
    const http = yield* HttpClient.HttpClient;
    const req = HttpClientRequest.put(request.uploadUrl).pipe(
      HttpClientRequest.setHeaders({
        "Content-Type": request.contentType,
        "Content-Length": String(length),
        "Content-Range": contentRange,
      }),
      HttpClientRequest.setBody(chunkBodyOf(request.data, request.contentType)),
    );
    const response = yield* Send.execute(http, req);
    const responseRange = response.headers["content-range"];
    if (response.status === 201 || response.status === 206 || response.status === 200) {
      return {
        status: response.status,
        complete: response.status === 201 || response.status === 200,
        ...(responseRange !== undefined ? { contentRange: responseRange } : {}),
      };
    }
    const text = yield* response.text;
    return yield* new TiktokUploadError({
      status: response.status,
      message:
        text.trim() !== ""
          ? text.trim()
          : `TikTok video upload failed with HTTP ${response.status}`,
      ...(responseRange !== undefined ? { contentRange: responseRange } : {}),
    });
  });

/**
 * Upload a full video file to TikTok's signed `upload_url` in ordered chunks.
 *
 * Follows TikTok's chunking rule: when `totalSize <= chunkSize`, the file is
 * sent in one PUT request. For multi-chunk uploads, trailing bytes smaller
 * than `chunkSize` are appended to the final chunk so the total chunk count
 * equals `Math.floor(totalSize / chunkSize)`.
 */
export const uploadVideoFile = (
  request: UploadVideoFileRequest,
): Effect.Effect<UploadVideoResult, UploadError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const knownSize = sizeOf(request.data);
    const totalSize = request.totalSize ?? knownSize;
    if (totalSize === undefined || !Number.isInteger(totalSize) || totalSize <= 0) {
      return yield* new InvalidInput({
        member: "totalSize",
        message: "totalSize must be a positive integer (required for streaming uploads)",
      });
    }
    const chunkSize =
      request.chunkSize ?? (totalSize <= MAX_CHUNK_SIZE ? totalSize : DEFAULT_CHUNK_SIZE);
    if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
      return yield* new InvalidInput({
        member: "chunkSize",
        message: "chunkSize must be a positive integer",
      });
    }

    // Fast path: single-chunk known-size body (zero extra copy).
    if (
      totalSize <= chunkSize &&
      (request.data instanceof Uint8Array ||
        request.data instanceof ArrayBuffer ||
        (typeof Blob !== "undefined" && request.data instanceof Blob))
    ) {
      return yield* uploadVideoChunk({
        uploadUrl: request.uploadUrl,
        data: request.data,
        contentType: request.contentType,
        rangeStart: 0,
        totalSize,
      });
    }

    // Multi-chunk path: TikTok requires `total_chunk_count = Math.floor(totalSize / chunkSize)`,
    // meaning any trailing bytes belong to the final chunk (not an extra small chunk).
    const totalChunks = Math.max(1, Math.floor(totalSize / chunkSize));
    let pending: { readonly offset: number; readonly bytes: Uint8Array } | undefined;
    let sentChunks = 0;
    let lastResult: UploadVideoResult = { status: 206, complete: false };

    const flush = (offset: number, bytes: Uint8Array) =>
      uploadVideoChunk({
        uploadUrl: request.uploadUrl,
        data: bytes,
        contentType: request.contentType,
        rangeStart: offset,
        totalSize,
      }).pipe(
        Effect.map((res) => {
          sentChunks++;
          lastResult = res;
        }),
      );

    yield* Stream.runForEach(chunksOf(streamOf(request.data, unreadable), chunkSize), (chunk) =>
      Effect.gen(function* () {
        if (pending === undefined) {
          pending = chunk;
          return;
        }
        // If emitting `pending` leaves room for another full chunk before the final one, send it;
        // otherwise merge `chunk` into `pending` as the final chunk's trailing bytes.
        if (sentChunks + 1 < totalChunks) {
          yield* flush(pending.offset, pending.bytes);
          pending = chunk;
        } else {
          const merged = new Uint8Array(pending.bytes.byteLength + chunk.bytes.byteLength);
          merged.set(pending.bytes, 0);
          merged.set(chunk.bytes, pending.bytes.byteLength);
          pending = { offset: pending.offset, bytes: merged };
        }
      }),
    );

    if (pending !== undefined) {
      yield* flush(pending.offset, pending.bytes);
    }

    return lastResult;
  });
