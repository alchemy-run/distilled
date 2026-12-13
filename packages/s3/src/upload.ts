/**
 * Upload a body of any size to S3 without holding it in memory, as the AWS
 * SDK's `Upload` (`@aws-sdk/lib-storage`) does.
 *
 * The body is cut into parts of `partSize` bytes (5 MiB by default), and up
 * to `queueSize` parts (4 by default) upload at a time, so the upload holds
 * about `partSize * (queueSize + 2)` bytes whatever the body's size. Each
 * part is plain bytes with a known length, so a failed part retries and
 * every HttpClient sends it with its `Content-Length`. A body that fits in
 * one part goes out as one `PutObject`.
 */

import { InvalidInput } from "@distilled.cloud/core/protocol-http";
import { type Chunk, chunksOf, sizeOf, streamOf, type UploadBody } from "@distilled.cloud/upload";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Stream from "effect/Stream";
import type { Credentials } from "./credentials.ts";
import type { RegionInput } from "./region.ts";
import {
  abortMultipartUpload,
  type CompletedPart,
  completeMultipartUpload,
  type CompleteMultipartUploadError,
  type CompleteMultipartUploadOutput,
  createMultipartUpload,
  type CreateMultipartUploadError,
  putObject,
  type PutObjectError,
  type PutObjectOutput,
  type PutObjectRequest,
  uploadPart,
  type UploadPartError,
} from "./services/s3.ts";

/** S3's smallest part, except the last. */
const MIN_PART_SIZE = 5 * 1024 * 1024;
/** S3's most parts in one upload. */
const MAX_PARTS = 10_000;

/** The body of an {@link upload}. A stream is read once, part by part. */
export type { UploadBody };

/**
 * The input of an {@link upload}: a `PutObject` request without the members
 * that describe the whole body at once (its length, MD5, checksum values
 * and write offset), which a multipart upload cannot send.
 */
export type UploadInput = Omit<
  PutObjectRequest,
  | "Body"
  | "ContentLength"
  | "ContentMD5"
  | "WriteOffsetBytes"
  | "ChecksumCRC32"
  | "ChecksumCRC32C"
  | "ChecksumCRC64NVME"
  | "ChecksumSHA1"
  | "ChecksumSHA256"
  | "ChecksumSHA512"
  | "ChecksumMD5"
  | "ChecksumXXHASH64"
  | "ChecksumXXHASH3"
  | "ChecksumXXHASH128"
> &
  RegionInput & { readonly Body: UploadBody };

export interface UploadOptions {
  /**
   * Bytes per part. At least 5 MiB; raised when a body of known size would
   * need more than 10,000 parts.
   * @default 5 MiB
   */
  readonly partSize?: number;
  /**
   * Parts that upload at a time.
   * @default 4
   */
  readonly queueSize?: number;
}

/** The `PutObject` output of a one-part upload, or the multipart upload's. */
export type UploadOutput = PutObjectOutput | CompleteMultipartUploadOutput;

export type UploadError =
  | PutObjectError
  | CreateMultipartUploadError
  | UploadPartError
  | CompleteMultipartUploadError
  | InvalidInput;

const unreadable = (cause: unknown) =>
  new InvalidInput({
    member: "Body",
    message: `the upload body could not be read: ${cause instanceof Error ? cause.message : String(cause)}`,
  });

/**
 * Upload `input.Body` to `input.Bucket` / `input.Key` in parts, without
 * holding the whole body in memory.
 *
 * On a failure after the multipart upload started, the upload is aborted
 * so S3 keeps no parts, and the call fails with the first error.
 *
 * @example
 * ```ts
 * import { upload } from "@distilled.cloud/s3/Upload";
 *
 * yield* upload({ Bucket: "my-bucket", Key: "video.mp4", Body: response.body!, ContentType: "video/mp4" });
 * ```
 */
