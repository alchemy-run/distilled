#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Gusto's OpenAPI documents into a Smithy 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-gusto/specs/{embedded-payroll,app-integrations}.json
 *         (spec submodule); both carry the same component schemas
 * Output: .generated-specs/gusto.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is Gusto's pipeline
 * config. `scripts/generate.ts` compiles the model into src/services.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const root = path.resolve(import.meta.dirname, "..");
const SPECS = "specs/spec-mirror-gusto/specs";

/** Add the paths of another mirrored document; a path item `spec` already has wins. */
const addPaths = (spec: any, file: string): void => {
  const other = JSON.parse(fs.readFileSync(resolveSpecPath(root, `${SPECS}/${file}`), "utf8"));
  for (const [template, item] of Object.entries<any>(other.paths)) {
    spec.paths[template] = { ...item, ...spec.paths[template] };
  }
  spec.paths = Object.fromEntries(
    Object.entries(spec.paths).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
};

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

/**
 * Gusto declares `X-Gusto-API-Version` on every operation. GustoProtocol
 * sends the pin from credentials, so the header is dropped before
 * conversion rather than becoming a per-call input.
 */
const PROTOCOL_HEADERS = new Set(["X-Gusto-API-Version", "Authorization"]);

const dropProtocolHeaders = (spec: any): void => {
  const isProtocolHeader = (p: unknown): boolean =>
    !!p &&
    typeof p === "object" &&
    (p as { in?: unknown; name?: unknown }).in === "header" &&
    typeof (p as { name?: unknown }).name === "string" &&
    PROTOCOL_HEADERS.has((p as { name: string }).name);

  const filterList = (params: unknown): unknown =>
    Array.isArray(params) ? params.filter((p) => !isProtocolHeader(p)) : params;

  if (spec.components?.parameters) {
    for (const [key, p] of Object.entries(spec.components.parameters)) {
      if (isProtocolHeader(p)) delete spec.components.parameters[key];
    }
  }

  for (const pathItem of Object.values<any>(spec.paths ?? {})) {
    if (!pathItem || typeof pathItem !== "object") continue;
    if (Array.isArray(pathItem.parameters)) {
      pathItem.parameters = filterList(pathItem.parameters);
    }
    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (!op || typeof op !== "object") continue;
      if (Array.isArray(op.parameters)) {
        op.parameters = filterList(op.parameters);
      }
    }
  }
};

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "gusto",
      specPath: `${SPECS}/embedded-payroll.json`,
      preprocess: (spec) => {
        addPaths(spec, "app-integrations.json");
        dropProtocolHeaders(spec);
      },
    },
  ],
  options: {
    namespace: "com.gusto.api",
    serviceName: "Gusto",
    skipDeprecated: true,
  },
});
