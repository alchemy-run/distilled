#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Radar REST API reference → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-radar/specs/_manifest.json  (+ the pages under
 *         specs/api/ beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/radar.json
 *
 * Radar publishes no OpenAPI document. The spec mirror saves the Markdown
 * twin of every reference page, and `docs-to-openapi.ts` reads them into one
 * OpenAPI document (see that file for how each page is read); the shared
 * OpenAPI → Smithy conversion takes it from there. Where the reference is
 * wrong or incomplete, the fix is a patch in patches/.
 *
 * Lists page by a datetime cursor: each response says to pass the
 * `updatedAt` (or `createdAt`) of the last item as `updatedBefore` (or
 * `createdBefore`). Those operations are stamped with core's keyset
 * pagination: the key is a member of the page's last item.
 */

import * as path from "node:path";
import { readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-radar/specs/_manifest.json";
const modelPath = path.join(root, ".generated-specs", "radar.json");

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "radar",
      specPath: MANIFEST,
      // The manifest only lists the pages; the document is read from them.
      preprocess: () => {
        for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);
        return docs.spec;
      },
    },
  ],
  // The finalizeConvert below applies the patches, after the pagination stamp.
  patchesDir: false,
  finalize: false,
  options: {
    namespace: "io.radar",
    serviceName: "Radar",
    // No per-operation status errors: the pages describe each failure in
    // prose, and every status maps through the service's classes
    // (`RadarServiceErrors`).
    statusToErrorClass: {},
    // `Create a fraud label` answers `202 Accepted` with `meta`.
    successStatuses: ["200", "201", "202", "204"],
    // Static maps and satellite tiles are images, vector tiles protobuf.
    binaryTypes: true,
    // Autocomplete's `sessionToken` groups the requests of one address
    // entry for billing; it is no secret.
    notSecretNouns: ["token"],
    // The names come from each operation's title on its page
    // (`Get a geofence` → `getGeofence`); keep them as written.
    operationNaming: "as-is",
    // Titles that name a resource and not an action, and the second
    // endpoint of an operation whose page lists two (by `:id`, and by
    // `:tag/:externalId`). The `:id` endpoint keeps the title's name.
    operationNames: {
      "GET /maps/styles/{style}": "getMapStyle",
      "GET /maps/data/v1.json": "getVectorTileJson",
      "GET /maps/tiles/v1/{z}/{x}/{y}.pbf": "getVectorTile",
      "GET /maps/satellite/v1/{z}/{x}/{y}": "getSatelliteTile",
      "GET /maps/static": "getStaticMap",
      "GET /v1/route/distance": "getDistance",
      "GET /v1/route/matrix": "getMatrix",
      "POST /v1/route/match": "matchRoute",
      "GET /v1/route/directions": "getDirections",
      "POST /v1/search/autocomplete/select": "selectAutocompleteResult",
      "POST /v1/trips": "createTrip",
      "POST /v1/users/refresh": "sendRemoteTrackRequests",
      "PUT /v1/beacons/{id}": "upsertBeacon",
      "PUT /v1/beacons/{tag}/{externalId}": "upsertBeaconByExternalId",
      "GET /v1/geofences/{tag}/{externalId}": "getGeofenceByExternalId",
      "PUT /v1/geofences/{id}": "upsertGeofence",
      "PUT /v1/geofences/{tag}/{externalId}": "upsertGeofenceByExternalId",
      "DELETE /v1/geofences/{tag}/{externalId}": "deleteGeofenceByExternalId",
      "GET /v1/geofences/{id}/users": "getUsersInGeofence",
      "GET /v1/geofences/{tag}/{externalId}/users": "getUsersInGeofenceByExternalId",
    },
  },
});

const model = readModel(modelPath) as { shapes: Record<string, any> };
for (const keyset of docs.pagination) {
  const op = Object.values<any>(model.shapes).find(
    (shape) =>
      shape.type === "operation" &&
      shape.traits?.["smithy.api#http"]?.method === keyset.method &&
      shape.traits?.["smithy.api#http"]?.uri === keyset.path,
  );
  if (!op) throw new Error(`pagination: no operation ${keyset.method} ${keyset.path}`);
  op.traits = {
    ...op.traits,
    "smithy.api#paginated": {
      mode: "keyset",
      inputToken: keyset.inputToken,
      outputToken: keyset.outputToken,
      items: keyset.items,
      ...(keyset.pageSize ? { pageSize: keyset.pageSize } : {}),
    },
  };
}
writeModel(modelPath, model);

await finalizeConvert({
  root,
  operationNaming: "as-is",
  // One model: its patches are patches/*.json.
  patchesFor: () => "",
  include: (resource) => resource === "radar",
});
