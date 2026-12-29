#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Keenable's OpenAPI document into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-keenable/specs/openapi.json  (spec submodule: the
 *         document `api.keenable.ai` serves at `/openapi.json`)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/keenable.json
 *
 * Operations the document marks deprecated are left out: `/v1/monitors`
 * (replaced by `/v2/monitors`), `GET /v1/fetch` (by `POST /v1/fetch`) and
 * `/v1/time_machine/*` (by `/v1/time-machine/*`).
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

/**
 * Search is served by `POST` and `GET` on three routes, and the ids of the
 * other areas are nouns. The `GET` twins take the same parameters in the query
 * string and are named `*ByQueryString`.
 */
const NAMES: Readonly<Record<string, string>> = {
  search_post: "search",
  search_get: "searchByQueryString",
  search_post_public: "searchPublic",
  search_public: "searchPublicByQueryString",
  x402_search_post: "searchX402",
  x402_search: "searchX402ByQueryString",
  x402_select: "selectX402",
  x402_fetch: "fetchPageX402",
  auth_user: "getAuthUser",
  billing: "getBilling",
  usage: "getUsage",
  time_machine_versions_list: "listTimeMachineVersions",
  time_machine_search: "searchTimeMachine",
  time_machine_fetch: "fetchTimeMachine",
  "monitorsV2.create": "createMonitor",
  "monitorsV2.list": "listMonitors",
  "monitorsV2.bulkPatch": "updateMonitors",
  "monitorsV2.bulkDelete": "deleteMonitors",
  "monitorsV2.bulkDeleteByPost": "deleteMonitorsByPost",
  "monitorsV2.get": "getMonitor",
  "monitorsV2.update": "updateMonitor",
  "monitorsV2.delete": "deleteMonitor",
  "monitorsV2.restore": "restoreMonitor",
  "monitorsV2.trigger": "triggerMonitor",
  "monitorsV2.deliveries": "listMonitorDeliveries",
  "monitorsV2.deliveryResults": "listMonitorDeliveryResults",
};

/** A rename whose operationId is gone stops applying; fail so the table is pruned. */
const checkNames = (spec: any): void => {
  const ids = new Set(
    Object.values<any>(spec.paths).flatMap((item) =>
      Object.values<any>(item).map((op) => op?.operationId),
    ),
  );
  const stale = Object.keys(NAMES).filter((id) => !ids.has(id));
  if (stale.length > 0) throw new Error(`NAMES names operations not in the spec: ${stale.join()}`);
};

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "keenable",
      specPath: "specs/spec-mirror-keenable/specs/openapi.json",
      preprocess: checkNames,
    },
  ],
  options: {
    namespace: "com.keenable.api",
    serviceName: "Keenable",
    skipDeprecated: true,
    operationNames: NAMES,
    // `X-Keenable-Title` (keyless calls need it), the session id, the data
    // policy and `Idempotency-Key` are per-call inputs.
    headerParams: true,
    // The x402 settlement receipt of a paid call.
    responseHeaders: ["PAYMENT-RESPONSE"],
    // Triggering a monitor and sending feedback answer `202` with a body.
    successStatuses: ["200", "201", "202", "204"],
    statusToErrorClass: {
      "400": "BadRequest",
      "402": "PaymentRequired",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "413": "PayloadTooLarge",
      "422": "UnprocessableEntity",
      "451": "UnavailableForLegalReasons",
    },
    // `core` covers these on every operation; an undeclared 5xx, Keenable's
    // 529 among them, is `InternalServerError`.
    defaultErrorStatuses: ["401", "429", "500", "502", "503", "504", "529"],
  },
});
