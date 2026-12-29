/**
 * Boat's agent sign-in (https://boat.dev/auth.md, the WorkOS agent
 * registration protocol). The public OpenAPI document covers `/api/v1` only;
 * patches/agentSignIn.json adds these endpoints under `/api/boat`, and the
 * helpers here call the generated operations without an API key.
 *
 *   1. {@link registerAgent} with the user's email starts a claim: a page
 *      for the user's browser and a 6-digit code.
 *   2. The user opens the page, signs in to Boat (GitHub, Google or an email
 *      code) and types the code.
 *   3. {@link pollClaim} answers `authorization_pending` until then, then
 *      the account's API key (`boat_...`) and an identity assertion.
 *   4. {@link exchangeAssertion} mints a fresh key from the assertion when
 *      the key expires, revoking the previous one.
 */

import { lenient } from "@distilled.cloud/core/response-validation";
import { loadModule } from "@distilled.cloud/core/sdk-error";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Redacted from "effect/Redacted";
import { Credentials } from "./credentials.ts";
import * as Retry from "./retry.ts";
import type { CreateAgentTokenResponse } from "./services/boat.ts";

/** The origin Boat's sign-in endpoints live on. */
export const DEFAULT_ORIGIN = "https://boat.dev";

/** A sign-in request Boat refused, or answered with an unexpected body. */
export class BoatLoginError extends Data.TaggedError("BoatLoginError")<{
  readonly message: string;
  /** Boat's OAuth error code (`invalid_grant`, `expired_token`, ...). */
  readonly code?: string;
  readonly status?: number;
  readonly cause?: unknown;
}> {}

/** A started claim. */
export interface Claim {
  /** Poll {@link pollClaim} with this. */
  readonly claimToken: Redacted.Redacted<string>;
  /** Open this page in the user's browser. */
  readonly verificationUri: string;
  /** The code the user types on that page after signing in. */
  readonly userCode: string;
  /** Seconds between polls. */
  readonly interval: number;
  /** Seconds the code stays valid. */
  readonly expiresIn: number | undefined;
}

/** An issued Boat API key. */
export interface IssuedKey {
  readonly apiKey: Redacted.Redacted<string>;
  /** Mints the next key with {@link exchangeAssertion}. */
  readonly identityAssertion: Redacted.Redacted<string> | undefined;
  /** Seconds the key stays valid, when Boat says. */
  readonly expiresIn: number | undefined;
  readonly scope: string | undefined;
}

/** One poll of a claim: still waiting (with the interval to wait), or a key. */
export type ClaimPoll =
  | { readonly _tag: "Pending"; readonly interval: number }
  | { readonly _tag: "Issued"; readonly key: IssuedKey };

/** Boat's OAuth error code (`invalid_grant`, ...) from a refused call's body. */
const codeOf = (cause: unknown): string | undefined => {
  const body =
    typeof cause === "object" && cause !== null && "body" in cause ? cause.body : undefined;
  const code =
    typeof body === "object" && body !== null && "error" in body ? body.error : undefined;
  return typeof code === "string" ? code : undefined;
};

const descriptionOf = (cause: unknown): string | undefined => {
  const body =
    typeof cause === "object" && cause !== null && "body" in cause ? cause.body : undefined;
  const text =
    typeof body === "object" && body !== null && "error_description" in body
      ? body.error_description
      : undefined;
  return typeof text === "string" ? text : undefined;
};

/**
 * Run one sign-in operation against `origin`, with no API key, and turn a
 * failure into a {@link BoatLoginError} carrying Boat's error code.
 */
