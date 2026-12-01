/**
 * Yandex Cloud's AWS-compatible APIs with the credentials this SDK already
 * holds:
 *
 * - Object Storage's S3 API, for `@distilled.cloud/s3` (`layerS3`).
 * - YDB's Document API, compatible with DynamoDB, for
 *   `@distilled.cloud/aws/dynamodb` (`layerDocumentApi`).
 *
 * Both accept an IAM token as `Authorization: Bearer <token>` in place of a
 * SigV4 signature (https://yandex.cloud/docs/storage/s3/,
 * https://yandex.cloud/docs/ydb/docapi/tools/aws-http), so no static access
 * key is needed. Each layer provides `@distilled.cloud/s3`'s `Credentials`,
 * `Endpoint` and `Signer` (the AWS SDK shares them): the signer sends the
 * current IAM token of the Yandex Cloud `Credentials`, and the keys are
 * placeholders nothing signs with.
 *
 * @example
 * ```ts
 * import * as S3 from "@distilled.cloud/s3";
 * import * as DynamoDB from "@distilled.cloud/aws/dynamodb";
 * import * as AwsCompatible from "@distilled.cloud/yandex-cloud/AwsCompatible";
 *
 * const keys = S3.listObjectsV2({ Bucket: "my-bucket" }).pipe(
 *   Effect.provide(AwsCompatible.layerS3()),
 * );
 * const item = DynamoDB.getItem({ TableName: "links", Key: { id: { S: "home" } } }).pipe(
 *   Effect.provide(AwsCompatible.layerDocumentApi({ endpoint: database.documentApiEndpoint })),
 * );
 * ```
 */
import { loadModule, type SdkError } from "@distilled.cloud/core/sdk-error";
import type * as S3Credentials from "@distilled.cloud/s3/Credentials";
import type * as S3Endpoint from "@distilled.cloud/s3/Endpoint";
import type * as S3Signer from "@distilled.cloud/s3/Signer";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";

/** Object Storage's S3 API endpoint. */
export const OBJECT_STORAGE_ENDPOINT = "https://storage.yandexcloud.net";

/** The region Yandex Cloud's AWS-compatible APIs sign for. */
export const REGION = "ru-central1";

/** The Yandex Cloud credentials could not produce an IAM token for an AWS-compatible API. */
export class AwsCompatibleCredentialsError
  extends /*@__PURE__*/ Data.TaggedError("YandexCloudAwsCompatibleCredentialsError")<{
    message: string;
    cause?: unknown;
  }> {}

// Every S3 / AWS operation's error type includes it in programs that use this module.
declare module "@distilled.cloud/s3/Credentials" {
  interface ProviderErrors {
    "yandex-cloud": AwsCompatibleCredentialsError;
  }
}

const loadFailure = (e: SdkError) =>
  new AwsCompatibleCredentialsError({
    message: `the Yandex Cloud AWS-compatible layer could not load: ${e.message}`,
    cause: e,
  });

type AwsServices = S3Credentials.Credentials | S3Endpoint.Endpoint | S3Signer.Signer;

/** `Credentials`, `Endpoint` and a bearer-token `Signer` for `endpoint`. */
const layerFor = (
  endpoint: string,
): Layer.Layer<AwsServices, AwsCompatibleCredentialsError, Credentials> =>
  // The S3 runtime loads when the layer is built, so importing this module
  // costs nothing.
  Layer.unwrap(
    Effect.gen(function* () {
      const [{ Credentials: Keys }, { Endpoint }, { Signer }] = yield* loadModule(() =>
        Promise.all([
          import("@distilled.cloud/s3/Credentials"),
          import("@distilled.cloud/s3/Endpoint"),
          import("@distilled.cloud/s3/Signer"),
        ]),
      ).pipe(Effect.mapError(loadFailure));
      const credentials = yield* Credentials;
      return Layer.mergeAll(
        Layer.succeed(
          Keys,
          Effect.succeed({
            accessKeyId: Redacted.make("yandex-cloud-iam-token"),
            secretAccessKey: Redacted.make(""),
            sessionToken: undefined,
            region: REGION,
          }),
        ),
        Layer.succeed(Endpoint, Effect.succeed(endpoint)),
        Layer.succeed(Signer, {
          sign: (request) =>
            credentials.pipe(
              Effect.mapError(
                (cause) =>
                  new AwsCompatibleCredentialsError({
                    message: `Could not get a Yandex Cloud IAM token: ${cause.message}`,
                    cause,
                  }),
              ),
              Effect.map(({ iamToken }) => {
                const headers: Record<string, string> = {};
                for (const [name, value] of Object.entries(request.headers ?? {})) {
                  headers[name.toLowerCase()] = value;
                }
                headers.authorization = `Bearer ${Redacted.value(iamToken)}`;
                return {
                  method: request.method ?? (request.body === undefined ? "GET" : "POST"),
                  url: request.url,
                  headers,
                };
              }),
            ),
        }),
      );
    }),
  );

export interface LayerS3Options {
  /** @default "https://storage.yandexcloud.net" */
  readonly endpoint?: string;
}

/**
 * `@distilled.cloud/s3`'s services for Object Storage, authenticated with
 * the IAM token of the Yandex Cloud `Credentials`.
 */
export const layerS3 = (options: LayerS3Options = {}) =>
  layerFor(options.endpoint ?? OBJECT_STORAGE_ENDPOINT);

export interface LayerDocumentApiOptions {
  /**
   * The database's Document API endpoint, e.g.
   * `https://docapi.serverless.yandexcloud.net/ru-central1/<cloud>/<database>`
   * (`documentApiEndpoint` of `ydb_database.getDatabase`).
   */
  readonly endpoint: string;
}

/**
 * `@distilled.cloud/aws/dynamodb`'s services for one YDB database's
 * Document API, authenticated with the IAM token of the Yandex Cloud
 * `Credentials`. The Document API serves document tables of serverless
 * databases.
 */
export const layerDocumentApi = (options: LayerDocumentApiOptions) => layerFor(options.endpoint);
