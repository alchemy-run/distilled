/**
 * Auth0Protocol -- hand-written.
 *
 * Auth0's Management API speaks plain bearer-authenticated JSON REST (no
 * response envelope), so the whole protocol is one `restProtocol` call
 * from `core/protocol-rest`:
 *
 *   request:  credentials -> `Authorization: Bearer <token>` + base URL
 *             (`https://{domain}/api/v2`), resolved from the calling fiber
 *             on every request
 *
 *   response: 2xx JSON is the payload (sensitive members delivered as
 *             `Redacted`); non-2xx `{ statusCode?, error?, errorCode?,
 *             message }` bodies map to the operation's typed error classes
 *             by status, then the shared HTTP-status classes, then
 *             {@link UnknownAuth0Error}.
 */

import { ConfigError } from "@distilled.cloud/core/errors";
import type { ErrorOf } from "@distilled.cloud/core/protocol";
import {
  restProtocol,
  type RestErrorInfo,
  type RestParseErrorInfo,
  unknownErrorProps,
} from "@distilled.cloud/core/protocol-rest";
import * as Effect from "effect/Effect";
import type * as HttpClient from "effect/http/HttpClient";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { Credentials, TokenBaseUrl, tenantRootForDomain } from "./credentials.ts";
import {
  UnknownAuth0Error,
  Auth0ParseError,
  type Auth0ServiceError,
  type TokenRequestFailed,
} from "./errors.ts";

/**
 * What every generated Auth0 operation fails with besides its own errors: the
 * service's errors, the protocol's, and what resolving the credentials fails
 * with. Generated service files annotate operations with
 * `API.OperationMethod<I, O, Auth0OpError, Auth0OpContext>` explicitly so the
 * compiler never infers these back out of the schema generics.
 */
export type Auth0OpError =
  | Auth0ServiceError
  | ErrorOf<typeof Auth0Protocol | typeof Auth0PublicProtocol>;

/** Context (requirements) shared by every generated Auth0 operation. */
export type Auth0OpContext = Credentials | HttpClient.HttpClient;

/** Context of the Authentication API token operation, which sends no credentials. */
export type Auth0PublicOpContext = HttpClient.HttpClient;

const failures = {
  unknownError: (info: RestErrorInfo) => new UnknownAuth0Error(unknownErrorProps(info)),
  parseError: ({ body, cause }: RestParseErrorInfo) => new Auth0ParseError({ body, cause }),
};

export const Auth0Protocol = /*@__PURE__*/ restProtocol({
  // The Credentials service holds an effect -- resolving it here (per
  // request, on the calling fiber) picks up context-provided credentials.
  credentials: /*@__PURE__*/ Effect.flatten(Credentials),
  baseUrl: (creds) => creds.apiBaseUrl,
  headers: (creds) => ({
    Authorization: `Bearer ${Redacted.value(creds.token)}`,
  }),
  // Auth0's error body is `{ statusCode?, error?, errorCode?, message }` --
  // the factory's default lenient envelope covers it.
  ...failures,
});

const publicBaseUrl: Effect.Effect<string, ConfigError | TokenRequestFailed> =
  /*@__PURE__*/ Effect.flatMap(TokenBaseUrl, (fromLayer) =>
    fromLayer !== undefined
      ? Effect.succeed(fromLayer)
      : Effect.flatMap(
          Effect.serviceOption(Credentials),
          (creds): Effect.Effect<string, ConfigError | TokenRequestFailed> =>
            Option.isSome(creds)
              ? Effect.map(creds.value, (config) => tenantRootForDomain(config.domain))
              : Effect.fail(
                  new ConfigError({
                    message:
                      "postOauthToken needs the tenant domain: provide Auth0 Credentials or TokenBaseUrl",
                  }),
                ),
        ),
  );

/**
 * The Authentication API token endpoint at the tenant root
 * (`https://{domain}`), which reads the client ID and secret from the body.
 */
export const Auth0PublicProtocol = /*@__PURE__*/ restProtocol({
  credentials: publicBaseUrl,
  baseUrl: (tenantRoot) => tenantRoot,
  headers: () => ({}),
  ...failures,
});
