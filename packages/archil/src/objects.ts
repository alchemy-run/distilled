/**
 * Archil disk objects.
 *
 * Every disk is also an S3-compatible bucket on the region's data plane
 * (`s3.<color>.<region>....`, path-style). The bucket is the disk id, or
 * `<disk>.<branch>` for a branch. This module gives `@distilled.cloud/s3`
 * what it needs to reach that bucket, so the object calls are that package's
 * operations (`getObject`, `putObject`, `listObjectsV2`, `deleteObjects`,
 * `copyObject`, the multipart calls, `@distilled.cloud/s3/Upload`):
 *
 * - {@link layerS3}: the account's API key from `Credentials`, sent as the
 *   `Authorization` header the official `disk` SDK sends.
 * - {@link layerS3Keys}: a disk's S3 user keys (`addDiskUser` with
 *   `type: "s3"`), signed with SigV4. They reach one disk, read-only when
 *   the user was created with `readOnly`, so prefer them for anything that
 *   only needs that disk. Only they can presign
 *   (`@distilled.cloud/s3/Presign`).
 *
 * Two things the S3 API does not have stay here: {@link appendObject}
 * (`PUT ?append=true`) and {@link withPosixAttributes} (the owner and mode
 * of a file a write creates).
 *
 * @example
 * ```ts
 * import * as S3 from "@distilled.cloud/s3";
 * import * as Objects from "@distilled.cloud/archil/Objects";
 *
 * const program = Effect.gen(function* () {
 *   yield* S3.putObject({ Bucket: "dsk-0123456789abcdef", Key: "notes.md", Body: "hello" }).pipe(
 *     Objects.withPosixAttributes({ mode: 0o640, uid: 1000, gid: 1000 }),
 *   );
 *   yield* Objects.appendObject({ Bucket: "dsk-0123456789abcdef", Key: "app.log", Body: "line\n" });
 *   return yield* S3.listObjectsV2({ Bucket: "dsk-0123456789abcdef", Delimiter: "/" });
 * }).pipe(Effect.provide(Objects.layerS3()));
 * ```
 */

import { ConfigError } from "@distilled.cloud/core/errors";
import { loadModule, type SdkError } from "@distilled.cloud/core/sdk-error";
import type * as S3Credentials from "@distilled.cloud/s3/Credentials";
import type * as S3Endpoint from "@distilled.cloud/s3/Endpoint";
import type * as S3Signer from "@distilled.cloud/s3/Signer";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { controlPlaneUrl, Credentials, type Region, s3BaseUrl } from "./credentials.ts";

// Archil's data plane accepts any SigV4 region; sign with the AWS default.
const SIGNING_REGION = "us-east-1";

const loadS3 = /*@__PURE__*/ loadModule(() =>
  Promise.all([
    import("@distilled.cloud/s3/Credentials"),
    import("@distilled.cloud/s3/Endpoint"),
    import("@distilled.cloud/s3/Signer"),
  ]),
);

/**
 * `@distilled.cloud/s3`'s `Credentials`, `Endpoint` and `Signer` for the
 * disks of the account the Archil `Credentials` act on. Every S3 request
 * under it carries the account's API key in place of a SigV4 signature.
 * A presigned URL needs a disk's S3 user keys: use {@link layerS3Keys}.
 */
export const layerS3 = (): Layer.Layer<
  S3Credentials.Credentials | S3Endpoint.Endpoint | S3Signer.Signer,
  SdkError,
  Credentials
> =>
  // The S3 runtime loads when the layer is built, so importing this module
  // does not cost it.
  Layer.unwrap(
    Effect.gen(function* () {
      const [, { Endpoint }, { Signer, unsignedCredentials }] = yield* loadS3;
      const { apiKey, apiBaseUrl } = yield* yield* Credentials;
      return Layer.mergeAll(
        unsignedCredentials(Effect.succeed(SIGNING_REGION)),
        Layer.succeed(Endpoint, Effect.succeed(s3BaseUrl(apiBaseUrl))),
        Layer.succeed(Signer, {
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
}): Layer.Layer<S3Credentials.Credentials | S3Endpoint.Endpoint, ConfigError | SdkError> =>
  Layer.unwrap(
    Effect.gen(function* () {
      const control = controlPlaneUrl(input.region);
      if (control === undefined) {
        return yield* new ConfigError({ message: `Unknown Archil region: ${input.region}` });
      }
      const [{ Credentials: S3Keys }, { Endpoint }] = yield* loadS3;
      return Layer.mergeAll(
        Layer.succeed(
          S3Keys,
          Effect.succeed({
            accessKeyId: Redacted.make(input.accessKeyId),
            secretAccessKey: input.secretAccessKey,
            sessionToken: undefined,
            region: SIGNING_REGION,
          }),
        ),
        Layer.succeed(Endpoint, Effect.succeed(s3BaseUrl(control))),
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
  <A, E, R>(
    effect: Effect.Effect<A, E, R>,
  ): Effect.Effect<A, E | SdkError, R | S3Credentials.Credentials> =>
    Effect.gen(function* () {
      const [[{ Credentials: S3Keys }, , { Signer }], { sign }] = yield* Effect.all([
        loadS3,
        loadModule(() => import("@distilled.cloud/s3/SigV4")),
      ]);
      const outer = yield* Effect.serviceOption(Signer);
      const keys = yield* S3Keys;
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
      return yield* Effect.provideService(effect, Signer, {
        sign: (request) => signWith(change(request)),
      });
    });

/** POSIX attributes applied when a write creates the file. */
export interface PosixAttributes {
  readonly mode?: number;
  readonly uid?: number;
  readonly gid?: number;
}

/**
 * Give the files that the S3 writes of `effect` create this owner and mode
 * (the `x-archil-mode`, `x-archil-uid` and `x-archil-gid` headers; the
 * default is `root:root 0644`). Archil reads them on `putObject`,
 * `copyObject`, `createMultipartUpload` and {@link appendObject}.
 */
export const withPosixAttributes = (attributes: PosixAttributes) =>
  beforeSigning((request) => {
    const headers = { ...request.headers };
    if (attributes.mode !== undefined) headers["x-archil-mode"] = attributes.mode.toString(8);
    if (attributes.uid !== undefined) headers["x-archil-uid"] = String(attributes.uid);
    if (attributes.gid !== undefined) headers["x-archil-gid"] = String(attributes.gid);
    return { ...request, headers };
  });

export interface AppendObjectRequest {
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
 * `putObject`'s errors. An append is never retried, because a retry after a
 * lost answer would append the bytes twice.
 */
export const appendObject = (input: AppendObjectRequest) =>
  Effect.flatMap(
    loadModule(() =>
      Promise.all([import("./s3-put-object.ts"), import("@distilled.cloud/s3/Retry")]),
    ),
    ([{ putObject }, Retry]) =>
      putObject(input).pipe(
        // `putObject`'s own query (`x-id=PutObject`) names the S3 operation.
        beforeSigning((request) => ({
          ...request,
          url: `${request.url.split("?", 1)[0]}?append=true`,
        })),
        Retry.none,
      ),
  );
