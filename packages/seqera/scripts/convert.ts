#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- Seqera Platform's OpenAPI description → Smithy JSON models in
 * .generated-specs, one per tag.
 *
 * Input:  specs/spec-mirror-seqera/specs/seqera-api-latest.yml  (spec mirror
 *         of https://cloud.seqera.io/openapi/seqera-api-latest.yml)
 *         patches/<tag>/*.json  (RFC-6902 patches to the Smithy models)
 * Output: .generated-specs/<tag>.json
 *
 * Seqera publishes ONE OpenAPI 3.0 document. Every operation has an
 * `operationId` and exactly one tag, and goes to the module of that tag
 * (`compute-envs` → `@distilled.cloud/seqera/compute_envs`).
 *
 * PAGINATION. Lists take `max` and `offset` and answer `{ <collection>: [...],
 * totalSize }`, the collection named after the resource; a few page by token
 * (`pageToken` or `nextPageToken` in, `nextPageToken` out). {@link stampPagination} marks both.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { parse } from "yaml";

const rootDir = path.resolve(import.meta.dirname, "..");
const specPath = resolveSpecPath(rootDir, "specs/spec-mirror-seqera/specs/seqera-api-latest.yml");
const outDir = path.join(rootDir, ".generated-specs");

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

/** Tag → module name: `compute-envs` → `compute_envs`. */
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

const fullSpec: any = parse(fs.readFileSync(specPath, "utf-8"), { maxAliasCount: -1 });

// ---- Discriminated bases -----------------------------------------------------
/**
 * Leave each discriminated hierarchy to the shared converter's
 * `unionizeDiscriminators`, which reads a base with a `discriminator.mapping`
 * and subtypes that extend it.
 *
 * Seqera's document describes a hierarchy twice: the base (`ComputeConfig`,
 * `SecurityKeys`) also lists the subtypes in a `oneOf`, and each subtype is
 * `allOf: [base, ...]`. Read literally that is a cycle, and every subtype gets
 * the members of all the others. So, for a base whose mapped subtypes extend
 * it:
 *
 *   - its `oneOf` goes; the mapping names the same subtypes;
 *   - a mapped subtype that extends another mapped one (`EksComputeConfig`
 *     extends `K8sComputeConfig`) takes that one's `allOf` entries, so both
 *     stay cases of the union.
 */
const untangleDiscriminators = (schemas: Record<string, any>) => {
  const nameOf = (ref: unknown): string | undefined =>
    typeof ref === "string" ? ref.split("/").pop() : undefined;
  const parents = (name: string): string[] =>
    (schemas[name]?.allOf ?? []).flatMap((entry: any) => nameOf(entry.$ref) ?? []);
  const extendsBase = (name: string, base: string): boolean =>
    parents(name).some((parent) => parent === base || extendsBase(parent, base));

  for (const [base, schema] of Object.entries(schemas)) {
    if (!Array.isArray(schema.oneOf) || schema.discriminator?.mapping === undefined) continue;
    const mapped = new Set(Object.values(schema.discriminator.mapping).map(nameOf));
    if (![...mapped].every((name) => name !== undefined && extendsBase(name, base))) continue;
    delete schema.oneOf;

    const ownEntries = (name: string): any[] =>
      schemas[name].allOf.flatMap((entry: any) => {
        const parent = nameOf(entry.$ref);
        return parent !== undefined && mapped.has(parent) ? ownEntries(parent) : [entry];
      });
    const flattened = [...mapped].map((name) => [name!, ownEntries(name!)] as const);
    for (const [name, allOf] of flattened) schemas[name].allOf = allOf;
  }
};
untangleDiscriminators(fullSpec.components.schemas);

// ---- Bucket operations by tag ------------------------------------------------
const tagBuckets = new Map<string, Record<string, Record<string, unknown>>>();
for (const [route, pathItem] of Object.entries<Record<string, any>>(fullSpec.paths)) {
  for (const method of HTTP_METHODS) {
    const op = pathItem[method];
    if (!op) continue;
    const slug = toSlug(op.tags?.[0] ?? "") || "misc";
    if (!tagBuckets.has(slug)) tagBuckets.set(slug, {});
    const bucket = tagBuckets.get(slug)!;
    // Carry any path-level parameters into the slice.
    bucket[route] ??= pathItem.parameters ? { parameters: pathItem.parameters } : {};
    bucket[route]![method] = op;
  }
}

// ---- Pagination --------------------------------------------------------------
/** Token pages: request member → response member. */
const PAGE_TOKENS = {
  nextPageToken: "nextPageToken",
  pageToken: "nextPageToken",
  page_token: "next_page_token",
} as const;

/**
 * Stamp `smithy.api#paginated` on every GET that takes `offset` or a page
 * token and answers exactly one list. Offset pages end at the total, or at
 * an empty or short page where the response has no total.
 */
const stampPagination = (model: { shapes: Record<string, any> }) => {
  for (const op of Object.values<any>(model.shapes)) {
    if (op.type !== "operation" || op.traits?.["smithy.api#http"]?.method !== "GET") continue;
    const input = model.shapes[op.input?.target]?.members ?? {};
    const output = model.shapes[op.output?.target]?.members ?? {};
    const lists = Object.entries<any>(output).filter(
      ([, m]) => model.shapes[m.target]?.type === "list",
    );
    const token = Object.entries(PAGE_TOKENS).find(([i, o]) => i in input && o in output);
    if (lists.length !== 1 || (!("offset" in input) && token === undefined)) continue;
    const pageSize = ["max", "pageSize", "page_size"].find((name) => name in input);
    op.traits = {
      ...op.traits,
      "smithy.api#paginated": {
        inputToken: token?.[0] ?? "offset",
        // For an offset list, the collection's size and not a token.
        outputToken: token?.[1] ?? ["totalSize", "total"].find((name) => name in output),
        items: lists[0]![0],
        ...(pageSize ? { pageSize } : {}),
      },
    };
  }
};

// ---- Convert each bucket -----------------------------------------------------
clearModels(outDir);

let written = 0;
let totalOps = 0;
for (const slug of [...tagBuckets.keys()].sort()) {
  const model = convertOpenApiToSmithy(
    { ...fullSpec, paths: tagBuckets.get(slug)! },
    {
      deferNaming: true,
      namespace: `io.seqera.${slug}`,
      // Prefixed, so a tag never takes the name of one of its own schemas.
      serviceName: `Seqera${toPascal(slug)}`,
      skipDeprecated: true,
      // Avatars, datasets, logs and CSV exports are `format: binary`.
      binaryTypes: true,
      // Some operations answer 202 with a body.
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