export const upload = (
  input: UploadInput,
  options?: UploadOptions,
): Effect.Effect<UploadOutput, UploadError, Credentials | HttpClient.HttpClient> =>
  Effect.suspend(() => {
    const { Body, IfMatch, IfNoneMatch, ...rest } = input;
    const queueSize = options?.queueSize ?? 4;
    if (!Number.isInteger(queueSize) || queueSize < 1) {
      return Effect.fail(
        new InvalidInput({ member: "queueSize", message: "queueSize must be a whole number >= 1" }),
      );
    }
    if (options?.partSize !== undefined && !(options.partSize >= MIN_PART_SIZE)) {
      return Effect.fail(
        new InvalidInput({
          member: "partSize",
          message: `partSize must be at least ${MIN_PART_SIZE} bytes`,
        }),
      );
    }
    const size = sizeOf(Body);
    const partSize = Math.max(
      Math.floor(options?.partSize ?? MIN_PART_SIZE),
      size === undefined ? 0 : Math.ceil(size / MAX_PARTS),
    );
    // Members every part and the completion repeat.
    const shared = {
      Bucket: input.Bucket,
      Key: input.Key,
      SSECustomerAlgorithm: input.SSECustomerAlgorithm,
      SSECustomerKey: input.SSECustomerKey,
      SSECustomerKeyMD5: input.SSECustomerKeyMD5,
      RequestPayer: input.RequestPayer,
      ExpectedBucketOwner: input.ExpectedBucketOwner,
      region: input.region,
    };
    let uploadId: string | undefined;

    return Effect.flatMap(
      Effect.cached(
        Effect.flatMap(createMultipartUpload(rest), (created) => {
          if (created.UploadId === undefined) {
            return Effect.fail(
              new InvalidInput({
                member: "UploadId",
                message: "CreateMultipartUpload returned no UploadId",
              }),
            );
          }
          uploadId = created.UploadId;
          return Effect.succeed(created.UploadId);
        }),
      ),
      (startUpload) => {
        const send = (
          chunk: Chunk,
        ): Effect.Effect<
          CompletedPart | UploadOutput,
          UploadError,
          Credentials | HttpClient.HttpClient
        > => {
          const part = { number: chunk.index + 1, bytes: chunk.bytes, last: chunk.last };
          if (part.number > MAX_PARTS) {
            return Effect.fail(
              new InvalidInput({
                member: "Body",
                message: `the body needs more than ${MAX_PARTS} parts of ${partSize} bytes; raise partSize`,
              }),
            );
          }
          if (part.number === 1 && part.last) {
            return putObject({ ...rest, IfMatch, IfNoneMatch, Body: part.bytes });
          }
          return Effect.flatMap(startUpload, (UploadId) =>
            Effect.map(
              uploadPart({
                ...shared,
                UploadId,
                PartNumber: part.number,
                Body: part.bytes,
                ChecksumAlgorithm: input.ChecksumAlgorithm,
              }),
              // S3 wants the parts' checksums back only when the upload
              // was created with a checksum algorithm.
              (out): CompletedPart =>
                input.ChecksumAlgorithm === undefined
                  ? { PartNumber: part.number, ETag: out.ETag }
                  : {
                      PartNumber: part.number,
                      ETag: out.ETag,
                      ChecksumCRC32: out.ChecksumCRC32,
                      ChecksumCRC32C: out.ChecksumCRC32C,
                      ChecksumCRC64NVME: out.ChecksumCRC64NVME,
                      ChecksumSHA1: out.ChecksumSHA1,
                      ChecksumSHA256: out.ChecksumSHA256,
                    },
            ),
          );
        };

        const run = Effect.flatMap(
          Stream.runCollect(
            Stream.mapEffect(chunksOf(streamOf(Body, unreadable), partSize), send, {
              concurrency: queueSize,
            }),
          ),
          (results) => {
            if (uploadId === undefined) return Effect.succeed(results[0] as UploadOutput);
            const Parts = (results as CompletedPart[]).sort(
              (a, b) => (a.PartNumber ?? 0) - (b.PartNumber ?? 0),
            );
            return completeMultipartUpload({
              ...shared,
              UploadId: uploadId,
              MultipartUpload: { Parts },
              IfMatch,
              IfNoneMatch,
            });
          },
        );
        // A started upload that fails is aborted, so S3 keeps no parts. The
        // call fails with its own error; an abort that fails too leaves the
        // parts to the bucket's lifecycle rules.
        return Effect.onError(run, () =>
          uploadId === undefined
            ? Effect.void
            : Effect.ignore(abortMultipartUpload({ ...shared, UploadId: uploadId })),
        );
      },
    );
  });
