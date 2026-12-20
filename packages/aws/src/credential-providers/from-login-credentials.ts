/**
 * Credentials cached by `aws login`. The CLI writes a token document under
 * `~/.aws/login/cache`, named after the profile's `login_session`, that
 * already contains a set of credentials; when they are close to expiring
 * they are renewed through the signin service's OAuth 2.0 token endpoint.
 *
 * That call is authorised by a DPoP proof (RFC 9449): an ES256 JWT over the
 * request's method and URL, signed with the private key in the cached
 * document. Node only -- the cache is a file and the proof needs
 * `node:crypto`.
 */

import { createHash, createPrivateKey, createPublicKey, randomUUID, sign } from "node:crypto";
import { dirname, join } from "node:path";
import { toBase64Url } from "@distilled.cloud/core/base64";
import { reveal } from "@distilled.cloud/core/redacted";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as Redacted from "effect/Redacted";
import type { AwsCredentialIdentity } from "../credentials-service.ts";
import {
  createLazyProvider,
  Credentials,
  fromAwsCredentialIdentity,
} from "../credentials-service.ts";
import type * as Region from "../region.ts";
import { getHomeDir } from "../util/shared-config.ts";
import { type CredentialSource, CredentialSourceError, env } from "./credential-source.ts";
import { withHttpClient } from "./http-client.ts";
import { nodeFileSystem } from "./node-file-system.ts";
import { getProfileName, loadProfiles, profileRegion } from "./profile.ts";
import { stsRegion } from "./sts.ts";

/** Credentials this close to expiring are renewed rather than returned. */
const REFRESH_THRESHOLD_MS = 5 * 60 * 1000;

const ENV_CACHE_DIRECTORY = "AWS_LOGIN_CACHE_DIRECTORY";

interface LoginAccessToken {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken: string;
  accountId?: string;
  expiresAt: string;
}

interface LoginToken {
  accessToken: LoginAccessToken;
  clientId: string;
  refreshToken: string;
  dpopKey: string;
  tokenType?: string;
  idToken?: string;
}

const homeDirectory = () =>
  Effect.mapError(
    getHomeDir(),
    (cause) => new CredentialSourceError({ message: cause.message, cause, tryNextLink: false }),
  );

/**
 * The cache file for a login session: a sha256 of the session name under
 * `~/.aws/login/cache`, as the CLI writes it.
 */
const tokenFilePath = (loginSession: string): Effect.Effect<string, CredentialSourceError> =>
  Effect.gen(function* () {
    const directory =
      (yield* env(ENV_CACHE_DIRECTORY)) ?? join(yield* homeDirectory(), ".aws", "login", "cache");
    return join(
      directory,
      `${createHash("sha256").update(Buffer.from(loginSession, "utf8")).digest("hex")}.json`,
    );
  });

const invalidToken = (message: string, cause?: unknown) =>
  new CredentialSourceError({
    message: `${message} Please re-authenticate using \`aws login\`.`,
    cause,
    // The cache exists but cannot be used; another source cannot fix that.
    tryNextLink: false,
  });

const isLoginToken = (value: unknown): value is LoginToken => {
  const token = value as LoginToken | null;
  return (
    typeof token === "object" &&
    token !== null &&
    typeof token.clientId === "string" &&
    typeof token.refreshToken === "string" &&
    typeof token.dpopKey === "string" &&
    typeof token.accessToken === "object" &&
    token.accessToken !== null &&
    typeof token.accessToken.accessKeyId === "string" &&
    typeof token.accessToken.secretAccessKey === "string" &&
    typeof token.accessToken.sessionToken === "string" &&
    typeof token.accessToken.expiresAt === "string" &&
    typeof token.accessToken.accountId === "string"
  );
};

const loadToken = (loginSession: string): Effect.Effect<LoginToken, CredentialSourceError> =>
  Effect.flatMap(tokenFilePath(loginSession), (path) =>
    nodeFileSystem.readFileString(path).pipe(
      Effect.mapError((cause) => invalidToken(`Failed to load the login token at ${path}.`, cause)),
      Effect.flatMap((contents) =>
        Effect.try({
          try: () => JSON.parse(contents) as unknown,
          catch: (cause) => invalidToken(`The login token at ${path} is not valid JSON.`, cause),
        }),
      ),
      Effect.flatMap((parsed) =>
        isLoginToken(parsed)
          ? Effect.succeed(parsed)
          : Effect.fail(invalidToken(`The login token at ${path} is missing fields.`)),
      ),
    ),
  );

/**
 * Best effort: the refreshed token stays in use when the cache can't be
 * written. The failure is logged, as the AWS SDK does, because the file may
 * now hold a refresh token that no longer works.
 */
