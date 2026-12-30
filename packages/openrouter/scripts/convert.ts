#!/usr/bin/env -S node --conditions=bun
/**
 * convert — OpenRouter's OpenAPI document → a Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-openrouter/specs/openapi.json  (spec submodule:
 *         the document openrouter.ai serves at `/openapi.json`)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/openrouter.json
 *
 * The document lists three headers that name the calling app on every
 * operation and declares them `x-speakeasy-globals`: values set once per
 * client. They are taken off the operations; the credentials layer sets them
 * (src/credentials.ts).
 *
 * The alpha operations are served from `https://openrouter.ai` itself, not
 * from its `/api/v1`: they carry the server name `origin`, which
 * src/protocol.ts maps, and are `smithy.api#unstable`.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";

const root = path.resolve(import.meta.dirname, "..");
const METHODS = ["get", "post", "put", "patch", "delete"] as const;

/** Operations whose id has no verb, or one that says another thing. */
const NAMES: Readonly<Record<string, string>> = {
  sendChatCompletionRequest: "createChatCompletion",
  createMessages: "createMessage",
  createResponses: "createResponse",
  createEmbeddings: "createEmbedding",
  createDecisions: "createDecision",
  createSystemone: "createSystemOne",
  createApiAlphaDecisions: "createAlphaDecision",
  createApiAlphaExtractions: "createAlphaExtraction",
  createAudioSpeech: "createSpeech",
  createAudioSpeechJobs: "createSpeechJob",
  listAudioSpeechJobs: "getSpeechJob",
  createAudioTranscriptions: "createTranscription",
  createImages: "createImage",
  createImagesJobs: "createImageJob",
  listImagesJobs: "getImageJob",
  createVideos: "createVideo",
  getVideos: "getVideo",
  listVideosContent: "getVideoContent",
  listVideosModels: "listVideoModels",
  createBatches: "createBatch",
  getBatches: "getBatch",
  list: "listApiKeys",
  createKeys: "createApiKey",
  getKey: "getApiKey",
  updateKeys: "updateApiKey",
  deleteKeys: "deleteApiKey",
  createAuthKeysCode: "createAuthCode",
  exchangeAuthCodeForAPIKey: "exchangeAuthCode",
  createOauthToken: "exchangeOauthToken",
  listOauthJwks: "getOauthJwks",
  getModels: "listModels",
  listEndpoints: "listModelEndpoints",
  listModelsCount: "getModelsCount",
  listModelsUser: "listUserModels",
  listEndpointsZdr: "listZdrEndpoints",
  listGenerationContent: "getGenerationContent",
  createCreditsPurchases: "createCreditPurchase",
  listCreditsPurchases: "getCreditPurchase",
  listCreditsPurchasesSetup: "getCreditPurchasesSetup",
  "listCreditsPurchasesSKILL.md": "getCreditPurchasesSkill",
  createPresetsChatCompletions: "createPresetFromChatCompletion",
  createPresetsMessages: "createPresetFromMessage",
  createPresetsResponses: "createPresetFromResponse",
};

/** Method and route → the pagination read off the document. */
const pagination = new Map<string, Record<string, string>>();

const derefIn =
  (spec: any) =>
  (node: any): any => {
    let current = node;
    while (typeof current?.$ref === "string") {
      current = current.$ref
        .slice(2)
        .split("/")
        .reduce((at: any, key: string) => at?.[key], spec);
    }
    return current;
  };

/**
 * The pagination of a list, read off its query and its `{ data }` response:
 *
 *   • `offset` in, and `total_count` or `has_more` out on some lists;
 *   • `cursor` in, `next_cursor` or `cursor` out;
 *   • `after` in, `last_id` and `has_more` out.
 */
