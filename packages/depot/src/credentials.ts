import * as Config from "@distilled.cloud/core/config";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";

export const DEFAULT_API_BASE_URL = "https://api.depot.dev";

export interface DepotCredentials {
  readonly token: Redacted.Redacted<string>;
  readonly organizationId?: string;
}

export class Credentials extends Context.Service<Credentials, Effect.Effect<DepotCredentials>>()(
  "DepotCredentials",
) {}

export const fromToken = (token: Redacted.Redacted<string>, organizationId?: string) =>
  Layer.succeed(Credentials, Effect.succeed({ token, organizationId }));

export const CredentialsFromEnv = Layer.effect(
  Credentials,
  Config.all({
    token: Config.Redacted("DEPOT_TOKEN"),
    organizationId: Config.String("DEPOT_ORG_ID").pipe(Config.option),
  }).pipe(
    Effect.map(({ token, organizationId }) =>
      Effect.succeed({ token, organizationId: Option.getOrUndefined(organizationId) }),
    ),
  ),
);
