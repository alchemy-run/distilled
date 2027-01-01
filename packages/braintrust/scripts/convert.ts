#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Braintrust's OpenAPI 3.1 description → Smithy JSON models in
 * .generated-specs.
 *
 * Braintrust publishes ONE OpenAPI 3.1 document (`openapi/spec.json`) covering
 * ~162 operations across 30 tags; we emit one Smithy model — one service
 * module — per tag.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import {
  pathToVerbNoun,
  RENAME_METADATA_KEY,
  type OperationIdContext,
} from "@distilled.cloud/dev/codegen/rewrite-operation-ids";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const rootDir = path.resolve(import.meta.dirname, "..");
const specPath = resolveSpecPath(rootDir, "specs/spec-mirror-braintrust/specs/openapi.json");
const outDir = path.join(rootDir, ".generated-specs");

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

const toSlug = (tag: string): string =>
  tag
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();

const toPascal = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("");

if (!fs.existsSync(specPath)) {
  throw new Error(`${specPath} not found — run \`pnpm specs:local braintrust\` first`);
}
const fullSpec = JSON.parse(fs.readFileSync(specPath, "utf-8"));

const resolveParam = (p: any): any => {
  if (p && typeof p.$ref === "string" && p.$ref.startsWith("#/components/parameters/")) {
    const key = p.$ref.slice("#/components/parameters/".length);
    return fullSpec.components?.parameters?.[key] ?? p;
  }
  return p;
};

const resolveSchema = (s: any): any => {
  if (s && typeof s.$ref === "string" && s.$ref.startsWith("#/components/schemas/")) {
    const key = s.$ref.slice("#/components/schemas/".length);
    return fullSpec.components?.schemas?.[key] ?? s;
  }
  return s;
};

/** Resolve any local `$ref` (schemas, request bodies, parameters). */
const deref = (node: any): any => {
  let n = node;
  while (typeof n?.$ref === "string" && n.$ref.startsWith("#/")) {
    n = n.$ref
      .slice(2)
      .split("/")
      .reduce((o: any, k: string) => o?.[k], fullSpec);
  }
  return n;
};

const jsonSchema = (content: any): any => deref(content?.["application/json"]?.schema);
const hasArray = (schema: any, member: string): boolean =>
  deref(schema?.properties?.[member])?.type === "array";

const isParam = (seg: string): boolean => seg.startsWith("{");
/** A greedy label (`{path+}`) is a path suffix, not a member id. */
const greedyLabel = (seg: string): string | undefined => /^\{([^}]+)\+\}$/.exec(seg)?.[1];

/** Pluralise the last word of a PascalCase noun (`ApiKey` → `ApiKeys`). */
const plural = (noun: string): string =>
  noun.endsWith("s") ? noun : /[^aeiou]y$/.test(noun) ? `${noun.slice(0, -1)}ies` : `${noun}s`;

/** A collection-level action segment: one with a verb in it (`batch_update`, `list_org`). */
const ACTION_VERBS = new Set(["list", "get", "create", "update", "delete"]);
const actionVerb = (seg: string): string | undefined => {
  const tokens = seg.split("_");
  if (tokens.length < 2 || !tokens.some((t) => ACTION_VERBS.has(t))) return undefined;
  const [first, ...rest] = tokens;
  return first! + toPascal(rest.join("_"));
};

/**
 * Name an operation from its route. Braintrust's operationIds restate the
 * method and path (`getProject` lists projects, `getProjectId` gets one), so
 * the route, not the id, picks the words. Built on {@link pathToVerbNoun}
 * (`POST /v1/project` → `createProject`), with the route shapes it does not
 * know:
 *
 *   GET    /v1/x               → listXs         (the 200 is `{ objects }` or an array)
 *   PUT    /v1/x[/…]           → replaceX       (every Braintrust PUT is "Create or replace")
 *   DELETE /v1/x               → findAndDeleteX (deletes the one the body matches)
 *   *      /v1/x/<verb_noun>   → <verb><Noun>Xs (`batch_update` → batchUpdateAcls)
 *   GET    /v1/x/{id}/<action> → <action>X      (`summarize` → summarizeExperiment)
 *   *      /v1/x/{id}/<action> on events → <action>XEvents, getXEvents for the GET
 *   POST   /v1/x/{path+}       → createXByPath  (the label forwards a sub-path; it names no member)
 *   POST   /v1/<verb>          → <verb><Tag>    (the route names no resource)
 *
 * The verbs are the official SDK's (`list`, `replace`, `findAndDelete`,
 * `summarize`).
 */
