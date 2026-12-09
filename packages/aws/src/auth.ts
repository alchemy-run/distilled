import { createHash } from "node:crypto";
import { isHostLabel } from "@distilled.cloud/core/protocol-http";
import { dnsSuffix } from "@distilled.cloud/s3/rules-engine/aws-functions";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as HttpBody from "effect/http/HttpBody";
import * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Redacted from "effect/Redacted";
import {
  Auth,
  type AwsProfileConfig,
  type SsoProfileConfig,
  type SSOToken,
} from "./auth.browser.ts";
import { loginCredentialsSource } from "./credential-providers/from-login-credentials.ts";
import {
  AwsCredentialProviderError,
  ConflictingSSORegion,
  ConflictingSSOStartUrl,
  ExpiredSSOToken,
  fromAwsCredentialIdentity,
  InvalidSSOProfile,
  InvalidSSOToken,
  ProfileNotFound,
  regionFromEnv,
  SsoPortalError,
  SsoRegion,
  SsoStartUrl,
  type ResolvedCredentials,
} from "./credentials-service.ts";
import { parseSSOSessionData } from "./util/parse-ini.ts";
import {
  getConfigFilepath,
  getHomeDir,
  loadSharedConfigFiles,
  mergeKnownFiles,
} from "./util/shared-config.ts";

export * from "./auth.browser.ts";

/**
 * The time window (5 mins) that SDK will treat the SSO token expires in before the defined expiration date in token.
 * This is needed because server side may have invalidated the token before the defined expiration date.
 */
const EXPIRE_WINDOW_MS = 5 * 60 * 1000;

const REFRESH_MESSAGE = `To refresh this SSO session run 'aws sso login' with the corresponding profile.`;

/**
 * Shape of `~/.aws/sso/cache/<key>.credentials.json`, the cached role
 * credentials minted from an SSO token. `sso_account_id` / `sso_role_name`
 * record which role the keys belong to; a file that does not name the
 * profile's account and role is not a cache hit.
 */
export interface CachedSsoRoleCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  /** Epoch milliseconds, as returned by the SSO portal. */
  expiry: number;
  sso_account_id: string;
  sso_role_name: string;
}

const sha1 = (input: string) => createHash("sha1").update(input).digest("hex");

const isText = (value: unknown): value is string => typeof value === "string" && value !== "";

/**
 * Cache file name (without extension) of the SSO access token: sha1 of the
 * `sso_session` name (modern) or the `sso_start_url` (legacy inline format).
 * Matches the AWS CLI, so one `aws sso login` serves every profile in the
 * session.
 */
export const ssoTokenCacheName = (ssoCacheKey: string) => sha1(ssoCacheKey);

/**
 * Cache file name (without extension) of the role credentials for a profile:
 * sha1 of `<sso_session | sso_start_url>\n<sso_account_id>\n<sso_role_name>`.
 * The token is per session; the role credentials are per account + role.
 */
export const ssoRoleCredentialsCacheName = (
  profile: Pick<
    AwsProfileConfig,
    "sso_session" | "sso_start_url" | "sso_account_id" | "sso_role_name"
  >,
) =>
  sha1(
    [
      profile.sso_session ?? profile.sso_start_url ?? "",
      profile.sso_account_id ?? "",
      profile.sso_role_name ?? "",
    ].join("\n"),
  );

export const Default = /*@__PURE__*/ Effect.serviceOption(Auth).pipe(
  /*@__PURE__*/ Effect.map(Option.getOrUndefined),
  /*@__PURE__*/ Effect.flatMap((c) => (c ? Effect.succeed(c) : makeAuthService())),
);

export const loadProfile = (profile: string) =>
  Effect.flatMap(Default, (auth) => auth.loadProfile(profile));

export const loadProfileCredentials = (profile: string) =>
  Effect.flatMap(Default, (auth) => auth.loadProfileCredentials(profile));

