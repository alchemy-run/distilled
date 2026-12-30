#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Graph API node specs of Meta's Business SDKs into three
 * Smithy 2.0 JSON models: facebook, instagram and ads.
 *
 * Input:  specs/spec-mirror-meta-business/specs/api_specs/  (spec submodule,
 *         mirrored from https://github.com/facebook/facebook-business-sdk-codegen)
 *         patches/graph/*.json  (RFC-6902 patches to the converted Smithy
 *                          model, under the upstream shape ids:
 *                          `pnpm patches:names meta`)
 * Output: .generated-specs/graph/{facebook,instagram,ads}.json
 *
 * The specs are converted and patched as one model, then split: every
 * operation carries {@link MODULE_TRAIT}, set from its node (`./modules.ts`)
 * or by the patch that adds it.
 *
 * Meta describes the Graph API as nodes (`specs/Campaign.json`): a node has
 * `fields` (what reading it returns) and `apis`, each a method on the node
 * itself (no `endpoint`) or on one of its edges (`endpoint: "ads"`), with
 * its params and the node type it returns. Meta's Business SDKs are
 * generated from these files, and this script reads them the way those SDKs
 * call the API (facebook-nodejs-business-sdk):
 *
 *   node GET       GET    /{campaign_id}        → the node            getCampaign
 *   node POST      POST   /{campaign_id}        → { success }         updateCampaign
 *   node DELETE    DELETE /{campaign_id}        → { success }         deleteCampaign
 *   edge GET       GET    /{campaign_id}/ads    → { data, paging }    listCampaignAds
 *   edge POST      POST   /{campaign_id}/ads    → the returned node   createCampaignAds
 *   edge DELETE    DELETE /{campaign_id}/ads    → { success }         deleteCampaignAds
 *
 * The 6 apis with a `basePath` (`IntegrityAppeal`, `AdCampaignPlacement`)
 * are left out: the specs don't say where the node id goes in their path.
 * Meta's own SDKs disagree (facebook-nodejs-business-sdk's `createEdge` puts
 * it after the base path, its `getEdge` ignores the base path), and two of
 * them would land on the same route (`GET
 * /integrity/appeals/ads/eligibility`).
 *
 * Every GET also takes `fields` (the Graph API returns only the fields
 * asked for), and every edge GET takes `limit`, `after` and `before`, the
 * cursor params Meta's SDKs page with. GET, HEAD and DELETE params travel in
 * the query, POST and PUT params in a JSON body, or in a multipart form when
 * a param is a `file`. The OpenAPI document built here is only the input of
 * the shared OpenAPI → Smithy converter; it is never written.
 *
 * `SDKCodegen.json` is Meta's own correction file for the node specs. Its
 * `return`, `type` and `is_file_param` corrections and its `enum_overriding` values
 * apply here; the rest steers the generated SDK classes (method names,
 * hidden fields) and has no wire meaning.
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import {
  clearModels,
  readModel,
  removeModel,
  writeModel,
} from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { MODULES, moduleOf } from "./modules.ts";

const root = path.resolve(import.meta.dirname, "../..");
const SPEC_DIR = "specs/spec-mirror-meta-business/specs/api_specs";
const outDir = path.join(root, ".generated-specs", "graph");

/** Trait generate maps to `T.CommaDelimited()` (see src/protocol.ts). */
export const COMMA_DELIMITED_TRAIT = "com.meta.business#commaDelimited";

/** The module (`./modules.ts`) an operation is generated into. */
const MODULE_TRAIT = "com.meta.business#module";

interface Param {
  readonly name: string;
  type: string;
  readonly required?: boolean;
  is_file_param?: boolean;
}
interface Api {
  readonly method: string;
  readonly endpoint?: string;
  readonly basePath?: string;
  readonly name?: string;
  return: string;
  readonly params: Param[];
}
interface Field {
  readonly name: string;
  type: string;
}
interface NodeSpec {
  readonly apis?: Api[];
  readonly fields?: Field[];
}
interface EnumSpec {
  readonly name: string;
  values: string[];
}

// ---------------------------------------------------------------------------
// Read the mirror
// ---------------------------------------------------------------------------

const specDir = resolveSpecPath(root, SPEC_DIR);
const nodeDir = path.join(specDir, "specs");
const readJson = async (file: string): Promise<any> => JSON.parse(await fs.readFile(file, "utf8"));

const nodes = new Map<string, NodeSpec>();
for (const file of (await fs.readdir(nodeDir)).filter((f) => f.endsWith(".json")).sort()) {
  if (file === "enum_types.json") continue;
  nodes.set(file.slice(0, -".json".length), await readJson(path.join(nodeDir, file)));
}
const enums = new Map<string, EnumSpec>(
  ((await readJson(path.join(nodeDir, "enum_types.json"))) as EnumSpec[]).map((e) => [e.name, e]),
);
const codegen = await readJson(path.join(specDir, "SDKCodegen.json"));

// ---------------------------------------------------------------------------
// Meta's corrections (SDKCodegen.json)
// ---------------------------------------------------------------------------

/** One `[?(@.a=='x' && @.b=='y')]` filter: the pairs it compares. */
const parseFilter = (text: string, selector: string): Array<[string, string]> =>
  text.split("&&").map((part) => {
    const m = /^\s*@\.(\w+)\s*==\s*'([^']*)'\s*$/.exec(part);
    if (m === null) throw new Error(`SDKCodegen.json: unsupported selector ${selector}`);
    return [m[1]!, m[2]!];
  });

