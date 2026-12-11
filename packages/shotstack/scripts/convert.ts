#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Shotstack's bundled OpenAPI 3.0 document into Smithy 2.0 JSON
 * models in .generated-specs, one per API service.
 *
 * Input:  specs/spec-mirror-shotstack/specs/openapi.json
 *         patches/<service>/*.json  (RFC-6902 patches to the Smithy models)
 * Output: .generated-specs/{edit,serve,ingest}.json
 *
 * Shotstack's bundled OpenAPI document groups every operation under one of
 * three tags — `Edit`, `Serve`, and `Ingest` — each backed by its own API base
 * path (`/edit/{version}`, `/serve/{version}`, `/ingest/{version}`). Each tag
 * becomes one service module (`@distilled.cloud/shotstack/{edit,serve,ingest}`).
 * An operation with an unknown or missing tag fails conversion rather than
 * silently dropping operations.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

const SPEC_PATH = "specs/spec-mirror-shotstack/specs/openapi.json";

const METHODS = ["get", "put", "post", "patch", "delete"] as const;

const SERVICES = {
  Edit: { name: "edit", serviceName: "ShotstackEdit" },
  Serve: { name: "serve", serviceName: "ShotstackServe" },
  Ingest: { name: "ingest", serviceName: "ShotstackIngest" },
} as const;

type TagName = keyof typeof SERVICES;

const selectTag =
  (targetTag: TagName) =>
  (spec: any): void => {
    for (const [route, item] of Object.entries<any>(spec.paths ?? {})) {
      for (const method of METHODS) {
        const op = item?.[method];
        if (op === undefined) continue;
        const tag = op.tags?.[0];
        if (typeof tag !== "string" || !(tag in SERVICES)) {
          throw new Error(
            `${method.toUpperCase()} ${route}: unknown or missing tag ${JSON.stringify(tag)}`,
          );
        }
        if (tag !== targetTag) delete item[method];
      }
      if (!METHODS.some((m) => item?.[m] !== undefined)) delete spec.paths[route];
    }
  };

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: (Object.entries(SERVICES) as [TagName, (typeof SERVICES)[TagName]][]).map(
    ([tag, { name, serviceName }]) => ({
      name,
      specPath: SPEC_PATH,
      preprocess: selectTag(tag),
      options: {
        namespace: `com.shotstack.${name}`,
        serviceName,
      },
    }),
  ),
  patchesDir: "patches",
  options: {
    namespace: "com.shotstack",
    serviceName: "Shotstack",
    skipDeprecated: true,
    // `POST /generate` takes an optional `Idempotency-Key` request header.
    headerParams: true,
    // Converter defaults plus 402 (`POST /generate` returns 402 when an account
    // has insufficient generation credits, which no core status class models).
    statusToErrorClass: {
      400: "BadRequest",
      402: "PaymentRequired",
      403: "Forbidden",
      404: "NotFound",
      409: "Conflict",
      422: "UnprocessableEntity",
    },
  },
});