export const makeAuthService = () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const client = yield* HttpClient.HttpClient;

    /**
     * Write an SSO cache file that only its owner can read: the file is 600,
     * like the AWS CLI's own cache files, and a missing folder is made 700.
     * `mode` applies only when the write creates the file, so an existing
     * file is tightened first.
     */
    const writePrivateFile = (file: string, data: string) =>
      fs.chmod(file, 0o600).pipe(
        Effect.catchReason("PlatformError", "NotFound", () => Effect.void),
        Effect.andThen(fs.writeFileString(file, data, { mode: 0o600 })),
        Effect.catchReason("PlatformError", "NotFound", () =>
          fs
            .makeDirectory(path.dirname(file), { recursive: true, mode: 0o700 })
            .pipe(Effect.andThen(fs.writeFileString(file, data, { mode: 0o600 }))),
        ),
      );

    const loadProfile = Effect.fn(function* (profileName: string) {
      // One read of both files: profiles come from the merged map, and
      // `[sso-session]` sections from the config file alone, as in the AWS CLI.
      const files = yield* loadSharedConfigFiles;
      const profiles: {
        [profileName: string]: AwsProfileConfig;
      } = mergeKnownFiles(files);

      const profile = profiles[profileName];

      if (!profile) {
        return yield* new ProfileNotFound({
          message: `Profile ${profileName} not found`,
          profile: profileName,
        });
      }

      // A profile is an SSO profile in one of two config formats:
      //   - modern: `sso_session = <name>` referencing an `[sso-session <name>]`
      //     section that holds `sso_start_url` / `sso_region`.
      //   - legacy inline: `sso_start_url` (and `sso_region`) set directly on the
      //     profile, with no `sso_session`.
      // Only the modern format needs the session lookup; both then validate the
      // required SSO fields. (Legacy inline is still emitted by older `aws configure
      // sso` runs and remains valid, so treat it as an SSO profile rather than
      // reporting the profile as not found.)
      if (profile.sso_session || profile.sso_start_url) {
        if (profile.sso_session) {
          const ssoRegion = Option.getOrUndefined(yield* Effect.serviceOption(SsoRegion));
          const ssoStartUrl = Option.getOrElse(
            yield* Effect.serviceOption(SsoStartUrl),
            () => profile.sso_start_url,
          );

          const session = parseSSOSessionData(files.configFile)[profile.sso_session];
          if (!session) {
            return yield* new InvalidSSOProfile({
              profile: profileName,
              missingFields: [`sso-session ${profile.sso_session}`],
              message:
                `Profile ${profileName} sets sso_session = ${profile.sso_session}, but ` +
                `${getConfigFilepath()} has no [sso-session ${profile.sso_session}] section.` +
                `\nReference: https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sso.html`,
            });
          }
          if (ssoRegion && ssoRegion !== session.sso_region) {
            return yield* new ConflictingSSORegion({
              message: `Conflicting SSO region`,
              ssoRegion: ssoRegion,
              profile: profile.sso_session,
            });
          }
          if (ssoStartUrl && ssoStartUrl !== session.sso_start_url) {
            return yield* new ConflictingSSOStartUrl({
              message: `Conflicting SSO start url`,
              ssoStartUrl: ssoStartUrl,
              profile: profile.sso_session,
            });
          }
          profile.sso_region = session.sso_region;
          profile.sso_start_url = session.sso_start_url;
        }

        const ssoFields = [
          "sso_start_url",
          "sso_account_id",
          "sso_region",
          "sso_role_name",
        ] as const satisfies (keyof SsoProfileConfig)[];
        const missingFields = ssoFields.filter((field) => !profile[field]);
        if (missingFields.length > 0) {
          yield* new InvalidSSOProfile({
            profile: profileName,
            missingFields,
            message:
              `Profile is configured with invalid SSO credentials. Required parameters "sso_account_id", ` +
              `"sso_region", "sso_role_name", "sso_start_url". Got ${Object.keys(profile).join(
                ", ",
              )}\nReference: https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sso.html`,
          });
        }
        // The SSO OIDC and portal hosts are built from it.
        if (!isHostLabel(profile.sso_region)) {
          return yield* new InvalidSSOProfile({
            profile: profileName,
            missingFields: [],
            message: `Profile ${profileName} sets sso_region = ${JSON.stringify(String(profile.sso_region))}, which is not a region: it must be one DNS label, such as "us-east-1".`,
          });
        }
        // Every field in `ssoFields` was just checked to be present.
        return profile as SsoProfileConfig;
      }

      if (profile.login_session) {
        return profile;
      }

      return yield* new ProfileNotFound({
        message: `Profile ${profileName} not found`,
        profile: profileName,
      });
    });

    /**
     * Renew an SSO access token that is expired or within
     * `EXPIRE_WINDOW_MS` of expiring, with the refresh token `aws sso login`
     * cached next to it (SSO OIDC `CreateToken`, `grant_type=refresh_token`),
     * and write the result back to the same cache file. Mirrors botocore's
     * `SSOTokenProvider` and `@aws-sdk/token-providers` `fromSso`.
     *
     * A token that has not expired yet outlives a failed refresh. Otherwise
     * the failure is `ExpiredSSOToken`, with the OIDC error as its cause.
     */
    const refreshSsoToken = Effect.fn(function* (options: {
      profileName: string;
      ssoRegion: string;
      ssoToken: SSOToken;
      ssoTokenFilepath: string;
    }) {
      const { profileName, ssoRegion, ssoToken, ssoTokenFilepath } = options;
      const stillValid = new Date(ssoToken.expiresAt).getTime() > Date.now();
      const message = `The SSO session token associated with profile=${profileName} was not found or is invalid. ${REFRESH_MESSAGE}`;
      const giveUp = (cause?: unknown) =>
        stillValid
          ? Effect.succeed(ssoToken.accessToken)
          : Console.log(message).pipe(
              Effect.andThen(
                Effect.fail(new ExpiredSSOToken({ message, profile: profileName, cause })),
              ),
            );

      const { refreshToken, clientId, clientSecret, registrationExpiresAt } = ssoToken;
      if (!refreshToken || !clientId || !clientSecret) {
        return yield* giveUp();
      }
      if (registrationExpiresAt && new Date(registrationExpiresAt).getTime() <= Date.now()) {
        return yield* giveUp(
          new Error(`The SSO OIDC client registration expired at ${registrationExpiresAt}.`),
        );
      }

      const refreshed = yield* client
        .post(`https://oidc.${ssoRegion}.${dnsSuffix(ssoRegion)}/token`, {
          headers: { "User-Agent": "alchemy.run" },
          body: HttpBody.jsonUnsafe({
            clientId,
            clientSecret,
            grantType: "refresh_token",
            refreshToken,
          }),
        })
        .pipe(
          Effect.flatMap((response) =>
            Effect.map(
              response.json,
              (json) =>
                ({
                  status: response.status,
                  // A body that is not a JSON object carries no token.
                  body: typeof json === "object" && json !== null ? json : {},
                }) as {
                  status: number;
                  body: {
                    accessToken?: string;
                    expiresIn?: number;
                    refreshToken?: string;
                    error?: string;
                    error_description?: string;
                  };
                },
            ),
          ),
          Effect.flatMap(({ status, body }) => {
            if (status < 200 || status >= 300 || typeof body.accessToken !== "string") {
              return Effect.fail(
                new Error(
                  `SSO OIDC CreateToken failed (status=${status}${body.error ? `, ${body.error}` : ""}${body.error_description ? `: ${body.error_description}` : ""}).`,
                ),
              );
            }
            // The OIDC default lifetime is one hour.
            const expiresAt = new Date(Date.now() + (body.expiresIn ?? 3600) * 1000);
            return Number.isNaN(expiresAt.getTime())
              ? Effect.fail(
                  new Error(
                    `SSO OIDC CreateToken returned an invalid expiresIn (${String(body.expiresIn)}).`,
                  ),
                )
              : Effect.succeed({ ...body, accessToken: body.accessToken, expiresAt });
          }),
          Effect.result,
        );
      if (refreshed._tag === "Failure") {
        return yield* giveUp(refreshed.failure);
      }

      const { accessToken, expiresAt, refreshToken: newRefreshToken } = refreshed.success;
      const updated: SSOToken = {
        ...ssoToken,
        accessToken,
        expiresAt: expiresAt.toISOString(),
        refreshToken: newRefreshToken ?? refreshToken,
      };
      // Other processes (the AWS CLI, other SDKs) read the same file. A
      // failed write still leaves this process with a valid token. So does a
      // token JSON cannot write: the cache file and the response are not
      // checked member by member, and one can hold a value nested too deep.
      yield* Effect.try({
        try: () => JSON.stringify(updated, null, 2),
        catch: (cause) => cause,
      }).pipe(
        Effect.flatMap((text) => writePrivateFile(ssoTokenFilepath, text)),
        Effect.ignore,
      );
      return accessToken;
    });

    const loadProfileCredentials = Effect.fn(function* (profileName: string) {
      const awsDir = path.join(getHomeDir(), ".aws");
      const cachePath = path.join(awsDir, "sso", "cache");

      const profile = yield* loadProfile(profileName);

      // The region these credentials belong to. An SSO profile always
      // configures one (`sso_region` is required); `region` overrides it when
      // the profile calls a different region than its SSO portal lives in.
      // The environment is the last resort, for a profile carrying neither.
      const region = profile.region ?? profile.sso_region ?? (yield* regionFromEnv);

      // `aws login` keeps its own cache under `~/.aws/login/cache` and
      // renews the session itself, so nothing is cached here.
      if (profile.login_session) {
        const identity = yield* loginCredentialsSource({
          profile: profileName,
          region,
        }).pipe(
          Effect.mapError(
            (cause) =>
              new AwsCredentialProviderError({
                message: cause.message,
                provider: "login",
                cause,
                hints: [`Run \`aws login --profile ${profileName}\`.`],
              }),
          ),
        );
        return fromAwsCredentialIdentity(identity, region);
      }

      // Both SSO formats cache the access token under sha1 of the cache key: the
      // `sso_session` name (modern) or the `sso_start_url` (legacy inline format).
      const ssoCacheKey = profile.sso_session ?? profile.sso_start_url;
      if (ssoCacheKey) {
        // `loadProfile` returns a profile with a cache key only after
        // validating that every required SSO field is present.
        const { sso_account_id, sso_role_name } = profile as SsoProfileConfig;
        const ssoTokenFilepath = path.join(cachePath, `${ssoTokenCacheName(ssoCacheKey)}.json`);
        // The token is one login per session, but the role credentials it
        // mints are per `sso_account_id` + `sso_role_name`. Several profiles
        // normally share one `[sso-session]`, so the credentials file must
        // be keyed on the account and role too -- keyed on the session alone,
        // every profile in the session read whichever account's keys were
        // fetched first (#565).
        const cachedCredsFilePath = path.join(
          cachePath,
          `${ssoRoleCredentialsCacheName(profile)}.credentials.json`,
        );

        // `Effect.try` so a `JSON.parse` throw on an empty/partial file
        // (a brief race window when another process is rewriting the
        // SSO cache) becomes a typed error and is caught below -- without
        // the wrap it surfaces as a fiber defect that blows past
        // `Effect.catch`.
        const cachedCreds = yield* fs.readFileString(cachedCredsFilePath).pipe(
          Effect.flatMap((text) =>
            Effect.try({
              try: (): Partial<CachedSsoRoleCredentials> => JSON.parse(text),
              catch: (cause) => cause,
            }),
          ),
          Effect.catch(() => Effect.succeed(undefined)),
        );

        const isExpired = (expiry: number | string | undefined) => {
          return (
            expiry === undefined || new Date(expiry).getTime() - Date.now() <= EXPIRE_WINDOW_MS
          );
        };

        // A hit must name the account and role being resolved. Files
        // written before the key included them carry neither, so they are
        // never reused for a different account.
        const isCacheHit = (
          creds: Partial<CachedSsoRoleCredentials> | undefined,
        ): creds is CachedSsoRoleCredentials =>
          creds !== undefined &&
          creds !== null &&
          typeof creds.accessKeyId === "string" &&
          typeof creds.secretAccessKey === "string" &&
          typeof creds.expiry === "number" &&
          creds.sso_account_id === profile.sso_account_id &&
          creds.sso_role_name === profile.sso_role_name &&
          !isExpired(creds.expiry);

        if (isCacheHit(cachedCreds)) {
          return {
            accessKeyId: Redacted.make(cachedCreds.accessKeyId),
            secretAccessKey: Redacted.make(cachedCreds.secretAccessKey),
            sessionToken: cachedCreds.sessionToken
              ? Redacted.make(cachedCreds.sessionToken)
              : undefined,
            region,
            expiration: cachedCreds.expiry,
          } satisfies ResolvedCredentials;
        }

        const ssoToken = yield* fs.readFileString(ssoTokenFilepath).pipe(
          // `Effect.try` so a `JSON.parse` throw on an empty/partial
          // token file (a brief race window when another process is
          // refreshing the cache) becomes a typed error and is caught
          // below -- without the wrap it surfaces as a fiber defect.
          Effect.flatMap((text) =>
            Effect.try({
              try: () => JSON.parse(text) as unknown,
              catch: (cause) => cause,
            }),
          ),
          // Valid JSON that is not an object (e.g. `null`) is as unusable
          // as a partial file.
          Effect.flatMap((parsed) =>
            typeof parsed === "object" && parsed !== null
              ? Effect.succeed(parsed as SSOToken)
              : Effect.fail(parsed),
          ),
          Effect.catch(
            () =>
              new InvalidSSOToken({
                message: `The SSO session token associated with profile=${profileName} was not found or is invalid. ${REFRESH_MESSAGE}`,
                sso_session: ssoCacheKey,
              }),
          ),
        );

        const accessToken = isExpired(ssoToken.expiresAt)
          ? yield* refreshSsoToken({
              profileName,
              ssoRegion: profile.sso_region!,
              ssoToken,
              ssoTokenFilepath,
            })
          : ssoToken.accessToken;

        const response = yield* client.get(
          // oxlint-disable-next-line distilled/no-unguarded-throwing-builtin -- `encodeURIComponent` throws on one kind of text only: a string that holds half of an emoji (a "lone surrogate", such as "\ud83d"). The account id and the role name come from the AWS config file, and text read from a file as UTF-8 never holds one: bytes that are no character are read as the replacement character U+FFFD
          `https://portal.sso.${profile.sso_region}.${dnsSuffix(profile.sso_region!)}/federation/credentials?account_id=${encodeURIComponent(profile.sso_account_id!)}&role_name=${encodeURIComponent(profile.sso_role_name!)}`,
          {
            headers: {
              "User-Agent": "alchemy.run",
              "Content-Type": "application/json",
              "x-amz-sso_bearer_token": accessToken,
            },
          },
        );

        const json = yield* response.json;
        // A body that is not a JSON object carries no credentials.
        const body = (typeof json === "object" && json !== null ? json : {}) as {
          roleCredentials?: {
            accessKeyId?: unknown;
            secretAccessKey?: unknown;
            sessionToken?: unknown;
            expiration?: unknown;
          };
          message?: string;
          __type?: string;
        };

        // On non-200 responses (e.g. ForbiddenException when an IAM Identity
        // Center role assignment is in a stale state) the portal returns a
        // body without `roleCredentials`. Surface the real error instead of
        // letting `.accessKeyId` throw `undefined is not an object`.
        if (!body.roleCredentials) {
          return yield* new SsoPortalError({
            message: `AWS SSO portal did not return roleCredentials for profile=${profileName} (account=${profile.sso_account_id} role=${profile.sso_role_name}, status=${response.status}${body.message ? `, ${body.message}` : ""}${body.__type ? `, ${body.__type}` : ""}). ${REFRESH_MESSAGE}`,
            profile: profileName,
            account_id: profile.sso_account_id,
            role_name: profile.sso_role_name,
            status: response.status,
          });
        }
        // Role credentials are three non-empty strings and a time. A
        // response that holds anything else (a corrupted body, a proxy's
        // answer) is no credential: it is neither cached nor used to sign.
        // The AWS SDK for JavaScript refuses it too ("SSO returns an invalid
        // temporary credential").
        const { accessKeyId, secretAccessKey, sessionToken, expiration } = body.roleCredentials;
        const malformed = () =>
          new SsoPortalError({
            message: `AWS SSO portal returned malformed roleCredentials for profile=${profileName} (account=${sso_account_id} role=${sso_role_name}, status=${response.status}).`,
            profile: profileName,
            account_id: sso_account_id,
            role_name: sso_role_name,
            status: response.status,
          });
        if (
          !isText(accessKeyId) ||
          !isText(secretAccessKey) ||
          !isText(sessionToken) ||
          typeof expiration !== "number" ||
          !Number.isFinite(expiration)
        ) {
          return yield* malformed();
        }

        const cached = yield* Effect.try({
          try: () =>
            JSON.stringify({
              accessKeyId,
              secretAccessKey,
              sessionToken,
              expiry: expiration,
              sso_account_id,
              sso_role_name,
            } satisfies CachedSsoRoleCredentials),
          catch: malformed,
        });
        yield* writePrivateFile(cachedCredsFilePath, cached);

        return {
          accessKeyId: Redacted.make(accessKeyId),
          secretAccessKey: Redacted.make(secretAccessKey),
          sessionToken: Redacted.make(sessionToken),
          region,
          expiration,
        } satisfies ResolvedCredentials;
      }

      return yield* new ProfileNotFound({
        message: `Profile ${profileName} not found`,
        profile: profileName,
      });
    });

    return Auth.of({
      loadProfile,
      loadProfileCredentials,
    });
  });