/** The objects a selector such as `$.apis[?(@.method=='POST' && @.endpoint=='x')]` names. */
const select = (node: NodeSpec, selector: string): object[] => {
  if (selector === "$") return [node];
  // `['params']` and `.params` name the same key.
  const path = selector.replace(/\['(\w+)'\]/g, ".$1");
  const steps = [...path.matchAll(/\.(\w+)\[\?\((.*?)\)\]/g)];
  if (steps.map((s) => s[0]).join("") !== path.slice(1)) {
    throw new Error(`SDKCodegen.json: unsupported selector ${selector}`);
  }
  let current: object[] = [node];
  for (const [, key, filter] of steps) {
    const pairs = parseFilter(filter!, selector);
    current = current.flatMap((obj) =>
      ((obj as any)[key!] ?? []).filter((item: any) =>
        pairs.every(([k, v]) => String(item[k] ?? "") === v),
      ),
    );
  }
  return current;
};

for (const [nodeName, overrides] of Object.entries<Record<string, Record<string, unknown>>>(
  codegen.spec_overriding ?? {},
)) {
  const node = nodes.get(nodeName);
  if (node === undefined) continue;
  for (const [selector, values] of Object.entries(overrides)) {
    for (const target of select(node, selector)) {
      if (typeof values.return === "string") (target as Api).return = values.return;
      if (typeof values.type === "string") (target as Param | Field).type = values.type;
      if (values.is_file_param === true) (target as Param).is_file_param = true;
    }
  }
}
for (const [name, override] of Object.entries<{ values?: string[] }>(
  codegen.enum_overriding ?? {},
)) {
  const spec = enums.get(name);
  if (spec !== undefined && Array.isArray(override.values)) spec.values = override.values;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

/** Split `a, map<b, c>` at its top-level commas. */
const splitTopLevel = (text: string): string[] => {
  const out: string[] = [];
  let depth = 0;
  let current = "";
  for (const c of text) {
    if (c === "<") depth++;
    if (c === ">") depth--;
    if (c === "," && depth === 0) {
      out.push(current.trim());
      current = "";
    } else current += c;
  }
  out.push(current.trim());
  return out;
};

const PRIMITIVES: Record<string, object> = {
  string: { type: "string" },
  datetime: { type: "string" },
  bool: { type: "boolean" },
  int: { type: "integer" },
  "unsigned int": { type: "integer" },
  int64: { type: "integer" },
  "unsigned int64": { type: "integer" },
  float: { type: "number" },
  file: { type: "string", format: "binary" },
};

/**
 * The schema of a spec type: a primitive, `list<T>`, `map<K, V>`, a node,
 * an enum, or free-form JSON for `Object` and the types no file describes.
 */
const typeSchema = (type: string): object => {
  const t = type.trim();
  const list = /^list<(.*)>$/.exec(t);
  if (list) return { type: "array", items: typeSchema(list[1]!) };
  const map = /^map<(.*)>$/.exec(t);
  if (map) {
    const [, value] = splitTopLevel(map[1]!);
    return { type: "object", additionalProperties: value ? typeSchema(value) : {} };
  }
  if (t === "list") return { type: "array", items: {} };
  const primitive = PRIMITIVES[t];
  if (primitive) return primitive;
  if (nodes.has(t)) return ref(t);
  if (enums.has(t)) return ref(t);
  return { type: "object", additionalProperties: {} };
};

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

const schemas: Record<string, object> = {};
for (const [name, spec] of enums) schemas[name] = { type: "string", enum: spec.values };
for (const [name, node] of nodes) {
  const properties: Record<string, object> = {};
  for (const field of node.fields ?? []) properties[field.name] = typeSchema(field.type);
  schemas[name] = { type: "object", properties };
}
const PAGING = "GraphPaging";
schemas[PAGING] = {
  type: "object",
  properties: {
    cursors: {
      type: "object",
      properties: { before: { type: "string" }, after: { type: "string" } },
    },
    next: { type: "string" },
    previous: { type: "string" },
  },
};
const SUCCESS = "GraphSuccess";
schemas[SUCCESS] = { type: "object", properties: { success: { type: "boolean" } } };

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

const pascal = (s: string): string =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
/** `AdAccount` → `ad_account`, `IGUser` → `ig_user`. */
const snake = (s: string): string =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();

const VERBS: Record<string, { node: string; edge: string }> = {
  GET: { node: "get", edge: "list" },
  POST: { node: "update", edge: "create" },
  PUT: { node: "replace", edge: "replace" },
  DELETE: { node: "delete", edge: "delete" },
  HEAD: { node: "head", edge: "head" },
};

const queryParam = (name: string, schema: object, required = false) => ({
  name,
  in: "query",
  required,
  schema,
});
const fieldsParam = queryParam("fields", { type: "array", items: { type: "string" } });
const pageParams = [
  queryParam("limit", { type: "integer" }),
  queryParam("after", { type: "string" }),
  queryParam("before", { type: "string" }),
];

const paths: Record<string, Record<string, object>> = {};
const operationIds = new Set<string>();
/** `GET /{campaign_id}/ads` -> the node it belongs to. */
const routeNodes = new Map<string, string>();
let skipped = 0;

for (const [nodeName, node] of nodes) {
  const idParam = `${snake(nodeName)}_id`;
  for (const api of node.apis ?? []) {
    const method = api.method.toUpperCase();
    const verbs = VERBS[method];
    if (verbs === undefined) throw new Error(`${nodeName}: unsupported method ${api.method}`);
    const edge = api.endpoint ?? "";
    const onNode = edge === "";

    if (api.basePath !== undefined) {
      skipped++;
      continue;
    }
    const route = onNode ? `/{${idParam}}` : `/{${idParam}}/${edge}`;
    const operationId = onNode
      ? `${verbs.node}${nodeName}`
      : `${verbs.edge}${nodeName}${pascal(edge)}`;
    const pathParams = [{ name: idParam, in: "path", required: true, schema: { type: "string" } }];
    if (operationIds.has(operationId)) {
      throw new Error(`${nodeName} ${method} ${edge}: operation name ${operationId} is taken`);
    }
    operationIds.add(operationId);
    routeNodes.set(`${method} ${route}`, nodeName);

    const specParams = api.params.filter((p) => !(method === "GET" && p.name === "fields"));
    const inQuery = method === "GET" || method === "DELETE" || method === "HEAD";
    const parameters: object[] = [...pathParams];
    let requestBody: object | undefined;
    if (inQuery) {
      for (const p of specParams)
        parameters.push(queryParam(p.name, typeSchema(p.type), p.required));
    } else if (specParams.length > 0) {
      const multipart = specParams.some((p) => p.type === "file" || p.is_file_param === true);
      const properties: Record<string, object> = {};
      for (const p of specParams) {
        properties[p.name] = p.is_file_param === true ? PRIMITIVES.file! : typeSchema(p.type);
      }
      const required = specParams.filter((p) => p.required).map((p) => p.name);
      requestBody = {
        required: required.length > 0,
        content: {
          [multipart ? "multipart/form-data" : "application/json"]: {
            schema: { type: "object", properties, ...(required.length ? { required } : {}) },
          },
        },
      };
    }
    if (method === "GET") {
      parameters.push(fieldsParam);
      if (!onNode) {
        const names = new Set(specParams.map((p) => p.name));
        parameters.push(...pageParams.filter((p) => !names.has(p.name)));
      }
    }

    const returned = typeSchema(api.return);
    const output =
      method === "HEAD"
        ? undefined
        : method === "GET"
          ? onNode
            ? returned
            : {
                type: "object",
                properties: {
                  data: { type: "array", items: returned },
                  paging: ref(PAGING),
                  summary: { type: "object", additionalProperties: {} },
                },
              }
          : method === "DELETE" || onNode
            ? ref(SUCCESS)
            : returned;

    const item = (paths[route] ??= {});
    if (item[method.toLowerCase()] !== undefined) {
      throw new Error(
        `${nodeName}: ${method} ${route} is already ${(item[method.toLowerCase()] as any).operationId}`,
      );
    }
    item[method.toLowerCase()] = {
      operationId,
      parameters,
      ...(requestBody ? { requestBody } : {}),
      responses: {
        "200": output
          ? { description: "OK", content: { "application/json": { schema: output } } }
          : { description: "OK" },
      },
    };
  }
}

const openapi = {
  openapi: "3.0.3",
  info: { title: "Meta Graph API (Business SDK node specs)", version: "1.0" },
  servers: [{ url: "https://graph.facebook.com" }],
  paths,
  components: { schemas },
};

// ---------------------------------------------------------------------------
// Convert, mark `fields`, write, finalize
// ---------------------------------------------------------------------------

const model = convertOpenApiToSmithy(openapi, {
  namespace: "com.meta.business",
  serviceName: "MetaBusiness",
  deferNaming: true,
  extraHttpMethods: ["head"],
  binaryTypes: true,
  // The names above are already verbNoun.
  operationNaming: "as-is",
});

for (const [id, shape] of Object.entries<any>(model.shapes)) {
  if (shape?.type !== "operation") continue;
  const { method, uri } = shape.traits["smithy.api#http"];
  const node = routeNodes.get(`${method} ${uri}`);
  if (node === undefined) throw new Error(`${id}: no node has ${method} ${uri}`);
  shape.traits[MODULE_TRAIT] = moduleOf(node);
}

let marked = 0;
for (const shape of Object.values<any>(model.shapes)) {
  if (shape?.type !== "operation" || shape.input?.target === undefined) continue;
  const input = model.shapes[shape.input.target];
  const fields = input?.members?.fields;
  if (fields?.traits?.["smithy.api#httpQuery"] !== "fields") continue;
  fields.traits[COMMA_DELIMITED_TRAIT] = {};
  marked++;
}

const modelFile = path.join(outDir, "graph.json");
clearModels(outDir);
writeModel(modelFile, model);
console.log(`graph: ${skipped} basePath apis left out, ${marked} operations with \`fields\``);

await finalizeConvert({
  root,
  outDir: ".generated-specs/graph",
  patchesFor: () => "graph",
  operationNaming: "as-is",
});

// ---------------------------------------------------------------------------
// Split into modules
// ---------------------------------------------------------------------------

const finalized = readModel(modelFile);
removeModel(modelFile);
const operations = Object.entries<any>(finalized.shapes).filter(([, s]) => s.type === "operation");
for (const [id, operation] of operations) {
  if (!MODULES.includes(operation.traits?.[MODULE_TRAIT])) {
    throw new Error(`${id} has no ${MODULE_TRAIT}: the patch that adds it must set one`);
  }
}
for (const module of MODULES) {
  const part = structuredClone(finalized);
  const dropped = new Set<string>();
  for (const [id, operation] of operations) {
    if (operation.traits[MODULE_TRAIT] === module) delete part.shapes[id].traits[MODULE_TRAIT];
    else {
      delete part.shapes[id];
      dropped.add(id);
    }
  }
  for (const shape of Object.values<any>(part.shapes)) {
    if (shape.type !== "service") continue;
    shape.operations = shape.operations.filter((o: any) => !dropped.has(o.target));
  }
  writeModel(path.join(outDir, `${module}.json`), part);
  console.log(`✅ ${module}: ${operations.length - dropped.size} operations → ${outDir}`);
}
