/**
 * Resumable video uploads to `rupload.facebook.com` -- hand-written.
 *
 * A Page reel and an Instagram video are published in three steps: start an
 * upload session on the Graph API, send the video's bytes (or its URL) to
 * `rupload.facebook.com`, then publish on the Graph API. The first and last
 * steps are generated operations (`createPageVideoReels` with
 * `upload_phase: "start"` and `"finish"`, `createIGUserMedia` with
 * `upload_type: "resumable"` and `createIGUserMediaPublish`). The middle step
 * is on another host, which no node spec describes:
 *
 * - `POST https://rupload.facebook.com/video-upload/{version}/{video-id}`
 *   for a Page reel
 *   (https://developers.facebook.com/documentation/video-api/guides/reels-publishing),
 * - `POST https://rupload.facebook.com/ig-api-upload/{version}/{container-id}`
 *   for Instagram
 *   (https://developers.facebook.com/documentation/instagram-platform/content-publishing/resumable-uploads).
 *
 * Both take the access token as `Authorization: OAuth {token}`, and either
 * the bytes as the body, with `offset` (the first byte sent) and
 * `file_size` (the whole file's size) headers, or a `file_url` header for a
 * file hosted on a public server. A body whose size is known (a string,
 * bytes or a `Blob`) is one request with a `Content-Length`. A stream is
 * read once with `@distilled.cloud/upload` and sent as consecutive
 * requests of {@link STREAM_CHUNK_SIZE} bytes, each at its own `offset`, so
 * it needs `file_size`. An interrupted upload resumes from the
 * `uploading_phase.bytes_transferred` the video's status reports
 * (`getAdVideo({ ad_video_id, fields: ["status"] })` for a reel).
 *
 * The token, the Graph API version and the base URL come from the
 * `Credentials` layer; `rupload.facebook.com` is the host unless the call
 * names another.
 *
 * rupload answers a refusal with `{ "debug_info": { "retriable", "type",
 * "message" } }`, which fails with {@link MetaUploadError}.
 *
 * @example
 * ```ts
 * import * as Facebook from "@distilled.cloud/meta/facebook";
 * import * as Upload from "@distilled.cloud/meta/Upload";
 *
 * const { video_id } = yield* Facebook.createPageVideoReels({
 *   page_id,
 *   upload_phase: "start",
 * });
 * yield* Upload.uploadPageVideo({ video_id: video_id!, data: bytes });
 * ```
 */

import * as Category from "@distilled.cloud/core/category";
import type { Checked } from "@distilled.cloud/core/config";
import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { chunksOf, sizeOf, streamOf, type UploadBody } from "@distilled.cloud/upload";
import * as Effect from "effect/Effect";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";

export type { UploadBody };
import * as Send from "@distilled.cloud/core/send";
import { type Config, Credentials } from "./credentials.ts";
import { MetaParseError } from "./errors.ts";

/** rupload's origin. */
export const DEFAULT_RUPLOAD_BASE_URL = "https://rupload.facebook.com";

/** The bytes each request of a stream body carries (8 MiB). */
export const STREAM_CHUNK_SIZE = 8 * 1024 * 1024;

/** A refused upload. */
export class MetaUploadError
  extends /*@__PURE__*/ Schema.TaggedError<MetaUploadError>()("MetaUploadError", {
    message: Schema.String,
    /** The HTTP status. */
    status: Schema.Number,
    /** rupload's error type, e.g. `NotAuthorizedError`, `ProcessingFailedError`. */
    type: /*@__PURE__*/ Schema.optional(Schema.String),
    /** Whether rupload says sending the same request again may work. */
    retriable: /*@__PURE__*/ Schema.optional(Schema.Boolean),
  }).pipe(Category.withBadRequestError) {}

export type UploadError =
  | MetaUploadError
  | MetaParseError
  | InvalidInput
  | HttpClientError.HttpClientError;

/** What rupload answers an accepted upload with. */
export interface UploadResult {
  readonly success: boolean;
  /** `Upload successful.` on Instagram. */
  readonly message?: string;
}

interface Source {
  /**
   * The bytes, starting at `offset`: a string, bytes, a `Blob`, a
   * `ReadableStream` or an Effect `Stream`. Leave it out and pass
   * `file_url` for a hosted file.
   */
  readonly data?: UploadBody;
  /** The byte offset of `data`'s first byte in the file. Defaults to `0`. */
  readonly offset?: number;
  /**
   * The whole file's size in bytes. Defaults to `offset` plus `data`'s
   * size; a stream has no size before it is read, so it needs this.
   */
  readonly file_size?: number;
  /** The URL of the file on a public http(s) server, instead of `data`. */
  readonly file_url?: string;
  /** Defaults to `https://rupload.facebook.com`. */
  readonly baseUrl?: string;
}

export interface UploadPageVideoRequest extends Source {
  /** The `video_id` `createPageVideoReels` (`upload_phase: "start"`) returned. */
  readonly video_id: string;
}

