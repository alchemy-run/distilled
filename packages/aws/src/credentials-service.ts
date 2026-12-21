/**
 * The `Credentials` service every operation signs with (from
 * `@distilled.cloud/s3`), the errors AWS's providers can fail with, and
 * `createLazyProvider`, which turns a credential source into a cached
 * `Credentials` layer. Each provider under `credential-providers/` builds its
 * layer from this module.
 */

import { refreshing } from "@distilled.cloud/core/token-cache";
import { Credentials, type ResolvedCredentials } from "@distilled.cloud/s3/Credentials";
import type { SourceError } from "effect/ConfigProvider";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import type { HttpClientError } from "effect/http/HttpClientError";
import * as Layer from "effect/Layer";
import type { PlatformError } from "effect/PlatformError";
import * as Redacted from "effect/Redacted";
import type { CredentialSource } from "./credential-providers/credential-source.ts";
import { MissingRegion, fromEnvironment as regionFromEnvironment } from "./region.ts";
import type { RegionName } from "./region.ts";

export * from "@distilled.cloud/s3/Credentials";

/**
 * AWS credentials as a credential source returns them. The field names match
 * `AwsCredentialIdentity` in `@smithy/types`; the secret key and the session
 * token are `Redacted` from where a source reads them to the signing step.
 */
export interface AwsCredentialIdentity {
  readonly accessKeyId: string;
  readonly secretAccessKey: Redacted.Redacted<string>;
  readonly sessionToken?: Redacted.Redacted<string>;
  readonly credentialScope?: string;
  readonly accountId?: string;
  /** When the credentials stop being accepted. */
  readonly expiration?: Date;
}

export interface AwsCredentials {
  readonly accessKeyId: string;
  readonly secretAccessKey: Redacted.Redacted<string>;
  readonly sessionToken?: Redacted.Redacted<string>;
}

/**
 * Error types that can occur during credential resolution.
 */
export type CredentialsError =
  | AwsCredentialProviderError
  | MissingRegion
  | ProfileNotFound
  | SharedConfigError
  | InvalidSSOProfile
  | InvalidSSOToken
  | ExpiredSSOToken
  | ConflictingSSORegion
  | ConflictingSSOStartUrl
  | SsoPortalError
  | HttpClientError
  | PlatformError;

// Every operation's error type includes these in programs that use this
// package (see `ProviderErrors` in @distilled.cloud/s3).
declare module "@distilled.cloud/s3/Credentials" {
  interface ProviderErrors {
    aws: CredentialsError | SourceError;
  }
}

export const mock = /*@__PURE__*/ Layer.succeed(
  Credentials,
  /*@__PURE__*/ Effect.succeed({
    accessKeyId: /*@__PURE__*/ Redacted.make("test"),
    secretAccessKey: /*@__PURE__*/ Redacted.make("test"),
    sessionToken: /*@__PURE__*/ Redacted.make("test"),
    region: "us-east-1" as RegionName,
  }),
);

/**
 * Create resolved credentials from an AWS credential identity.
 *
 * The identity carries no region -- `AwsCredentialIdentity` never has one --
 * so the provider that resolved it supplies the region it authenticated
 * against.
 */
/**
 * A secret that is absent or empty. A `Redacted` value is always truthy, so
 * `!secret` can't tell an empty one apart.
 */
export const isBlankSecret = (secret: Redacted.Redacted<string> | undefined): boolean =>
  secret === undefined || Redacted.value(secret) === "";

export const fromAwsCredentialIdentity = (
  identity: AwsCredentialIdentity,
  region: RegionName,
): ResolvedCredentials => ({
  accessKeyId: Redacted.make(identity.accessKeyId),
  secretAccessKey: identity.secretAccessKey,
  sessionToken: isBlankSecret(identity.sessionToken) ? undefined : identity.sessionToken,
  region,
  expiration: identity.expiration?.getTime(),
});

// Defined with the Region service, which fails with it too.
export { MissingRegion };

/**
 * The region a credentials provider authenticated against, from the
 * environment. Node providers that read a profile override this with the
 * profile's own region.
 */
export const regionFromEnv = /*@__PURE__*/ regionFromEnvironment.pipe(
  /*@__PURE__*/ Effect.catchCause(
    () =>
      new MissingRegion({
        message: "Resolved credentials, but no region is configured.",
        hints: [
          "Set AWS_REGION (or AWS_DEFAULT_REGION).",
          'Or provide one explicitly with Region.of("us-east-1").',
        ],
      }),
  ),
);

/**
 * Time window (5 mins) to refresh credentials before they actually expire.
 * This prevents using credentials that are about to expire.
 */
