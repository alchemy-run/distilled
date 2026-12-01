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
 * file hosted on a public server. An interrupted upload resumes from the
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
 * import * as Upload from "@distilled.cloud/meta-business/Upload";
 *
 * const { video_id } = yield* MetaBusiness.createPageVideoReels({
 *   page_id,
 *   upload_phase: "start",
 * });
 * yield* Upload.uploadPageVideo({ video_id: video_id!, data: bytes });
 * ```
 */
import * as Category from "@distilled.cloud/core/category";
import type { Checked } from "@distilled.cloud/core/config";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { type Config, Credentials } from "./credentials.ts";
import { MetaBusinessParseError } from "./errors.ts";

/** rupload's origin. */
export const DEFAULT_RUPLOAD_BASE_URL = "https://rupload.facebook.com";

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
  | MetaBusinessParseError
  | HttpClientError.HttpClientError;

/** What rupload answers an accepted upload with. */
export interface UploadResult {
  readonly success: boolean;
  /** `Upload successful.` on Instagram. */
  readonly message?: string;
}

/** The bytes to send: the file, or what is left of it from `offset`. */
export type UploadData = Uint8Array | ArrayBuffer | Blob;

interface Source {
  /**
   * The bytes, starting at `offset`. Leave it out and pass `file_url`
   * for a hosted file.
   */
  readonly data?: UploadData;
  /** The byte offset of `data`'s first byte in the file. Defaults to `0`. */
  readonly offset?: number;
  /** The whole file's size in bytes. Defaults to `offset` plus `data`'s size. */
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

const sizeOf = (data: UploadData): number => (data instanceof Blob ? data.size : data.byteLength);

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

const upload = (
  path: string,
  id: string,
  source: Source,
): Effect.Effect<UploadResult, UploadError, Credentials | HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const creds: Checked<Config> = yield* Effect.flatten(Credentials);
    const http = yield* HttpClient.HttpClient;
    const base = (source.baseUrl ?? DEFAULT_RUPLOAD_BASE_URL).replace(/\/+$/, "");
    const url = `${base}/${path}/${encodeURIComponent(creds.apiVersion)}/${encodeURIComponent(id)}`;
    const offset = source.offset ?? 0;
    const headers: Record<string, string> = {
      Authorization: `OAuth ${Redacted.value(creds.accessToken)}`,
      Accept: "application/json",
    };
    if (source.file_url !== undefined) headers.file_url = source.file_url;
    let request = HttpClientRequest.post(url);
    if (source.data !== undefined) {
      headers.offset = String(offset);
      headers.file_size = String(source.file_size ?? offset + sizeOf(source.data));
      const data = source.data;
      request =
        data instanceof Blob
          ? request.pipe(
              // Blob.stream() reads the file lazily, so a large file is not held in memory.
              HttpClientRequest.bodyStream(
                Stream.fromReadableStream({ evaluate: () => data.stream(), onError: (e) => e }),
                { contentType: "application/octet-stream", contentLength: data.size },
              ),
            )
          : request.pipe(
              HttpClientRequest.bodyUint8Array(
                data instanceof Uint8Array ? data : new Uint8Array(data),
                "application/octet-stream",
              ),
            );
    }
    const response = yield* http.execute(request.pipe(HttpClientRequest.setHeaders(headers)));
    const ok = response.status >= 200 && response.status < 300;
    const text = yield* response.text;
    const body = yield* Effect.try({
      try: (): unknown => JSON.parse(text),
      catch: (cause): UploadError =>
        ok ? new MetaBusinessParseError({ body: text, cause }) : failure(response.status, text),
    });
    if (!ok || (isRecord(body) && (body.debug_info !== undefined || body.error !== undefined)))
      return yield* Effect.fail(failure(response.status, body));
    if (!isRecord(body) || typeof body.success !== "boolean")
      return yield* Effect.fail(
        new MetaBusinessParseError({ body, cause: "No success in the response" }),
      );
    return {
      success: body.success,
      message: typeof body.message === "string" ? body.message : undefined,
    };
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