const saveToken = (loginSession: string, token: LoginToken) =>
  Effect.flatMap(tokenFilePath(loginSession), (path) => {
    // Only the owner may read the token: a new folder is 700 and the file 600.
    // `mode` applies only when the write creates the file, so an existing file
    // is tightened first.
    return nodeFileSystem.makeDirectory(dirname(path), { recursive: true, mode: 0o700 }).pipe(
      Effect.andThen(
        nodeFileSystem
          .chmod(path, 0o600)
          .pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.void)),
      ),
      // The cache file and the refresh response are not checked member by
      // member: a token can hold a value JSON cannot write (one nested too deep).
      Effect.andThen(
        Effect.try({ try: () => JSON.stringify(token, null, 2), catch: (cause) => cause }),
      ),
      Effect.flatMap((text) => nodeFileSystem.writeFileString(path, text, { mode: 0o600 })),
      Effect.ignore({
        log: "Warn",
        message: `Could not save the refreshed AWS login token to ${path}`,
      }),
    );
  });

const toCredentials = (token: LoginAccessToken): AwsCredentialIdentity => ({
  accessKeyId: token.accessKeyId,
  secretAccessKey: Redacted.make(token.secretAccessKey),
  ...(token.sessionToken && { sessionToken: Redacted.make(token.sessionToken) }),
  expiration: new Date(token.expiresAt),
  ...(token.accountId && { accountId: token.accountId }),
});

const expiresAt = (token: LoginToken): number => new Date(token.accessToken.expiresAt).getTime();

// ---------------------------------------------------------------------------
// DPoP
// ---------------------------------------------------------------------------

type DpopProof = (method: string, endpoint: string) => string;

/**
 * A signer for the cached key. The key is parsed once, up front, so a
 * malformed one fails before a request is made rather than mid-flight.
 */
const dpopProof = (dpopKey: string): Effect.Effect<DpopProof, CredentialSourceError> =>
  Effect.try({
    try: () => {
      const privateKey = createPrivateKey({
        key: dpopKey,
        format: "pem",
        type: "sec1",
      });
      const publicKey = createPublicKey(privateKey).export({
        format: "der",
        type: "spki",
      });
      // The uncompressed EC point (0x04 || x || y) at the end of the SPKI.
      const point = publicKey.indexOf(0x04, publicKey.length - 66);
      const header = toBase64Url(
        JSON.stringify({
          alg: "ES256",
          typ: "dpop+jwt",
          jwk: {
            kty: "EC",
            crv: "P-256",
            x: toBase64Url(publicKey.subarray(point + 1, point + 33)),
            y: toBase64Url(publicKey.subarray(point + 33, point + 65)),
          },
        }),
      );
      return (method: string, endpoint: string) => {
        const payload = toBase64Url(
          JSON.stringify({
            jti: randomUUID(),
            htm: method,
            htu: endpoint,
            iat: Math.floor(Date.now() / 1000),
          }),
        );
        const message = `${header}.${payload}`;
        // ES256 signatures are DER from `node:crypto` but raw `r || s` in a JWT.
        const der = sign("sha256", Buffer.from(message), privateKey);
        if (der[0] !== 0x30 || der[2] !== 0x02) {
          throw new Error("Invalid DER signature");
        }
        const rLength = der[3];
        let r = der.subarray(4, 4 + rLength);
        if (der[4 + rLength] !== 0x02) {
          throw new Error("Invalid DER signature");
        }
        const sLength = der[5 + rLength];
        let s = der.subarray(6 + rLength, 6 + rLength + sLength);
        r = r[0] === 0x00 ? r.subarray(1) : r;
        s = s[0] === 0x00 ? s.subarray(1) : s;
        const signature = Buffer.concat([
          Buffer.alloc(32 - r.length),
          r,
          Buffer.alloc(32 - s.length),
          s,
        ]);
        return `${message}.${toBase64Url(signature)}`;
      };
    },
    catch: (cause) => invalidToken("Failed to generate a DPoP proof from the login token.", cause),
  });

const withDpop =
  (proof: DpopProof) =>
  <A, E>(
    effect: Effect.Effect<A, E, HttpClient.HttpClient>,
  ): Effect.Effect<A, E, HttpClient.HttpClient> =>
    effect.pipe(
      Effect.updateService(HttpClient.HttpClient, (client) =>
        HttpClient.mapRequestEffect(client, (request) =>
          // Signing the proof can fail (a bad DER signature, a URL that does
          // not parse); the request then fails to encode.
          Effect.try({
            try: () => {
              // The proof covers the method and the URL without its query string.
              const url = new URL(request.url);
              return HttpClientRequest.setHeader(
                request,
                "DPoP",
                proof(request.method, `${url.origin}${url.pathname}`),
              );
            },
            catch: (cause) =>
              new HttpClientError.HttpClientError({
                reason: new HttpClientError.EncodeError({
                  request,
                  cause,
                  description: "could not sign the DPoP proof",
                }),
              }),
          }),
        ),
      ),
    );

// ---------------------------------------------------------------------------
// Refresh
// ---------------------------------------------------------------------------

/** The advice the signin service's `AccessDeniedException` codes map to. */
const accessDeniedMessage = (code: string, message: string): string => {
  switch (code) {
    case "TOKEN_EXPIRED":
      return "Your session has expired. Please reauthenticate.";
    case "USER_CREDENTIALS_CHANGED":
      return "Unable to refresh credentials because of a change in your password. Please reauthenticate with your new password.";
    case "INSUFFICIENT_PERMISSIONS":
      return "Unable to refresh credentials due to insufficient permissions. You may be missing permission for the 'CreateOAuth2Token' action.";
    default:
      return `Failed to refresh the login token: ${message}. Please re-authenticate using \`aws login\`.`;
  }
};

