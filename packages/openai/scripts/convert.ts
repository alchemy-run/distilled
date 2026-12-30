#!/usr/bin/env -S node --conditions=bun
/**
 * convert — OpenAI's OpenAPI document → Smithy JSON models in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-openai/specs/openapi.json  (spec submodule: the
 *         document OpenAI publishes in openai/openai-openapi)
 *         patches/<model>/*.json  (RFC-6902 patches to the Smithy models)
 * Output: .generated-specs/openai.json          the API, called with an API key
 *         .generated-specs/admin.json           the organization administration
 *                                               API, called with an admin key
 *         .generated-specs/agents.json          the Agents API (beta)
 *         .generated-specs/chatkit.json         ChatKit (beta)
 *         .generated-specs/beta_responses.json  Responses with beta features
 *
 * The admin API is the operations whose `security` names `AdminApiKeyAuth`.
 *
 * Beta: the document keys the beta form of a Responses route as
 * `<path>?beta=true`. The query only tells the two forms apart in the
 * document: over plain HTTP the API selects a beta by the `OpenAI-Beta`
 * header (https://developers.openai.com/api/docs/guides/responses-multi-agent),
 * so the query is dropped and the twins go in a module of their own. Agents
 * and ChatKit are under `client.beta` in the official SDKs. These modules, and
 * the operations the document marks `x-oaiMeta.beta`, are `smithy.api#unstable`.
 *
 * Some areas answer only with a fixed `OpenAI-Beta` header
 * ({@link BETA_HEADERS}); generate.ts gives their operations a protocol that
 * sends it.
 *
 * Operations the document marks deprecated are left out: Assistants, Evals,
 * fine-tuning, videos and the legacy completions.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { markUnstable } from "@distilled.cloud/dev/codegen/stability";
import { BETA_HEADER_TRAIT, OPERATION_NAMES, operationName } from "./operations.ts";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, ".generated-specs");

/**
 * The `OpenAI-Beta` header the official SDK (openai/openai-node) sends on
 * every call under a path segment. The document has it only in some of its
 * curl examples.
 */
const BETA_HEADERS: Readonly<Record<string, string>> = {
  agents: "agents=v1",
  vaults: "agents=v1",
  chatkit: "chatkit_beta=v1",
  vector_stores: "assistants=v2",
};

const BETA_MODELS: Readonly<Record<string, string>> = {
  agents: "agents",
  vaults: "agents",
  chatkit: "chatkit",
};

const document = JSON.parse(
  fs.readFileSync(resolveSpecPath(root, "specs/spec-mirror-openai/specs/openapi.json"), "utf-8"),
);

const deref = (node: any): any => {
  let current = node;
  while (typeof current?.$ref === "string") {
    current = current.$ref
      .slice(2)
      .split("/")
      .reduce((at: any, key: string) => at?.[key], document);
  }
  return current;
};

const segmentOf = (route: string): string => route.split("/")[1] ?? "";

const modelOf = (route: string, query: string | undefined, op: any): string => {
  if (query === "beta=true") return "beta_responses";
  if (query !== undefined) throw new Error(`${route}: unknown query ?${query} in a path key`);
  if (op.security?.some((scheme: object) => "AdminApiKeyAuth" in scheme)) return "admin";
  return BETA_MODELS[segmentOf(route)] ?? "openai";
};

/** Model → its routes, each path item cut to the methods of that model. */
const models = new Map<string, Record<string, any>>();
for (const [key, item] of Object.entries<any>(document.paths)) {
  const [route, query] = key.split("?") as [string, string | undefined];
  const { get, post, put, patch, delete: del, ...shared } = item;
  for (const [method, op] of Object.entries({ get, post, put, patch, delete: del })) {
    if (op === undefined) continue;
    const name = modelOf(route, query, op);
    if (!models.has(name)) models.set(name, {});
    const paths = models.get(name)!;
    paths[route] = { ...(paths[route] ?? shared), [method]: op };
  }
}

