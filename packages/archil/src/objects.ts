/**
 * Archil disk objects.
 *
 * Every disk is also an S3-compatible bucket on the region's data plane
 * (`s3.<color>.<region>....`, path-style). The bucket is the disk id, or
 * `<disk>.<branch>` for a branch. This module gives `@distilled.cloud/s3`
 * what it needs to reach that bucket, so the object calls are that package's
 * operations (`getObject`, `headObject`, `listObjectsV2`, `deleteObject`,
 * `deleteObjects`, the multipart calls):
 *
 * - {@link layerS3}: the account's API key from `Credentials`, sent as the
 *   `Authorization` header the official `disk` SDK sends.
 * - {@link layerS3Keys}: a disk's S3 user keys (`addDiskUser` with
 *   `type: "s3"`), signed with SigV4. They reach one disk, read-only when
 *   the user was created with `readOnly`, so prefer them for anything that
 *   only needs that disk. Only they can presign
 *   (`@distilled.cloud/s3/Presign`).
 *
 * Two things the S3 API does not have stay here:
 *
 * - {@link appendObject}: Archil's `PUT ?append=true`.
 * - The owner and mode of a file a write creates ({@link PosixAttributes}:
 *   `mode`, `uid`, `gid`). {@link putObject}, {@link copyObject},
 *   {@link createMultipartUpload} and {@link upload} are the S3 calls of
 *   the same name with those three options, and `appendObject` takes them
 *   too.
 *
 * Those five calls and {@link deleteObject} also fail with
 * {@link ObjectConflict} when a mounted client is writing the file (409),
 * an answer S3 has no error class for.
 *
 * @example
 * ```ts
 * import * as S3 from "@distilled.cloud/s3";
 * import * as Objects from "@distilled.cloud/archil/Objects";
 *
 * const program = Effect.gen(function* () {
 *   yield* Objects.putObject({
 *     Bucket: "dsk-0123456789abcdef",
 *     Key: "notes.md",
 *     Body: "hello",
 *     mode: 0o640,
 *     uid: 1000,
 *     gid: 1000,
 *   });
 *   yield* Objects.appendObject({ Bucket: "dsk-0123456789abcdef", Key: "app.log", Body: "line\n" });
 *   return yield* S3.listObjectsV2({ Bucket: "dsk-0123456789abcdef", Delimiter: "/" });
 * }).pipe(Effect.provide(Objects.layerS3()));
 * ```
 */

import * as Category from "@distilled.cloud/core/category";
import { ConfigError } from "@distilled.cloud/core/errors";
import * as S from "@distilled.cloud/core/schema-lite-typed";
import {
  copyObject as s3CopyObject,
  type CopyObjectRequest,
  createMultipartUpload as s3CreateMultipartUpload,
  type CreateMultipartUploadRequest,
  deleteObject as s3DeleteObject,
  type DeleteObjectRequest,
  putObject as s3PutObject,
  type PutObjectRequest,
} from "@distilled.cloud/s3";
import * as S3Credentials from "@distilled.cloud/s3/Credentials";
import * as S3Endpoint from "@distilled.cloud/s3/Endpoint";
import { UnknownAwsError } from "@distilled.cloud/s3/Errors";
import * as S3Retry from "@distilled.cloud/s3/Retry";
import * as S3Signer from "@distilled.cloud/s3/Signer";
import { sign } from "@distilled.cloud/s3/SigV4";
import {
  upload as s3Upload,
  type UploadInput,
  type UploadOptions,
} from "@distilled.cloud/s3/Upload";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { controlPlaneUrl, Credentials, type Region, s3BaseUrl } from "./credentials.ts";

// Archil's data plane accepts any SigV4 region; sign with the AWS default.
const SIGNING_REGION = "us-east-1";

/**
 * `@distilled.cloud/s3`'s `Credentials`, `Endpoint` and `Signer` for the
 * disks of the account the Archil `Credentials` act on. Every S3 request
 * under it carries the account's API key in place of a SigV4 signature.
 * A presigned URL needs a disk's S3 user keys: use {@link layerS3Keys}.
 */
export const layerS3 = (): Layer.Layer<
  S3Credentials.Credentials | S3Endpoint.Endpoint | S3Signer.Signer,
  never,
  Credentials