const CREDENTIAL_REFRESH_WINDOW_MS = 5 * 60 * 1000;

/**
 * Create a credentials effect with lazy resolution and expiration-aware caching.
 * Credentials are reused until five minutes before they expire, and
 * concurrent calls on a cold or stale cache share one resolution. Credentials
 * without an expiration are not cached: they are resolved again on every
 * call. A resolution that runs past `timeoutMs` (default 60 s) is interrupted
 * and fails with {@link AwsCredentialProviderError}.
 */
export const createCachedCredentialsEffect = <E, R>(
  resolve: Effect.Effect<ResolvedCredentials, E, R>,
  options: { readonly provider?: string; readonly timeoutMs?: number } = {},
): Effect.Effect<ResolvedCredentials, E | AwsCredentialProviderError, R> => {
  const provider = options.provider ?? "credentials";
  return refreshing<ResolvedCredentials, E | AwsCredentialProviderError, R>(
    resolve,
    (creds) => (creds.expiration ? creds.expiration - CREDENTIAL_REFRESH_WINDOW_MS : undefined),
    {
      ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
      onTimeout: (timeoutMs) =>
        new AwsCredentialProviderError({
          message: `Resolving credentials from ${provider} timed out after ${timeoutMs / 1000} s.`,
          provider,
        }),
    },
  );
};

/**
 * Create a lazy, cached credentials layer from a credential source.
 * Credentials are resolved on first access and cached based on their expiration time.
 */
export const createLazyProvider = (
  source: CredentialSource,
  providerName: string,
  /** What to tell the caller when the source fails. */
  hints: ReadonlyArray<string>,
  /**
   * Where this provider's region comes from. Defaults to the environment;
   * providers that read a profile pass the profile's region instead.
   */
  region: Effect.Effect<RegionName, CredentialsError> = regionFromEnv,
): Layer.Layer<Credentials> => {
  const resolve = Effect.gen(function* () {
    const identity = yield* source.pipe(
      Effect.mapError(
        (cause) =>
          new AwsCredentialProviderError({
            message: `Failed to resolve credentials from ${providerName}.`,
            provider: providerName,
            cause,
            hints,
          }),
      ),
    );
    return fromAwsCredentialIdentity(identity, yield* region);
  });

  return Layer.succeed(
    Credentials,
    createCachedCredentialsEffect(resolve, { provider: providerName }),
  );
};

export const ssoRegion = (region: string) => Layer.succeed(SsoRegion, region);

export class SsoRegion
  extends /*@__PURE__*/ Context.Service<SsoRegion, string>()("AWS::SsoRegion") {}
export class SsoStartUrl
  extends /*@__PURE__*/ Context.Service<SsoStartUrl, string>()("AWS::SsoStartUrl") {}

export class ProfileNotFound
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::ProfileNotFound")<{
    message: string;
    profile: string;
  }> {}

/** A shared config or credentials file exists but cannot be read or parsed. */
export class SharedConfigError
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::SharedConfigError")<{
    message: string;
    path: string;
    cause?: unknown;
  }> {}

export class ConflictingSSORegion
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::ConflictingSSORegion")<{
    message: string;
    ssoRegion: string;
    profile: string;
  }> {}

export class ConflictingSSOStartUrl
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::ConflictingSSOStartUrl")<{
    message: string;
    ssoStartUrl: string;
    profile: string;
  }> {}

export class InvalidSSOProfile
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::InvalidSSOProfile")<{
    message: string;
    profile: string;
    missingFields: string[];
  }> {}

export class InvalidSSOToken
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::InvalidSSOToken")<{
    message: string;
    sso_session: string;
  }> {}

export class ExpiredSSOToken
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::ExpiredSSOToken")<{
    message: string;
    profile: string;
    /** The failed SSO OIDC refresh, when one was attempted. */
    cause?: unknown;
  }> {}

export class AwsCredentialProviderError
  extends /*@__PURE__*/ Data.TaggedError("AWS::CredentialProviderError")<{
    message: string;
    provider: string;
    cause?: unknown;
    hints?: ReadonlyArray<string>;
  }> {}

/**
 * The AWS SSO portal returned a response with no `roleCredentials`, e.g. a
 * `ForbiddenException` when an IAM Identity Center role assignment is in a
 * stale state.
 */
export class SsoPortalError
  extends /*@__PURE__*/ Data.TaggedError("Alchemy::AWS::SsoPortalError")<{
    message: string;
    profile: string;
    account_id?: string;
    role_name?: string;
    status?: number;
  }> {}