/**
 * Exchange the refresh token for a new set of credentials. The call is
 * authorised by the DPoP proof, but the generated operation still requires
 * a `Credentials` service, so a placeholder identity is supplied; only its
 * region is used.
 */
const refresh = (
  loginSession: string,
  token: LoginToken,
  region: Region.RegionName,
): CredentialSource =>
  Effect.gen(function* () {
    const proof = yield* dpopProof(token.dpopKey);
    const Signin = yield* loadModule(() => import("../services/signin.ts")).pipe(
      Effect.mapError(
        (e) =>
          new CredentialSourceError({
            message: `could not load the Sign-In client: ${e.message}`,
            cause: e,
          }),
      ),
    );
    const refreshed = yield* Signin.createOAuth2Token({
      tokenInput: {
        clientId: token.clientId,
        grantType: "refresh_token",
        refreshToken: Redacted.make(token.refreshToken),
      },
    }).pipe(
      Effect.provideService(
        Credentials,
        Effect.succeed(
          fromAwsCredentialIdentity(
            { accessKeyId: "", secretAccessKey: Redacted.make("") },
            region,
          ),
        ),
      ),
      withDpop(proof),
      withHttpClient,
      Effect.flatMap((response) => {
        // `tokenOutput` is the payload; a body that is not a token response
        // can leave it missing, and the checks below reject that.
        const output = response.tokenOutput ?? response;
        // Lenient response validation passes a malformed body through as read.
        const accessToken = output.accessToken as Partial<typeof output.accessToken> | undefined;
        const expiry = new Date(Date.now() + (output.expiresIn || 900) * 1000);
        // The secret members arrive as Redacted.
        const secretAccessKey = accessToken?.secretAccessKey && reveal(accessToken.secretAccessKey);
        const sessionToken = accessToken?.sessionToken && reveal(accessToken.sessionToken);
        if (
          typeof accessToken?.accessKeyId !== "string" ||
          typeof secretAccessKey !== "string" ||
          typeof sessionToken !== "string" ||
          Number.isNaN(expiry.getTime())
        ) {
          return Effect.fail(
            invalidToken("The signin service returned a malformed token response."),
          );
        }
        const updated: LoginToken = {
          ...token,
          accessToken: {
            ...token.accessToken,
            accessKeyId: accessToken.accessKeyId,
            secretAccessKey,
            sessionToken,
            expiresAt: expiry.toISOString(),
          },
          refreshToken: reveal(output.refreshToken),
        };
        return Effect.succeed(updated);
      }),
      Effect.catch((cause) =>
        cause._tag === "AccessDeniedException"
          ? Effect.fail(
              new CredentialSourceError({
                message: accessDeniedMessage("error" in cause ? cause.error : "", cause.message),
                cause,
                tryNextLink: false,
              }),
            )
          : // A token that has not expired yet outlives a failed refresh.
            expiresAt(token) > Date.now()
            ? Effect.succeed(undefined)
            : Effect.fail(
                cause._tag === "AWS::CredentialSourceError"
                  ? cause
                  : invalidToken(
                      `Failed to refresh the login token: ${cause._tag}${cause.message ? `: ${cause.message}` : ""}.`,
                      cause,
                    ),
              ),
      ),
    );
    if (refreshed === undefined) {
      return toCredentials(token.accessToken);
    }
    yield* saveToken(loginSession, refreshed);
    return toCredentials(refreshed.accessToken);
  });

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export interface FromLoginCredentialsOptions {
  readonly profile?: string;
  /**
   * Region the signin service is called in. Defaults to the profile's
   * `region`, else the environment, else `us-east-1`.
   */
  readonly region?: string;
}

/**
 * Credentials from the token `aws login` cached for the profile's
 * `login_session`, renewed through the signin service when they are within
 * five minutes of expiring.
 */
export const loginCredentialsSource = (
  options: FromLoginCredentialsOptions = {},
): CredentialSource =>
  Effect.gen(function* () {
    const profileName = yield* getProfileName(options.profile);
    const profiles = yield* loadProfiles();
    const profile = profiles[profileName];
    const loginSession = profile?.login_session;
    if (!loginSession) {
      return yield* new CredentialSourceError({
        message: `Profile ${profileName} does not contain login_session.`,
      });
    }
    const token = yield* loadToken(loginSession);
    if (expiresAt(token) - Date.now() > REFRESH_THRESHOLD_MS) {
      return toCredentials(token.accessToken);
    }
    const region = yield* stsRegion(options.region ?? profile.region);
    return yield* refresh(loginSession, token, region);
  });

const hints = ["Run `aws login` for the profile, and check that it has a login_session."];

/** The token `aws login` cached for the profile's `login_session`. */
export const fromLoginCredentials = (options: FromLoginCredentialsOptions = {}) =>
  createLazyProvider(
    loginCredentialsSource(options),
    "login",
    hints,
    profileRegion(options.region, options.profile),
  );