> =>
  Layer.unwrap(
    Effect.gen(function* () {
      const { apiKey, apiBaseUrl } = yield* yield* Credentials;
      return Layer.mergeAll(
        S3Signer.unsignedCredentials(Effect.succeed(SIGNING_REGION)),
        Layer.succeed(S3Endpoint.Endpoint, Effect.succeed(s3BaseUrl(apiBaseUrl))),
        Layer.succeed(S3Signer.Signer, {
          sign: (request) => {
            if (request.signQuery) {
              return Effect.fail(
                new ConfigError({
                  message:
                    "Presigned object URLs need a disk's S3 user keys (layerS3Keys), not an API key.",
                }),
              );
            }
            const headers: Record<string, string> = {};
            for (const [name, value] of Object.entries(request.headers ?? {})) {
              headers[name.toLowerCase()] = value;
            }
            headers.authorization = Redacted.value(apiKey);
            return Effect.succeed({ method: request.method ?? "GET", url: request.url, headers });
          },
        }),
      );
    }),
  );

/**
 * `@distilled.cloud/s3`'s `Credentials` and `Endpoint` for one disk, from
 * its S3 user keys and its region. The region is checked when the layer is
 * built.
 */
export const layerS3Keys = (input: {
  readonly region: Region;
  readonly accessKeyId: string;
  readonly secretAccessKey: Redacted.Redacted<string>;
}): Layer.Layer<S3Credentials.Credentials | S3Endpoint.Endpoint, ConfigError> =>
  Layer.unwrap(
    Effect.gen(function* () {
      const control = controlPlaneUrl(input.region);
      if (control === undefined) {
        return yield* new ConfigError({ message: `Unknown Archil region: ${input.region}` });
      }
      return Layer.mergeAll(
        Layer.succeed(
          S3Credentials.Credentials,
          Effect.succeed({
            accessKeyId: Redacted.make(input.accessKeyId),
            secretAccessKey: input.secretAccessKey,
            sessionToken: undefined,
            region: SIGNING_REGION,
          }),
        ),
        Layer.succeed(S3Endpoint.Endpoint, Effect.succeed(s3BaseUrl(control))),
      );
    }),
  );

/**
 * Change each S3 request of `effect` before it is signed, so the change is
 * part of the signature. Signing itself stays with the `Signer` in context
 * (the API key of {@link layerS3}), or else with the `Credentials`' keys.
 */
const beforeSigning =
  (change: (request: S3Signer.SignRequest) => S3Signer.SignRequest) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R | S3Credentials.Credentials> =>
    Effect.gen(function* () {
      const outer = yield* Effect.serviceOption(S3Signer.Signer);
      const keys = yield* S3Credentials.Credentials;
      const signWith = Option.isSome(outer)
        ? outer.value.sign
        : (request: S3Signer.SignRequest) =>
            Effect.flatMap(keys, (resolved) =>
              sign({
                ...request,
                accessKeyId: Redacted.value(resolved.accessKeyId),
                secretAccessKey: resolved.secretAccessKey,
                sessionToken: resolved.sessionToken,
              }),
            );
      return yield* Effect.provideService(effect, S3Signer.Signer, {
        sign: (request) => signWith(change(request)),
      });
    });

/**
 * The owner and mode of the file a write creates. Archil's default is
 * `root:root` with mode `0644`.
 */
export interface PosixAttributes {
  /** Permission bits, at most `0o777`. */
  readonly mode?: number | undefined;
  /** Owning user id. */
  readonly uid?: number | undefined;
  /** Owning group id. */
  readonly gid?: number | undefined;
}

/** Archil's headers for {@link PosixAttributes}, for the ones that are set. */
const posixHeaders = (attributes: PosixAttributes): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (attributes.mode !== undefined) headers["x-archil-mode"] = attributes.mode.toString(8);
  if (attributes.uid !== undefined) headers["x-archil-uid"] = String(attributes.uid);
  if (attributes.gid !== undefined) headers["x-archil-gid"] = String(attributes.gid);
  return headers;
};

