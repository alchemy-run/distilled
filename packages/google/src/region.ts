/**
 * The default GCP region, and how requests pick a regional endpoint.
 *
 * GCP regions differ from AWS regions: most APIs are served from one
 * global host, and a resource's location is part of its name
 * (`projects/p/locations/us-east1/...`). The region is therefore the
 * DEFAULT location callers use when they create or list regional
 * resources; it never changes which host a request goes to.
 *
 * Credentials carry a region (`Credentials` `region`, e.g. from a
 * profile) and {@link Region} is the OVERRIDE on top -- an
 * optional service generated operations do not list in their
 * requirements. {@link current} reads the override, then the
 * credentials' region.
 *
 * Hosts are chosen per request by {@link RegionalEndpoints}:
 *
 * - `"required"` (default): send a request to the regional host of the
 *   location in its resource name only where the global host rejects
 *   regional resources (Vertex AI, Apigee, Dialogflow, Discovery Engine,
 *   Parameter Manager, Secret Manager).
 * - `"prefer"`: send every request whose resource name has a location
 *   to that location's regional host whenever Google publishes one -- the
 *   data-residency mode (TLS terminates in the region).
 * - `"never"`: always use the global host.
 */

import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import { Credentials, type CredentialsError } from "./credentials-service.ts";
import { REGIONAL_ENDPOINTS } from "./regional-endpoints.ts";

/** A GCP region (`us-central1`) or multi-region (`us`, `eu`). */
export type RegionName = string;

export class Region
  extends /*@__PURE__*/ Context.Service<Region, Effect.Effect<RegionName | undefined>>()(
    "GCP::Region",
  ) {}

/*
 * There is deliberately no environment source: Google's SDKs have no
 * default-region variable (the location is part of each resource name),
 * and GCP runtimes learn their region from the metadata server.
 */

/** Default region for a scope, e.g. `Region.of("europe-west1")`. */
export const of = (region: RegionName) => Layer.succeed(Region, Effect.succeed(region));

/**
 * The default region: the {@link Region} override, else the credentials'
 * region, else `undefined`.
 */
export const current: Effect.Effect<RegionName | undefined, CredentialsError> =
  /*@__PURE__*/ Effect.gen(function* () {
    const override = yield* Effect.serviceOption(Region);
    if (Option.isSome(override)) {
      const region = yield* override.value;
      if (region !== undefined) return region;
    }
    const credentials = yield* Effect.serviceOption(Credentials);
    if (Option.isNone(credentials)) return undefined;
    return (yield* credentials.value).region;
  });

export type RegionalEndpointMode = "required" | "prefer" | "never";

export class RegionalEndpoints
  extends /*@__PURE__*/ Context.Service<RegionalEndpoints, RegionalEndpointMode>()(
    "GCP::RegionalEndpoints",
  ) {}

/** Route requests to regional hosts, e.g. `RegionalEndpoints.of("prefer")`. */
export const regionalEndpoints = (mode: RegionalEndpointMode) =>
  Layer.succeed(RegionalEndpoints, mode);

/**
 * Services whose global host rejects regional resources, so a request for
 * `projects/p/locations/{region}/...` must go to the regional host.
 */
const REGION_REQUIRED = /*@__PURE__*/ new Set([
  "https://aiplatform.googleapis.com/",
  "https://apigee.googleapis.com/",
  "https://dialogflow.googleapis.com/",
  "https://discoveryengine.googleapis.com/",
  "https://parametermanager.googleapis.com/",
  "https://secretmanager.googleapis.com/",
]);

const LOCATION = /(?:^|\/)locations\/([a-z0-9-]+)(?:\/|$)/;

/**
 * The host for one request: the regional host of the location in its path
 * when `mode` calls for it and Google publishes one, else `baseUrl`.
 */
export const endpointFor = (baseUrl: string, uri: string, mode: RegionalEndpointMode): string => {
  if (mode === "never") return baseUrl;
  if (mode === "required" && !REGION_REQUIRED.has(baseUrl)) return baseUrl;
  const location = LOCATION.exec(uri)?.[1];
  if (location === undefined || location === "global" || location === "-") {
    return baseUrl;
  }
  const hosts = REGIONAL_ENDPOINTS[baseUrl];
  const host = hosts?.find((entry) => entry.locations.includes(location));
  return host ? host.template.replace("{location}", location) : baseUrl;
};