const paginationOf = (
  query: ReadonlySet<string>,
  properties: Record<string, any>,
): Record<string, string> | undefined => {
  const page: Record<string, string> = {
    items: "data",
    ...(query.has("limit") ? { pageSize: "limit" } : {}),
  };
  const more: Record<string, string> = "has_more" in properties ? { hasNextPage: "has_more" } : {};
  if (query.has("offset")) {
    const total: Record<string, string> =
      "total_count" in properties ? { outputToken: "total_count" } : {};
    return { inputToken: "offset", ...total, ...more, ...page };
  }
  const cursor = ["next_cursor", "cursor"].find((name) => name in properties);
  if (query.has("cursor") && cursor !== undefined) {
    return { mode: "cursor", inputToken: "cursor", outputToken: cursor, ...page };
  }
  if (query.has("after") && "last_id" in properties && "has_more" in properties) {
    return { mode: "relay", inputToken: "after", outputToken: "last_id", ...more, ...page };
  }
  return undefined;
};

const preprocess = (spec: any): void => {
  const deref = derefIn(spec);
  const globals = new Set(
    (spec["x-speakeasy-globals"]?.parameters ?? []).map((p: any) => deref(p).name),
  );
  if (globals.size === 0) throw new Error("the document declares no x-speakeasy-globals");
  const perCall = (parameters: any[] | undefined) =>
    parameters?.filter((p) => !globals.has(deref(p).name));

  const ids = new Set<string>();
  for (const [route, item] of Object.entries<any>(spec.paths)) {
    if (item.parameters) item.parameters = perCall(item.parameters);
    for (const method of METHODS) {
      const op = item[method];
      if (op === undefined) continue;
      ids.add(op.operationId);
      if (op.parameters) op.parameters = perCall(op.parameters);
      const properties = deref(
        deref(op.responses?.["200"])?.content?.["application/json"]?.schema,
      )?.properties;
      if (deref(properties?.data)?.type !== "array") continue;
      const query = new Set<string>(
        [...(item.parameters ?? []), ...(op.parameters ?? [])]
          .map(deref)
          .filter((p) => p.in === "query")
          .map((p) => p.name),
      );
      const trait = paginationOf(query, properties);
      if (trait !== undefined) pagination.set(`${method.toUpperCase()} ${route}`, trait);
    }
  }
  const stale = Object.keys(NAMES).filter((id) => !ids.has(id));
  if (stale.length > 0) throw new Error(`NAMES names operations not in the spec: ${stale.join()}`);
};

await runOpenApiConvert({
  root,
  finalize: false,
  specs: [
    {
      name: "openrouter",
      specPath: "specs/spec-mirror-openrouter/specs/openapi.json",
      preprocess,
    },
  ],
  options: {
    namespace: "com.openrouter.api",
    serviceName: "OpenRouter",
    operationNames: NAMES,
    headerParams: true,
    responseHeaders: ["Location"],
    binaryTypes: true,
    streamWhen: [{ stream: true }],
    constEnums: true,
    successStatuses: ["200", "201", "202", "204"],
    servers: { "https://openrouter.ai": "origin" },
    unstableOperation: (op) => (op.tags ?? []).some((tag: string) => tag.startsWith("alpha.")),
    // Every failure is the same `{ error }` body, so the status classes of
    // src/errors.ts cover every operation.
    statusToErrorClass: {},
  },
});

const paginate = (model: any): string => {
  let stamped = 0;
  for (const shape of Object.values<any>(model.shapes)) {
    if (shape.type !== "operation") continue;
    const { method, uri } = shape.traits["smithy.api#http"];
    const trait = pagination.get(`${method} ${uri}`);
    delete shape.traits["smithy.api#paginated"];
    if (trait === undefined) continue;
    shape.traits["smithy.api#paginated"] = trait;
    stamped++;
  }
  if (stamped !== pagination.size) {
    throw new Error(`${pagination.size} paged routes in the document, ${stamped} in the model`);
  }
  return `${stamped} paginated operations`;
};

await finalizeConvert({ root, operationNaming: "as-is", transform: paginate });
