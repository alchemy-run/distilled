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

clearModels(outDir);

let written = 0;
let totalOps = 0;
let totalPaginated = 0;
for (const slug of [...tagBuckets.keys()].sort()) {
  const paths = tagBuckets.get(slug)!;
  const subSpec = { ...fullSpec, paths };
  const model = convertOpenApiToSmithy(subSpec, {
    deferNaming: true,
    namespace: `dev.braintrust.${slug}`,
    serviceName: toPascal(slug),
    skipDeprecated: true,
    operationNames: {
      "POST /v1/proxy/auto": "proxyAuto",
      "POST /v1/proxy/chat/completions": "proxyChatCompletions",
      "POST /v1/proxy/completions": "proxyCompletions",
      "POST /v1/proxy/embeddings": "proxyEmbeddings",
      "POST /v1/proxy/credentials": "proxyCredentials",
      "POST /v1/proxy/{path+}": "proxyPath",
    },
  });

  // Mark secret fields that don't match default name heuristics as smithy.api#sensitive
  const SENSITIVE_MEMBERS: Record<string, readonly string[]> = {
    CreateEnvVarRequest: ["value"],
    UpdateEnvVarRequest: ["value"],
    PutEnvVarRequest: ["value"],
    CreateServiceTokenOutput: ["key"],
    CreateIngestKeyResponse: ["url"],
    ProxycredentialsResponse: ["key"],
  };
  for (const [shapeName, members] of Object.entries(SENSITIVE_MEMBERS)) {
    const shape = model.shapes[`dev.braintrust.${slug}#${shapeName}`];
    if (!shape || shape.type !== "structure") continue;
    for (const memberName of members) {
      const m = shape.members?.[memberName];
      if (m) {
        m.traits = { ...m.traits, "smithy.api#sensitive": {} };
      }
    }
  }

  // The upstream OpenAPI spec omits requestBody schemas on Proxy endpoints;
  // add an open `body` payload member so callers can pass model/messages/prompt/input.
  if (slug === "proxy") {
    for (const reqName of [
      "ProxyautoRequest",
      "ProxychatCompletionsRequest",
      "ProxycompletionsRequest",
      "ProxyembeddingsRequest",
    ]) {
      const shape = model.shapes[`dev.braintrust.proxy#${reqName}`];
      if (shape && shape.type === "structure") {
        shape.members = {
          ...shape.members,
          body: {
            target: "smithy.api#Document",
            traits: {
              "smithy.api#httpPayload": {},
              "smithy.api#documentation":
                "JSON request payload forwarded to the Braintrust AI Proxy",
            },
          },
        };
      }
    }
  }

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

await finalizeConvert({ root: rootDir });
