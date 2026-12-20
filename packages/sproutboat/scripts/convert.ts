#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Sproutboat Cloud API's OpenAPI description → a Smithy JSON
 * model in .generated-specs.
 *
 * Sproutboat publishes ONE OpenAPI 3.1 document, as YAML (mirrored verbatim
 * at `specs/spec-mirror-sproutboat/specs/openapi.yaml`). Its tags split the
 * API into reference pages, not services: every route shares one host, one
 * auth scheme and one error format. So the whole API is one model and one
 * service module, re-exported at the package root (`Sproutboat.getApp`).
 *
 * Every operation declares its non-2xx statuses and the spec has a schema for
 * each refusal, keyed by the stable `reason` code of the error body, so each
 * reason becomes its own error class. 429 is typed per operation too; 401,
 * 500 and 503 stay in the shared status errors.
 *
 * Source, asset and R2 object bodies are bytes, so binary types are on (the
 * converter sends a binary request body as a blob). `GET /v1/builds/{id}/events`
 * (streamBuildEvents) answers `text/event-stream`, so server streaming is on.
 * 502 (`agent-error`) is marked retryable; 504 (`timeout`) is not, because it
 * is only safe to retry when `committed` is `no`.
 * The spec needs no patches.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { parse as parseYaml } from "yaml";

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "sproutboat",
      specPath: "specs/spec-mirror-sproutboat/specs/openapi.yaml",
    },
  ],
  parse: (text) => parseYaml(text),
  options: {
    namespace: "com.sproutboat",
    serviceName: "Sproutboat",
    binaryTypes: true,
    // `GET /v1/builds/{id}/events` (streamBuildEvents) answers `text/event-stream`.
    serverStreaming: true,
    // Sproutboat's error bodies carry a stable code in `reason`.
    errorDiscriminator: "reason",
    errorClassNames: "pascal",
    // Irregular names, keyed by `METHOD path`; the rest are verbNoun.
    operationNames: {
      "POST /v1/sources/missing": "findMissingSources",
      "POST /v1/assets/missing": "findMissingAssets",
    },
    // 429 is typed per operation too: the spec lists several refusals (a build
    // quota, a team queue, a rate limit) and the converter default leaves 429 to
    // the shared status class.
    defaultErrorStatuses: ["401", "500", "503"],
    // 502 is `agent-error` on every operation: "Retry; report it if it
    // persists", so the default retry policy retries it. 504 (`timeout`) is
    // not listed: it says whether a write may have been applied (`committed`),
    // so retrying it is the caller's choice (see README, Retries).
    retryableStatuses: ["502"],
    statusToErrorClass: {
      "400": "BadRequest",
      "403": "Forbidden",
      "404": "NotFound",
      "409": "Conflict",
      "413": "PayloadTooLarge",
      "422": "UnprocessableEntity",
      "429": "TooManyRequests",
    },
  },
});
