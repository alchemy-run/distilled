/**
 * Credentials for an IAM Identity Center (SSO) profile.
 */

import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Auth } from "../auth.ts";
import { createCachedCredentialsEffect, Credentials } from "../credentials-service.ts";

/**
 * Create a lazy, cached SSO credentials provider.
 * SSO credential resolution is deferred until the Effect is run,
 * and credentials are cached until they expire.
 */
export const fromSSO = (profileName: string = "default") => {
  // One cache per layer value, outside `Layer.effect`, so every build of the
  // layer shares it. Each build supplies its own `Auth`.
  const cached = createCachedCredentialsEffect(
    // The resolved credentials carry the profile's own region -- see
    // `loadProfileCredentials` in auth.ts.
    Auth.use((auth) => auth.loadProfileCredentials(profileName)),
    { provider: "sso" },
  );
  return Layer.effect(
    Credentials,
    Effect.map(Effect.context<Auth>(), (context) => Effect.provide(cached, context)),
  );
};