export interface UploadInstagramVideoRequest extends Source {
  /** The container `id` `createIGUserMedia` (`upload_type: "resumable"`) returned. */
  readonly container_id: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The refusal in a rupload or Graph API error body. */
const failure = (status: number, body: unknown): MetaUploadError => {
  const info = isRecord(body)
    ? isRecord(body.debug_info)
      ? body.debug_info
      : isRecord(body.error)
        ? body.error
        : body
    : {};
  return new MetaUploadError({
    message: typeof info.message === "string" ? info.message : `rupload answered HTTP ${status}`,
    status,
    type: typeof info.type === "string" ? info.type : undefined,
    retriable: typeof info.retriable === "boolean" ? info.retriable : undefined,
  });
};

const unreadable = (cause: unknown) =>
  new InvalidInput({
    member: "data",
    message: `the upload body could not be read: ${cause instanceof Error ? cause.message : String(cause)}`,
  });

/**
 * A body whose size is known, as one request body with its length;
 * `undefined` for a stream.
 */
const knownBody = (data: UploadBody): HttpBody.HttpBody | undefined => {
  const contentType = "application/octet-stream";
  if (typeof data === "string") return HttpBody.text(data, contentType);
  if (data instanceof Uint8Array) return HttpBody.uint8Array(data, contentType);
  if (data instanceof ArrayBuffer)
    return HttpBody.raw(data, { contentType, contentLength: data.byteLength });
  if (!(typeof Blob !== "undefined" && data instanceof Blob)) return undefined;
  // A Blob is read lazily by fetch, so a large file is not held in memory.
  return HttpBody.raw(data, {
    contentType,
    contentLength: data.size,
  });
};

const upload = (
  path: string,
  id: string,
  source: Source,
): Effect.Effect<UploadResult, UploadError, Credentials | HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const creds: Checked<Config> = yield* Effect.flatten(Credentials);
    const http = yield* HttpClient.HttpClient;
    const base = (source.baseUrl ?? DEFAULT_RUPLOAD_BASE_URL).replace(/\/+$/, "");
    // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `encodeURIComponent` throws on one kind of text only: a string that holds half of an emoji (a "lone surrogate", such as "\ud83d"). `check` (./credentials.ts) refused such a version when the layer was built
    const version = encodeURIComponent(creds.apiVersion);
    const url = `${base}/${path}/${version}/${encodeURIComponent(id.toWellFormed())}`;
    const headers: Record<string, string> = {
      Authorization: `OAuth ${Redacted.value(creds.accessToken)}`,
      Accept: "application/json",
    };
    if (source.file_url !== undefined) headers.file_url = source.file_url;

    const send = (
      body: HttpBody.HttpBody | undefined,
      extra: Record<string, string>,
    ): Effect.Effect<UploadResult, UploadError> =>
      Effect.gen(function* () {
        let request = HttpClientRequest.post(url).pipe(
          HttpClientRequest.setHeaders({ ...headers, ...extra }),
        );
        if (body !== undefined) request = HttpClientRequest.setBody(request, body);
        const response = yield* Send.execute(http, request);
        const ok = response.status >= 200 && response.status < 300;
        const text = yield* response.text;
        const parsed = yield* Effect.try({
          try: (): unknown => JSON.parse(text),
          catch: (cause): UploadError =>
            ok ? new MetaParseError({ body: text, cause }) : failure(response.status, text),
        });
        if (
          !ok ||
          (isRecord(parsed) && (parsed.debug_info !== undefined || parsed.error !== undefined))
        )
          return yield* Effect.fail(failure(response.status, parsed));
        if (!isRecord(parsed) || typeof parsed.success !== "boolean")
          return yield* Effect.fail(
            new MetaParseError({ body: parsed, cause: "No success in the response" }),
          );
        return {
          success: parsed.success,
          message: typeof parsed.message === "string" ? parsed.message : undefined,
        };
      });

    const data = source.data;
    if (data === undefined) return yield* send(undefined, {});
    const offset = source.offset ?? 0;
    const size = sizeOf(data);
    const fileSize = source.file_size ?? (size === undefined ? undefined : offset + size);
    if (fileSize === undefined)
      return yield* new InvalidInput({
        member: "file_size",
        message: "a stream body has no size before it is read; pass file_size",
      });
    const known = knownBody(data);
    if (known !== undefined)
      return yield* send(known, { offset: String(offset), file_size: String(fileSize) });
    // A stream: consecutive requests, each resuming where the last ended.
    let last: UploadResult = { success: false };
    yield* Stream.runForEach(chunksOf(streamOf(data, unreadable), STREAM_CHUNK_SIZE), (chunk) =>
      Effect.map(
        send(HttpBody.uint8Array(chunk.bytes, "application/octet-stream"), {
          offset: String(offset + chunk.offset),
          file_size: String(fileSize),
        }),
        (result) => {
          last = result;
        },
      ),
    );
    return last;
  });

/** Send a Page reel's video (`POST /video-upload/{version}/{video-id}`). */
export const uploadPageVideo = (
  request: UploadPageVideoRequest,
): Effect.Effect<UploadResult, UploadError, Credentials | HttpClient.HttpClient> =>
  upload("video-upload", request.video_id, request);

/** Send an Instagram container's video (`POST /ig-api-upload/{version}/{container-id}`). */
export const uploadInstagramVideo = (
  request: UploadInstagramVideoRequest,
): Effect.Effect<UploadResult, UploadError, Credentials | HttpClient.HttpClient> =>
  upload("ig-api-upload", request.container_id, request);