const send = <A, E>(
  what: string,
  origin: string,
  call: (
    ops: typeof import("./login-operations.ts"),
  ) => Effect.Effect<A, E, Credentials | HttpClient.HttpClient>,
): Effect.Effect<A, BoatLoginError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    let status: number | undefined;
    const client = HttpClient.tap(yield* HttpClient.HttpClient, (response) =>
      Effect.sync(() => {
        status = response.status;
      }),
    );
    return yield* loadModule(() => import("./login-operations.ts")).pipe(
      Effect.flatMap((ops) => call(ops)),
      Effect.provideService(
        Credentials,
        Effect.succeed({ apiKey: Redacted.make(""), apiBaseUrl: `${origin}/api/v1` }),
      ),
      Effect.provideService(HttpClient.HttpClient, client),
      // Sign-in calls are sent once, as before: an assertion exchange revokes
      // the previous key, so a retry after a lost answer would mint twice.
      Retry.none,
      // The response's shape is checked here, not by the caller's mode.
      Effect.provide(lenient),
      Effect.mapError((cause) => {
        const code = codeOf(cause);
        const description = descriptionOf(cause);
        const reason =
          description ?? code ?? (status !== undefined ? `failed (${status})` : undefined);
        return new BoatLoginError({
          message: `Boat ${what}: ${reason ?? (cause instanceof Error ? cause.message : String(cause))}`,
          code,
          status,
          cause,
        });
      }),
    );
  });

const issued = (body: CreateAgentTokenResponse): IssuedKey => ({
  apiKey: body.access_token,
  identityAssertion: body.identity_assertion,
  expiresIn: body.expires_in,
  scope: body.scope,
});

/**
 * Register this client for the account with `email` and start the claim.
 * The user then signs in on `verificationUri` and types `userCode`.
 */
export const registerAgent = Effect.fn("Boat.registerAgent")(function* (input: {
  readonly email: string;
  readonly origin?: string;
}) {
  const origin = input.origin ?? DEFAULT_ORIGIN;
  const body = yield* send("sign-in", origin, (ops) =>
    ops.createAgentIdentity({ type: "service_auth", login_hint: input.email }),
  );
  const claim = body.claim;
  if (claim === undefined) {
    return yield* new BoatLoginError({ message: "Boat sign-in: no claim in the response" });
  }
  return {
    claimToken: body.claim_token,
    verificationUri: claim.verification_uri,
    userCode: claim.user_code,
    interval: claim.interval ?? 5,
    expiresIn: claim.expires_in,
  } satisfies Claim;
});

/**
 * Get a fresh code for a claim whose code lapsed (`expired_token`). The
 * claim token stays the same.
 */
export const refreshClaim = Effect.fn("Boat.refreshClaim")(function* (input: {
  readonly claimToken: Redacted.Redacted<string>;
  readonly email: string;
  readonly origin?: string;
}) {
  const origin = input.origin ?? DEFAULT_ORIGIN;
  const body = yield* send("sign-in", origin, (ops) =>
    ops.createAgentIdentityClaim({ claim_token: input.claimToken, email: input.email }),
  );
  const claim = body.claim_attempt;
  return {
    claimToken: input.claimToken,
    verificationUri: claim.verification_uri,
    userCode: claim.user_code,
    interval: claim.interval ?? 5,
    expiresIn: claim.expires_in,
  } satisfies Claim;
});

/** Poll a claim once. `slow_down` comes back as `Pending` with a longer interval. */
export const pollClaim = Effect.fn("Boat.pollClaim")(function* (input: {
  readonly claimToken: Redacted.Redacted<string>;
  readonly interval: number;
  readonly origin?: string;
}) {
  return yield* send("sign-in", input.origin ?? DEFAULT_ORIGIN, (ops) =>
    ops.createAgentToken({
      grant_type: "urn:workos:agent-auth:grant-type:claim",
      claim_token: input.claimToken,
    }),
  ).pipe(
    Effect.map((body): ClaimPoll => ({ _tag: "Issued", key: issued(body) })),
    Effect.catchIf(
      (error) => error.code === "authorization_pending" || error.code === "slow_down",
      (error) =>
        Effect.succeed<ClaimPoll>({
          _tag: "Pending",
          interval: error.code === "slow_down" ? input.interval + 5 : input.interval,
        }),
    ),
  );
});

/** Mint a new API key from an identity assertion; the previous key is revoked. */
export const exchangeAssertion = Effect.fn("Boat.exchangeAssertion")(function* (input: {
  readonly identityAssertion: Redacted.Redacted<string>;
  readonly origin?: string;
}) {
  const origin = input.origin ?? DEFAULT_ORIGIN;
  const body = yield* send("key refresh", origin, (ops) =>
    ops.createAgentToken({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: input.identityAssertion,
      resource: `${origin}/api/v1/`,
    }),
  );
  return issued(body);
});
