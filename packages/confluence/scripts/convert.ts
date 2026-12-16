#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Confluence Cloud REST API v2's OpenAPI description → a
 * Smithy JSON model in .generated-specs.
 *
 * Atlassian publishes ONE OpenAPI 3 document for the Confluence Cloud REST
 * API v2 (mirrored at `specs/spec-mirror-confluence/specs/openapi.json`). Its
 * tags split the API into reference pages, not services: every route shares
 * one host, one auth scheme and one error format. So the whole API is one
 * model and one service module, re-exported at the package root
 * (`Confluence.getPageById`).
 *
 * Operations the spec marks `deprecated` are left out.
 *
 * Operations the spec marks `x-experimental: true` are marked
 * `smithy.api#unstable`, so generate writes them to
 * `src/unstable-services/confluence.ts`
 * (`@distilled.cloud/confluence/unstable/confluence`).
 *
 * Pagination is a patch in `patches/`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";

/** Atlassian's experimental flag: not generally available. */
const isExperimental = (op: Record<string, any>): boolean => op["x-experimental"] === true;

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "confluence",
      specPath: "specs/spec-mirror-confluence/specs/openapi.json",
    },
  ],
  options: {
    namespace: "com.atlassian.confluence",
    serviceName: "Confluence",
    skipDeprecated: true,
    unstableOperation: isExperimental,
  },
});