const routeName = (ctx: OperationIdContext): string => {
  const op = fullSpec.paths[ctx.path][ctx.method];
  const method = ctx.method.toLowerCase();
  const segments = ctx.path.split("/").filter(Boolean);
  const greedy = segments.map(greedyLabel).find((label) => label !== undefined);
  const routedSegments = segments.filter((s) => greedyLabel(s) === undefined);
  const routed = `/${routedSegments.join("/")}`;
  const response = jsonSchema(op.responses?.["200"]?.content);
  const body = jsonSchema(deref(op.requestBody)?.content);
  const returnsCollection = response?.type === "array" || hasArray(response, "objects");
  const base = pathToVerbNoun({ path: routed, method: ctx.method }, { returnsCollection });

  const literals = routedSegments.filter((s) => s !== "v1" && !isParam(s));
  const resource = literals[0];
  const memberAction = routedSegments.some(isParam) && !isParam(routedSegments.at(-1)!);

  const verb = literals.length === 2 ? actionVerb(literals[1]!) : undefined;
  if (verb !== undefined && resource !== undefined) return verb + plural(toPascal(resource));

  if (memberAction && resource !== undefined) {
    const action = literals.slice(1);
    const noun = pathToVerbNoun({ path: `/${resource}/{id}`, method: "get" }).slice("get".length);
    if (hasArray(body, "events") || hasArray(response, "events")) {
      return `${method === "get" ? "get" : action[0]}${noun}Events`;
    }
    if (method === "get") return action[0] + noun;
    return base;
  }

  if (greedy !== undefined) return `${base}By${toPascal(greedy)}`;
  const atCollection = !isParam(segments.at(-1)!);
  // `pathToVerbNoun` says `get` for a route that ends in a parameter.
  const noun = base.replace(/^[a-z]+/, "");
  if (method === "get" && returnsCollection) return `list${plural(noun)}`;
  if (method === "put") return `replace${noun}`;
  if (method === "delete" && atCollection) return `findAndDelete${noun}`;
  if (/^[a-z]+$/.test(base) && literals.length === 1) {
    return base + toPascal(toSlug(String(op.tags?.[0] ?? "")));
  }
  return base;
};

const words = (name: string): string[] => name.split(/(?=[A-Z])/).map((word) => word.toLowerCase());

const sameVerbAndWords = (a: string, b: string): boolean => {
  const [wa, wb] = [words(a), words(b)];
  return wa[0] === wb[0] && wa.sort().join(" ") === wb.sort().join(" ");
};

// A route can't tell a qualifier from a sub-resource (`/x/effective`), so an
// operationId with exactly the route name's words, led by the same verb, keeps its order.
const operationName = (operationId: string, ctx: OperationIdContext): string => {
  const name = routeName(ctx);
  return sameVerbAndWords(name, operationId) ? operationId : name;
};

// Bucket paths by primary tag.
const tagBuckets = new Map<string, Record<string, Record<string, unknown>>>();
for (const [pathTemplate, pathItem] of Object.entries<Record<string, unknown>>(fullSpec.paths)) {
  for (const method of HTTP_METHODS) {
    const op = (pathItem as Record<string, any>)[method];
    if (!op) continue;
    const rawTag: string | undefined =
      Array.isArray(op.tags) && op.tags.length > 0 ? op.tags[0] : undefined;
    const slug = toSlug(rawTag ?? "other") || "other";
    if (!tagBuckets.has(slug)) tagBuckets.set(slug, {});
    const bucketPaths = tagBuckets.get(slug)!;
    if (!bucketPaths[pathTemplate]) {
      const pathParams = (pathItem as Record<string, any>).parameters;
      bucketPaths[pathTemplate] = pathParams ? { parameters: pathParams } : {};
    }
    (bucketPaths[pathTemplate] as Record<string, unknown>)[method] = op;
  }
}