/** Send the S3 requests of `effect` with the owner and mode in `attributes`. */
const withOwner =
  (attributes: PosixAttributes) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R | S3Credentials.Credentials> => {
    const headers = posixHeaders(attributes);
    return Object.keys(headers).length === 0
      ? effect
      : beforeSigning((request) => ({ ...request, headers: { ...request.headers, ...headers } }))(
          effect,
        );
  };

/**
 * The write conflicts with a mounted client: one that holds a write
 * delegation on the file and is writing it. Archil answers 409 where a
 * plain S3 write would race the mount.
 */
export class ObjectConflict
  extends /*@__PURE__*/ S.TaggedError<ObjectConflict>()("ObjectConflict", {
    key: S.String,
    message: /*@__PURE__*/ S.optional(S.String),
  }).pipe(Category.withConflictError) {}

/**
 * Fail with {@link ObjectConflict} on Archil's 409, which reaches the S3
 * operation as an `UnknownAwsError` because S3 has no class for it.
 */
const withConflict =
  (key: string) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E | ObjectConflict, R> =>
    Effect.mapError(effect, (error) =>
      error instanceof UnknownAwsError && error.status === 409
        ? new ObjectConflict({ key, message: error.message })
        : error,
    );

/** `@distilled.cloud/s3`'s `putObject`, plus the owner and mode of the file. */
export const putObject = (input: PutObjectRequest & PosixAttributes) => {
  const { mode, uid, gid, ...request } = input;
  return s3PutObject(request).pipe(withOwner({ mode, uid, gid }), withConflict(input.Key));
};

/** `@distilled.cloud/s3`'s `deleteObject`, with {@link ObjectConflict}. */
export const deleteObject = (input: DeleteObjectRequest) =>
  s3DeleteObject(input).pipe(withConflict(input.Key));

/**
 * `@distilled.cloud/s3`'s `copyObject`, plus the owner and mode of the
 * copy. A value left out is the source file's.
 */
export const copyObject = (input: CopyObjectRequest & PosixAttributes) => {
  const { mode, uid, gid, ...request } = input;
  return s3CopyObject(request).pipe(withOwner({ mode, uid, gid }), withConflict(input.Key));
};

/**
 * `@distilled.cloud/s3`'s `createMultipartUpload`, plus the owner and mode
 * of the file the completed upload creates.
 */
export const createMultipartUpload = (input: CreateMultipartUploadRequest & PosixAttributes) => {
  const { mode, uid, gid, ...request } = input;
  return s3CreateMultipartUpload(request).pipe(
    withOwner({ mode, uid, gid }),
    withConflict(input.Key),
  );
};

/**
 * `@distilled.cloud/s3/Upload`'s `upload`, plus the owner and mode of the
 * file: one `putObject` for a body of one part, a multipart upload above
 * that.
 */
export const upload = (input: UploadInput & PosixAttributes, options?: UploadOptions) => {
  const { mode, uid, gid, ...request } = input;
  return s3Upload(request, options).pipe(withOwner({ mode, uid, gid }), withConflict(input.Key));
};

export interface AppendObjectRequest extends PosixAttributes {
  /** The disk id, or `<disk>.<branch>` for a branch. */
  readonly Bucket: string;
  readonly Key: string;
  /** At most 1 MiB per call. */
  readonly Body: Uint8Array | string;
  readonly ContentType?: string | undefined;
}

/**
 * Append to an object, creating it when missing: Archil's one addition to
 * the S3 API. It is `putObject` sent to `?append=true`, so it fails with
 * `putObject`'s errors and {@link ObjectConflict}. The owner and mode apply only when the append
 * creates the file. An append is never retried, because a retry after a
 * lost answer would append the bytes twice.
 */
export const appendObject = (input: AppendObjectRequest) => {
  const { mode, uid, gid, ...request } = input;
  const headers = posixHeaders({ mode, uid, gid });
  return s3PutObject(request).pipe(
    beforeSigning((signing) => ({
      ...signing,
      // `putObject`'s own query (`x-id=PutObject`) names the S3 operation.
      url: `${signing.url.split("?", 1)[0]}?append=true`,
      headers: { ...signing.headers, ...headers },
    })),
    S3Retry.none,
    withConflict(input.Key),
  );
};
