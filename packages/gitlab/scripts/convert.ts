#!/usr/bin/env -S node --conditions=bun
/**
 * convert — GitLab's OpenAPI 3 description → Smithy JSON models in
 * .generated-specs, one per tag.
 *
 * Input:  specs/spec-mirror-gitlab/specs/openapi_v3.yaml  (spec mirror of
 *         `doc/api/openapi/openapi_v3.yaml` in gitlab-org/gitlab)
 *         patches/<tag>/*.json  (RFC-6902 patches to the Smithy models)
 * Output: .generated-specs/<tag>.json
 *
 * GitLab publishes ONE ~5.6 MB OpenAPI 3.0 document, generated from its
 * Grape API, covering ~1,970 operations across ~170 tags. Every route shares
 * one host, one auth scheme and one error format, but one module of 1,970
 * operations is too large to load for one call, so each operation goes to
 * the module of its primary (first) tag (`Merge requests` →
 * `@distilled.cloud/gitlab/merge_requests`).
 *
 * Operation ids are mechanical route names (`getApiV4ProjectsIdIssues`);
 * the shared converter reads them as routes and names each operation
 * verbNoun (`listProjectIssues`).
 *
 * List operations page through the `Link` response header
 * (https://docs.gitlab.com/api/rest/#pagination-link-header): every GET that
 * takes `page` and `per_page` and returns a bare array is stamped with core's
 * link pagination.
 *
 * `scripts/generate.ts` compiles the patched models.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { parse } from "yaml";

const rootDir = path.resolve(import.meta.dirname, "..");
const specPath = resolveSpecPath(rootDir, "specs/spec-mirror-gitlab/specs/openapi_v3.yaml");
const outDir = path.join(rootDir, ".generated-specs");

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

/** Tag → module name: `Packages: Conan` → `packages_conan`, `To-dos` → `to_dos`. */
const toSlug = (tag: string): string =>
  tag
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();

const toPascal = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("");

// ---- 1. Read the full spec -------------------------------------------------
const fullSpec: any = parse(fs.readFileSync(specPath, "utf-8"), { maxAliasCount: -1 });

const deref = (node: any): any =>
  typeof node?.$ref === "string"
    ? deref(
        node.$ref
          .slice(2)
          .split("/")
          .reduce((at: any, key: string) => at[key], fullSpec),
      )
    : node;

const isFile = (schema: any): boolean => {
  const def = deref(schema);
  return def !== undefined && (def.format === "binary" || isFile(def.items));
};

/**
 * A body offered as both JSON and multipart keeps only multipart when
 * multipart has a file part. The shared converter prefers JSON, and GitLab's
 * JSON form leaves the file (`avatar`) out.
 */
const preferFileUploads = (op: any): void => {
  const content = deref(op.requestBody)?.content;
  const multipart = deref(content?.["multipart/form-data"]?.schema);
  if (!content?.["application/json"] || !multipart) return;
  if (Object.values<any>(multipart.properties ?? {}).some(isFile)) {
    delete content["application/json"];
  }
};

// ---- 2. Bucket operations by primary tag -----------------------------------
const tagBuckets = new Map<string, Record<string, Record<string, unknown>>>();
for (const [route, pathItem] of Object.entries<Record<string, any>>(fullSpec.paths)) {
  for (const method of HTTP_METHODS) {
    const op = pathItem[method];
    if (!op) continue;
    preferFileUploads(op);
    const tag: string = Array.isArray(op.tags) && op.tags.length > 0 ? op.tags[0] : "misc";
    const slug = toSlug(tag) || "misc";
    if (!tagBuckets.has(slug)) tagBuckets.set(slug, {});
    const bucket = tagBuckets.get(slug)!;
    // Carry any path-level parameters into the slice.
    bucket[route] ??= pathItem.parameters ? { parameters: pathItem.parameters } : {};
    bucket[route]![method] = op;
  }
}

// ---- 3. Link pagination -----------------------------------------------------
const query = (member: any): string | undefined => member?.traits?.["smithy.api#httpQuery"];

/**
 * Stamp `Link`-header pagination on every GET that takes `page` and
 * `per_page` and returns one list (a bare array body).
 */
const stampPagination = (model: { shapes: Record<string, any> }) => {
  for (const op of Object.values<any>(model.shapes)) {
    if (op.type !== "operation" || op.traits?.["smithy.api#http"]?.method !== "GET") continue;
    const input = Object.values<any>(model.shapes[op.input?.target]?.members ?? {});
    if (!input.some((m) => query(m) === "page") || !input.some((m) => query(m) === "per_page")) {
      continue;
    }
    const output = Object.entries<any>(model.shapes[op.output?.target]?.members ?? {});
    const lists = output.filter(([, m]) => model.shapes[m.target]?.type === "list");
    if (lists.length !== 1 || output.length !== 1) continue;
    op.traits = {
      ...op.traits,
      "smithy.api#paginated": {
        mode: "link",
        inputToken: "page",
        pageSize: "per_page",
        items: lists[0]![0],
      },
    };
  }
};

// ---- 4. Convert each bucket ------------------------------------------------
clearModels(outDir);

let written = 0;
let totalOps = 0;
for (const slug of [...tagBuckets.keys()].sort()) {
  const model = convertOpenApiToSmithy(
    { ...fullSpec, paths: tagBuckets.get(slug)! },
    {
      deferNaming: true,
      namespace: `com.gitlab.${slug}`,
      // Prefixed, so a tag never takes the name of one of its own schemas
      // (`Projects` service vs a `Projects` component).
      serviceName: `GitLab${toPascal(slug)}`,
      skipDeprecated: true,
      // No per-operation status errors: the spec lists only bare statuses
      // with no body schema, and every status maps through core's shared
      // classes (`GitLabServiceErrors`).
      statusToErrorClass: {},
      // `Symbolchecksum` on the NuGet symbol file downloads.
      headerParams: true,
      // File uploads (`format: binary`) are multipart file parts.
      binaryTypes: true,
      // Async operations (imports, exports, housekeeping, mirror updates)
      // answer 202 with a body.
      successStatuses: ["200", "201", "202", "204"],
    },
  );
  const opCount = Object.values(model.shapes).filter((s: any) => s.type === "operation").length;
  if (opCount === 0) continue; // all-deprecated tag
  stampPagination(model);
  writeModel(path.join(outDir, `${slug}.json`), model);
  written++;
  totalOps += opCount;
}

console.log(`✅ ${written} Smithy models (${totalOps} operations) → ${outDir}`);

await finalizeConvert({ root: rootDir });
