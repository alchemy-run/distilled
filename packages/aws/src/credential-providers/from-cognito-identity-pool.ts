/**
 * Credentials for an Amazon Cognito identity pool, which mints the identity
 * id before exchanging it for credentials.
 */

import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Effect from "effect/Effect";
import { createLazyProvider, regionFromEnv } from "../credentials-service.ts";
import { Endpoint } from "../endpoint.ts";
import type { RegionName } from "../region.ts";
import {
  cognitoFailure,
  cognitoRegion,
  getCredentialsForIdentity,
  type Logins,
  regionFromId,
  resolveLogins,
} from "./cognito-identity.ts";
import { type CredentialSource, CredentialSourceError } from "./credential-source.ts";
import { withDefaultRegion, withHttpClient } from "./http-client.ts";

/**
 * Where the identity id minted for a pool is kept between resolutions.
 * `localStorage` when the runtime has it (as the SDK does in the browser),
 * else a map for the life of the process.
 */
export interface IdentityIdCache {
  readonly get: (key: string) => Effect.Effect<string | undefined>;
  readonly set: (key: string, value: string) => Effect.Effect<void>;
  readonly remove: (key: string) => Effect.Effect<void>;
}

const memoryStore = /*@__PURE__*/ new Map<string, string>();

/** `localStorage` where the runtime has a usable one; Node does not. */
const storage = (): Storage | undefined => {
  try {
    return (globalThis as { localStorage?: Storage }).localStorage;
  } catch {
    // Accessing it can throw, e.g. a browser with storage disabled.
    return undefined;
  }
};

/**
 * `f` on `localStorage`, or `undefined` without one. A call that throws
 * (quota exceeded, storage disabled) counts as no storage too: a failed read
 * is a cache miss and a failed write or remove is skipped.
 */
const withStorage = <A>(f: (storage: Storage) => A): A | undefined => {
  const store = storage();
  if (store === undefined) return undefined;
  try {
    return f(store);
  } catch {
    return undefined;
  }
};

export const defaultIdentityIdCache: IdentityIdCache = {
  get: (key) =>
    Effect.sync(
      () => withStorage((store) => store.getItem(key)) ?? memoryStore.get(key) ?? undefined,
    ),
  set: (key, value) =>
    Effect.sync(() => {
      memoryStore.set(key, value);
      withStorage((store) => store.setItem(key, value));
    }),
  remove: (key) =>
    Effect.sync(() => {
      memoryStore.delete(key);
      withStorage((store) => store.removeItem(key));
    }),
};

export interface FromCognitoIdentityPoolOptions {
  readonly identityPoolId: string;
  readonly logins?: Logins;
  readonly customRoleArn?: string;
  /** The account that owns the pool, for `GetId`. */
  readonly accountId?: string;
  /**
   * Distinguishes cached identity ids for several users of one pool.
   * Defaults to `ANONYMOUS` when there are no logins, as the SDK does.
   */
  readonly userIdentifier?: string;
  readonly cache?: IdentityIdCache;
  /** Region to call Cognito in; defaults to the pool id's prefix. */
  readonly region?: string;
}

/** Cognito's answer for an identity id this caller can't use. */
const rejectsIdentity = (error: CredentialSourceError): boolean => {
  const tag = (error.cause as { readonly _tag?: unknown } | undefined)?._tag;
  return tag === "ResourceNotFoundException" || tag === "NotAuthorizedException";
};

/**
 * Credentials for an identity pool: `GetId` for the identity id, then
 * `GetCredentialsForIdentity`. The identity id is cached, and a cached id
 * the pool no longer knows is discarded and re-fetched once.
 */
export const cognitoIdentityPoolSource = (
  options: FromCognitoIdentityPoolOptions,
): CredentialSource =>
  Effect.gen(function* () {
    const region = yield* cognitoRegion(options.region, options.identityPoolId);
    const cache = options.cache ?? defaultIdentityIdCache;
    const userIdentifier = options.userIdentifier ?? (options.logins ? undefined : "ANONYMOUS");
    const cacheKey = userIdentifier
      ? `aws:cognito-identity-ids:${options.identityPoolId}:${userIdentifier}`
      : undefined;

    const getId = Effect.gen(function* () {
      const Cognito = yield* loadModule(() => import("../services/cognito-identity.ts")).pipe(
        Effect.mapError(
          (e) =>
            new CredentialSourceError({
              message: `could not load the Cognito Identity client: ${e.message}`,
              cause: e,
            }),
        ),
      );
      const logins = yield* resolveLogins(options.logins);
      const response = yield* Cognito.getId({
        IdentityPoolId: options.identityPoolId,
        ...(options.accountId && { AccountId: options.accountId }),
        ...(logins && { Logins: logins }),
      }).pipe(
        withDefaultRegion(region),
        Effect.provideService(Endpoint, Effect.succeed(undefined)),
        withHttpClient,
        Effect.mapError(cognitoFailure),
      );
      if (!response.IdentityId) {
        return yield* new CredentialSourceError({
          message: `Cognito Identity returned no identity id for pool ${options.identityPoolId}.`,
          tryNextLink: false,
        });
      }
      if (cacheKey) yield* cache.set(cacheKey, response.IdentityId);
      return response.IdentityId;
    });

    const cached = cacheKey ? yield* cache.get(cacheKey) : undefined;
    if (cached) {
      const credentials = yield* getCredentialsForIdentity(cached, region, options).pipe(
        Effect.catch((error) =>
          rejectsIdentity(error) ? Effect.succeed(undefined) : Effect.fail(error),
        ),
      );
      if (credentials) return credentials;
      // The pool no longer knows the cached id (it was deleted, or belongs
      // to another pool): forget it and mint a new one. Any other failure
      // (throttling, a network error) keeps the id and fails this call.
      if (cacheKey) yield* cache.remove(cacheKey);
    }
    const identityId = yield* getId;
    return yield* getCredentialsForIdentity(identityId, region, options);
  });

const hints = [
  "Check the identity pool id and that its unauthenticated (or logins) role is configured.",
];

/** Credentials for a Cognito identity pool, minting the identity id first. */
export const fromCognitoIdentityPool = (options: FromCognitoIdentityPoolOptions) => {
  const region = options.region ?? regionFromId(options.identityPoolId);
  return createLazyProvider(
    cognitoIdentityPoolSource(options),
    "cognito-identity-pool",
    hints,
    region === undefined ? regionFromEnv : Effect.succeed(region as RegionName),
  );
};
