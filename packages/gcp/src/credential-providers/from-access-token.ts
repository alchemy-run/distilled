/**
 * An access token minted outside the SDK, e.g. with
 * `gcloud auth print-access-token`.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { Credentials } from "../credentials-service.ts";

/** Convenience layer from a redacted access token (+ optional project id). */
export const fromAccessToken = (config: {
  readonly accessToken: Redacted.Redacted<string>;
  readonly project?: string | undefined;
  readonly region?: string | undefined;
}): Layer.Layer<Credentials> =>
  Layer.succeed(
    Credentials,
    Effect.succeed({
      accessToken: config.accessToken,
      project: config.project,
      region: config.region,
    }),
  );

/**
 * Unauthenticated credentials layer for OAuth 2.0 token routes
 * (`oauth2_v2.exchangeAuthorizationCode`, `oauth2_v2.revokeToken`) called
 * before a bearer token exists.
 */
export const anonymous = (): Layer.Layer<Credentials> =>
  Layer.succeed(Credentials, Effect.succeed({ accessToken: Redacted.make("") }));