const paginationFor = (method: string, op: any): Record<string, string> | undefined => {
  const params = (op.parameters ?? []).map(resolveParam);
  const resSchema = resolveSchema(op.responses?.["200"]?.content?.["application/json"]?.schema);
  const resProps = resSchema?.properties;
  if (!resProps || typeof resProps !== "object") return undefined;

  // 1. Keyset pagination on list endpoints (`starting_after` + `objects[]`).
  const hasStartingAfter = params.some(
    (p: any) => p?.in === "query" && p?.name === "starting_after",
  );
  if (hasStartingAfter && resProps.objects?.type === "array") {
    return {
      mode: "keyset",
      inputToken: "starting_after",
      outputToken: "id",
      items: "objects",
      pageSize: "limit",
    };
  }

  // 2. Cursor pagination on POST fetch endpoints (`cursor` in body + `events[]` + `cursor` out).
  if (method === "post") {
    const reqSchema = resolveSchema(op.requestBody?.content?.["application/json"]?.schema);
    if (
      reqSchema?.properties?.cursor &&
      resProps.events?.type === "array" &&
      resProps.cursor !== undefined
    ) {
      return {
        mode: "cursor",
        inputToken: "cursor",
        outputToken: "cursor",
        items: "events",
        pageSize: "limit",
      };
    }
  }

  return undefined;
};

/**
 * Write `patches/<slug>/operation-names.patch.json`: the ops that turn the
 * spec's names into {@link operationName}'s. The renames are spec fixes like
 * any other, so they live in patches and count on the patch statistics.
 */
const writeNamePatch = (slug: string, model: any, renamed: any): void => {
  const from: Record<string, string> = (model.metadata[RENAME_METADATA_KEY] ??= {});
  const to: Record<string, string> = renamed.metadata?.[RENAME_METADATA_KEY] ?? {};
  const pointer = (id: string) => `/metadata/${RENAME_METADATA_KEY}/${id}`;
  const patches = [
    ...Object.keys(from)
      .filter((id) => !(id in to))
      .map((id) => ({ op: "remove", path: pointer(id) })),
    ...Object.keys(to)
      .filter((id) => from[id] !== to[id])
      .map((id) => ({ op: id in from ? "replace" : "add", path: pointer(id), value: to[id] })),
  ];
  const file = path.join(rootDir, "patches", slug, "operation-names.patch.json");
  if (patches.length === 0) {
    fs.rmSync(file, { force: true });
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `${JSON.stringify(
      {
        description:
          "Generated by scripts/convert.ts; do not edit. Braintrust's operationIds restate the method and path, so `getProject` lists projects and `getProjectByProjectId` gets one. These renames copy the method names of Braintrust's official TypeScript SDK (braintrustdata/braintrust-api-js): list, create, update, replace, delete, findAndDelete and batchUpdate, named from the route. That SDK calls a single read `retrieve`; these keep distilled's `get`.",
        patches,
      },
      null,
      2,
    )}\n`,
  );
};

clearModels(outDir);

let written = 0;
let totalOps = 0;
let totalPaginated = 0;
for (const slug of [...tagBuckets.keys()].sort()) {
  const paths = tagBuckets.get(slug)!;
  const subSpec = { ...fullSpec, paths };
  const options = {
    deferNaming: true,
    namespace: `dev.braintrust.${slug}`,
    serviceName: toPascal(slug),
    skipDeprecated: true,
  } as const;
  const model = convertOpenApiToSmithy(subSpec, options);
  writeNamePatch(
    slug,
    model,
    convertOpenApiToSmithy(subSpec, { ...options, operationNames: operationName }),
  );

  const operations = Object.entries<any>(model.shapes).filter(([, s]) => s.type === "operation");
  if (operations.length === 0) continue;

  const byRoute = new Map<string, Record<string, string>>();
  for (const [pathTemplate, pathItem] of Object.entries<any>(paths)) {
    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (!op) continue;
      const trait = paginationFor(method, op);
      if (trait) byRoute.set(`${method.toUpperCase()} ${pathTemplate}`, trait);
    }
  }
  let paginated = 0;
  for (const [, shape] of operations) {
    const http = shape.traits?.["smithy.api#http"];
    if (!http) continue;
    const trait = byRoute.get(`${http.method} ${http.uri}`);
    if (!trait) continue;
    shape.traits["smithy.api#paginated"] = trait;
    paginated++;
  }

  writeModel(path.join(outDir, `${slug}.json`), model);
  written++;
  totalOps += operations.length;
  totalPaginated += paginated;
}

console.log(
  `✅ ${written} Smithy models (${totalOps} operations, ${totalPaginated} paginated) → ${outDir}`,
);

await finalizeConvert({
  root: rootDir,
  operationNaming: "as-is",
});