/** Properties of a schema, those of its `allOf` parts included. */
const propertiesOf = (schema: any): Record<string, any> => {
  const resolved = deref(schema);
  return Object.assign(
    {},
    ...(resolved?.allOf ?? []).map(propertiesOf),
    resolved?.properties ?? {},
  );
};

/**
 * The pagination of a list, read off its query and its response. Every list
 * answers `{ data, has_more }` and one of:
 *
 *   • `last_id`, the `after` of the next page (relay mode);
 *   • `next` or `next_page`, a cursor for `after` or `page`, null on the
 *     last page (cursor mode).
 */
const paginationOf = (item: any, op: any): Record<string, string> | undefined => {
  const query = new Set(
    [...(item.parameters ?? []), ...(op.parameters ?? [])]
      .map(deref)
      .filter((p) => p.in === "query")
      .map((p) => p.name),
  );
  const properties = propertiesOf(op.responses?.["200"]?.content?.["application/json"]?.schema);
  if (deref(properties.data)?.type !== "array") return undefined;
  const page = {
    items: "data",
    ...(query.has("limit") ? { pageSize: "limit" } : {}),
  };
  if (query.has("after") && "last_id" in properties && "has_more" in properties) {
    return {
      mode: "relay",
      inputToken: "after",
      outputToken: "last_id",
      hasNextPage: "has_more",
      ...page,
    };
  }
  const inputToken = ["after", "page"].find((name) => query.has(name));
  const outputToken = ["next", "next_page"].find((name) => name in properties);
  return inputToken === undefined || outputToken === undefined
    ? undefined
    : { mode: "cursor", inputToken, outputToken, ...page };
};

clearModels(outDir);
const usedNames = new Set<string>();
for (const [name, paths] of models) {
  const model = convertOpenApiToSmithy(
    { ...document, paths },
    {
      namespace: `com.openai.${name}`,
      serviceName: `OpenAI_${name}`,
      deferNaming: true,
      operationNames: (id, { path: route, method }) => {
        const base = id.replace(/^beta_/, "");
        usedNames.add(base);
        return operationName(base, paths[route]?.[method]?.summary);
      },
      headerParams: true,
      binaryTypes: true,
      serverStreaming: true,
      streamWhen: [{ stream: true }, { stream_format: "sse" }],
      constEnums: true,
      // Outside the Agents API a `token` is a piece of a model's text.
      notSecretNouns: name === "agents" ? [] : ["token"],
      successStatuses: ["200", "201", "202", "204"],
      unstableOperation: (op) => op["x-oaiMeta"]?.beta === true,
      // Every failure is the same `{ error }` body, so the status classes of
      // src/errors.ts cover every operation.
      statusToErrorClass: {},
    },
  );

  let paginated = 0;
  let operations = 0;
  for (const shape of Object.values<any>(model.shapes)) {
    if (shape.type !== "operation") continue;
    operations++;
    const { method, uri } = shape.traits["smithy.api#http"];
    const item = paths[uri];
    const pagination = paginationOf(item, item[method.toLowerCase()]);
    delete shape.traits["smithy.api#paginated"];
    if (pagination !== undefined) {
      shape.traits["smithy.api#paginated"] = pagination;
      paginated++;
    }
    const header = BETA_HEADERS[segmentOf(uri)];
    if (header !== undefined) shape.traits[BETA_HEADER_TRAIT] = header;
  }
  if (name === "beta_responses" || Object.values(BETA_MODELS).includes(name)) markUnstable(model);
  writeModel(path.join(outDir, `${name}.json`), model);
  console.log(`   ✅ ${name}: ${operations} operations, ${paginated} paginated`);
}

const stale = Object.keys(OPERATION_NAMES).filter((id) => !usedNames.has(id));
if (stale.length > 0) {
  throw new Error(`OPERATION_NAMES names operations not in the spec: ${stale.join(", ")}`);
}

await finalizeConvert({ root, operationNaming: "as-is" });
