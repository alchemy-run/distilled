#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn Microsoft Advertising's OpenAPI-generated v13 REST client
 * files (mirrored from BingAds/BingAds-Python-SDK) into six Smithy 2.0 JSON
 * models, one per service:
 *
 *   - ad_insight           (/AdInsight/v13)
 *   - bulk                 (/Bulk/v13)
 *   - campaign_management  (/CampaignManagement/v13)
 *   - customer_billing     (/CustomerBilling/v13)
 *   - customer_management  (/CustomerManagement/v13)
 *   - reporting            (/Reporting/v13)
 *
 * Input:  specs/spec-mirror-microsoft-ads/specs/openapi_client/{api,models}
 *         patches/<service>/*.json  (optional RFC-6902 patches)
 * Output: .generated-specs/<service>.json
 *
 * Because Microsoft Advertising does not publish its raw OpenAPI documents
 * publicly, this script reconstructs a standard OpenAPI 3.0.3 document per
 * service directly from the uniform OpenAPI Generator Pydantic v2 output
 * checked into BingAds/BingAds-Python-SDK, then feeds it into
 * `@distilled.cloud/dev/codegen/openapi-cli`'s `runOpenApiConvert`.
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const ROOT = path.resolve(import.meta.dirname, "..");
const MANIFEST_PATH = "specs/spec-mirror-microsoft-ads/specs/_manifest.json";
const CLIENT_DIR = "specs/spec-mirror-microsoft-ads/specs/openapi_client";

interface ServiceDef {
  readonly slug: string;
  readonly apiFile: string;
  readonly modelDir: string;
  readonly namespace: string;
  readonly serviceName: string;
  readonly title: string;
}

const SERVICES: readonly ServiceDef[] = [
  {
    slug: "ad_insight",
    apiFile: "ad_insight_service_api.py",
    modelDir: "adinsight",
    namespace: "com.microsoft.ads.adinsight",
    serviceName: "AdInsight",
    title: "Microsoft Advertising AdInsight v13",
  },
  {
    slug: "bulk",
    apiFile: "bulk_service_api.py",
    modelDir: "bulk",
    namespace: "com.microsoft.ads.bulk",
    serviceName: "Bulk",
    title: "Microsoft Advertising Bulk v13",
  },
  {
    slug: "campaign_management",
    apiFile: "campaign_management_service_api.py",
    modelDir: "campaign",
    namespace: "com.microsoft.ads.campaignmanagement",
    serviceName: "CampaignManagement",
    title: "Microsoft Advertising Campaign Management v13",
  },
  {
    slug: "customer_billing",
    apiFile: "customer_billing_service_api.py",
    modelDir: "billing",
    namespace: "com.microsoft.ads.customerbilling",
    serviceName: "CustomerBilling",
    title: "Microsoft Advertising Customer Billing v13",
  },
  {
    slug: "customer_management",
    apiFile: "customer_management_service_api.py",
    modelDir: "customer",
    namespace: "com.microsoft.ads.customermanagement",
    serviceName: "CustomerManagement",
    title: "Microsoft Advertising Customer Management v13",
  },
  {
    slug: "reporting",
    apiFile: "reporting_service_api.py",
    modelDir: "reporting",
    namespace: "com.microsoft.ads.reporting",
    serviceName: "Reporting",
    title: "Microsoft Advertising Reporting v13",
  },
];

/** `add_campaigns` → `AddCampaigns`. */
const pascal = (snake: string): string =>
  snake
    .split("_")
    .filter((s) => s !== "")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("");

/** Split `s` on top-level commas (outside `[...]`, `(...)`). */
const splitTopLevel = (s: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "[" || ch === "(") depth++;
    else if (ch === "]" || ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      parts.push(s.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = s.slice(start).trim();
  if (tail.length > 0) parts.push(tail);
  return parts;
};

/** Parse a Pydantic v2 Python type annotation into an OpenAPI 3.0 schema. */
const parsePythonType = (
  raw: string,
  knownModels: ReadonlySet<string>,
  ctx: string,
): Record<string, any> => {
  const ty = raw.trim();

  if (ty.startsWith("Optional[") && ty.endsWith("]")) {
    const inner = parsePythonType(ty.slice("Optional[".length, -1), knownModels, ctx);
    return inner.$ref ? { allOf: [inner], nullable: true } : { ...inner, nullable: true };
  }

  if (ty.startsWith("Annotated[") && ty.endsWith("]")) {
    const args = splitTopLevel(ty.slice("Annotated[".length, -1));
    if (args.length === 0) throw new Error(`Empty Annotated[] in ${ctx}`);
    return parsePythonType(args[0]!, knownModels, ctx);
  }

  if (ty.startsWith("Union[") && ty.endsWith("]")) {
    const args = splitTopLevel(ty.slice("Union[".length, -1));
    const hasNone = args.includes("None");
    const nonNone = args.filter((a) => a !== "None");
    if (nonNone.length === 1) {
      const inner = parsePythonType(nonNone[0]!, knownModels, ctx);
      if (!hasNone) return inner;
      return inner.$ref ? { allOf: [inner], nullable: true } : { ...inner, nullable: true };
    }
    // `Union[StrictFloat, StrictInt]` → JSON number
    const allNumeric = nonNone.every(
      (a) => a === "StrictFloat" || a === "StrictInt" || a === "float" || a === "int",
    );
    if (allNumeric) {
      return hasNone ? { type: "number", nullable: true } : { type: "number" };
    }
    return {
      oneOf: nonNone.map((a) => parsePythonType(a, knownModels, ctx)),
      ...(hasNone ? { nullable: true } : {}),
    };
  }

  if (ty.startsWith("List[") && ty.endsWith("]")) {
    const item = parsePythonType(ty.slice("List[".length, -1), knownModels, ctx);
    return { type: "array", items: item };
  }

  if ((ty.startsWith("Dict[") || ty.startsWith("StrictDict[")) && ty.endsWith("]")) {
    const prefix = ty.startsWith("StrictDict[") ? "StrictDict[" : "Dict[";
    const args = splitTopLevel(ty.slice(prefix.length, -1));
    if (args.length !== 2) throw new Error(`Unexpected Dict type ${ty} in ${ctx}`);
    const valSchema = parsePythonType(args[1]!, knownModels, ctx);
    return { type: "object", additionalProperties: valSchema };
  }

  switch (ty) {
    case "StrictStr":
    case "Str":
    case "str":
      return { type: "string" };
    case "StrictInt":
    case "int":
      return { type: "integer" };
    case "StrictFloat":
    case "float":
      return { type: "number" };
    case "StrictBool":
    case "bool":
      return { type: "boolean" };
    case "StrictBytes":
    case "bytes":
      return { type: "string", format: "byte" };
    case "datetime":
      return { type: "string", format: "date-time" };
    case "date":
      return { type: "string", format: "date" };
    case "Any":
      return {};
  }

  if (knownModels.has(ty)) {
    return { $ref: `#/components/schemas/${ty}` };
  }

  throw new Error(`Unrecognized Python type "${ty}" in ${ctx}`);
};

interface ParsedEnum {
  readonly kind: "enum";
  readonly name: string;
  readonly values: string[];
}

interface ParsedFlag {
  readonly kind: "flag";
  readonly name: string;
  readonly wireNames: string[];
}

interface ParsedPolymorphicBase {
  readonly kind: "polymorphic";
  readonly name: string;
  readonly base: string;
  readonly typeMapping: Array<{ readonly className: string; readonly wireType: string }>;
}

interface ParsedField {
  readonly wireName: string;
  readonly typeRaw: string;
  readonly required: boolean;
}

interface ParsedModel {
  readonly kind: "model";
  readonly name: string;
  readonly base: string;
  readonly fields: ParsedField[];
}

type ParsedSchema = ParsedEnum | ParsedFlag | ParsedPolymorphicBase | ParsedModel;

const parseModelFile = (text: string, label: string): ParsedSchema => {
  const clsMatch = text.match(/^class\s+(\w+)\(([^)]+)\):/m);
  if (!clsMatch) {
    throw new Error(`No class definition found in ${label}`);
  }
  const name = clsMatch[1]!;
  const bases = clsMatch[2]!.trim();

  // 1. String Enum
  if (bases.includes("Enum")) {
    const values: string[] = [];
    for (const m of text.matchAll(/^\s{4}\w+\s*=\s*(['"])((?:\\.|(?!\1).)*)\1\s*$/gm)) {
      values.push(m[2]!);
    }
    if (values.length === 0) {
      throw new Error(`Enum ${name} in ${label} has no values`);
    }
    return { kind: "enum", name, values };
  }

  // 2. Bitflag Enum (wire format: single flag name or comma-separated string)
  if (bases === "Flag") {
    const wireNames: string[] = [];
    const mapMatch = text.match(/_NAME_MAPPING\s*=\s*\{([\s\S]*?)\}/);
    if (mapMatch) {
      for (const m of mapMatch[1]!.matchAll(/:\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
        wireNames.push(m[2]!);
      }
    }
    return { kind: "flag", name, wireNames };
  }

  // 3. Polymorphic base class (type_mapping in __init__)
  const mappingMatch = text.match(/type_mapping\s*=\s*\[([\s\S]*?)\]/);
  if (mappingMatch) {
    const typeMapping: Array<{ readonly className: string; readonly wireType: string }> = [];
    for (const m of mappingMatch[1]!.matchAll(/\(\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/g)) {
      typeMapping.push({ className: m[1]!, wireType: m[2]! });
    }
    if (typeMapping.length === 0) {
      throw new Error(`Polymorphic base ${name} in ${label} has empty type_mapping`);
    }
    return { kind: "polymorphic", name, base: bases, typeMapping };
  }

  // 4. Concrete Pydantic BaseModel (or concrete subclass)
  const fields: ParsedField[] = [];
  const fieldRe = /^\s{4}(\w+):\s*([^\n=]+?)\s*=\s*Field\(([^)]*)\)/gm;
  let m: RegExpExecArray | null;
  while ((m = fieldRe.exec(text)) !== null) {
    const pyName = m[1]!;
    const typeRaw = m[2]!.trim();
    const fieldArgs = m[3]!;
    const aliasMatch = fieldArgs.match(/alias\s*=\s*(['"])([^'"]+)\1/);
    if (!aliasMatch) {
      throw new Error(`Field ${pyName} on ${name} in ${label} is missing alias=...`);
    }
    const wireName = aliasMatch[2]!;
    const hasDefault = /\bdefault\s*=/.test(fieldArgs);
    const isOptionalType = typeRaw.startsWith("Optional[");
    fields.push({
      wireName,
      typeRaw,
      required: !hasDefault && !isOptionalType,
    });
  }

  return { kind: "model", name, base: bases, fields };
};

interface ParsedOperation {
  readonly fnName: string;
  readonly method: "get" | "post" | "put" | "patch" | "delete";
  readonly resourcePath: string;
  readonly requestModel: string;
  readonly responseModel: string;
}

const parseApiFile = (text: string, label: string): ParsedOperation[] => {
  const ops: ParsedOperation[] = [];
  const blocks = text.split("@validate_call").slice(1);

  for (const block of blocks) {
    const defMatch = block.match(/def\s+(\w+)\(([\s\S]*?)\)\s*->\s*([^:]+):/);
    if (!defMatch) continue;
    const fnName = defMatch[1]!;
    if (fnName.endsWith("_with_http_info") || fnName.endsWith("_without_preload_content")) {
      continue;
    }
    const paramsBlock = defMatch[2]!;
    const responseModel = defMatch[3]!.trim();

    // Extract the single request parameter (`add_campaigns_request: AddCampaignsRequest`)
    const paramLines = paramsBlock
      .split("\n")
      .map((l) => l.trim())
      .filter(
        (l) =>
          l.length > 0 &&
          !l.startsWith("self") &&
          !l.startsWith("_") &&
          !l.startsWith("None") &&
          !l.startsWith("Annotated") &&
          !l.startsWith("Tuple") &&
          !l.startsWith("]") &&
          !l.startsWith(")") &&
          l.includes(":"),
      );
    if (paramLines.length !== 1) {
      throw new Error(
        `Expected 1 request param for ${fnName} in ${label}, got ${JSON.stringify(paramLines)}`,
      );
    }
    const paramMatch = paramLines[0]!.match(/^\w+\s*:\s*(.+?)(?:\s*=\s*[^,]+)?,?\s*$/);
    if (!paramMatch) {
      throw new Error(`Could not parse request param "${paramLines[0]}" for ${fnName} in ${label}`);
    }
    const rawReq = paramMatch[1]!.trim();
    const requestModel =
      rawReq.startsWith("Optional[") && rawReq.endsWith("]")
        ? rawReq.slice("Optional[".length, -1).trim()
        : rawReq;

    // Extract HTTP method and resource_path from `def _<fnName>_serialize`
    const serRe = new RegExp(
      `def\\s+_${fnName}_serialize\\([\\s\\S]*?method='([A-Z]+)',\\s*resource_path='([^']+)'`,
    );
    const serMatch = text.match(serRe);
    if (!serMatch) {
      throw new Error(`Could not find _${fnName}_serialize route in ${label}`);
    }
    const method = serMatch[1]!.toLowerCase() as ParsedOperation["method"];
    const resourcePath = serMatch[2]!;

    ops.push({ fnName, method, resourcePath, requestModel, responseModel });
  }

  if (ops.length === 0) {
    throw new Error(`No operations found in ${label}`);
  }
  return ops;
};

const buildOpenApiForService = async (svc: ServiceDef): Promise<unknown> => {
  const clientDir = resolveSpecPath(ROOT, CLIENT_DIR);
  const modelsDir = path.join(clientDir, "models", svc.modelDir);
  const apiPath = path.join(clientDir, "api", svc.apiFile);

  const modelFiles = (await fs.readdir(modelsDir))
    .filter((f) => f.endsWith(".py") && f !== "__init__.py")
    .sort();

  const parsedSchemas = new Map<string, ParsedSchema>();
  for (const file of modelFiles) {
    const text = await fs.readFile(path.join(modelsDir, file), "utf8");
    const parsed = parseModelFile(text, `${svc.modelDir}/${file}`);
    parsedSchemas.set(parsed.name, parsed);
  }

  const knownModels = new Set(parsedSchemas.keys());

  // Identify every intermediate base class (a concrete model that is also
  // inherited by one or more subclasses, e.g. `adinsight/RecommendationBase`).
  const directSubclasses = new Map<string, string[]>();
  for (const schema of parsedSchemas.values()) {
    if ((schema.kind === "model" || schema.kind === "polymorphic") && schema.base !== "BaseModel") {
      const list = directSubclasses.get(schema.base) ?? [];
      list.push(schema.name);
      directSubclasses.set(schema.base, list);
    }
  }

  const isUnionNode = (name: string): boolean => {
    const s = parsedSchemas.get(name);
    if (!s) return false;
    return s.kind === "polymorphic" || (s.kind === "model" && directSubclasses.has(name));
  };

  // Collect discriminator wire values for every concrete subclass across
  // polymorphic bases, failing loudly if a type_mapping names an unknown class.
  const subtypeWireTypes = new Map<string, string[]>();
  const directMappingTargets = new Map<string, string[]>();

  for (const schema of parsedSchemas.values()) {
    if (schema.kind !== "polymorphic") continue;
    const targets: string[] = [];
    const targetSet = new Set<string>();
    for (const { className, wireType } of schema.typeMapping) {
      if (!knownModels.has(className)) {
        throw new Error(
          `Polymorphic base ${svc.modelDir}/${schema.name} maps unknown class "${className}"`,
        );
      }
      if (!targetSet.has(className)) {
        targetSet.add(className);
        targets.push(className);
      }
      const list = subtypeWireTypes.get(className) ?? [];
      if (!list.includes(wireType)) list.push(wireType);
      subtypeWireTypes.set(className, list);
    }
    directMappingTargets.set(schema.name, targets);
  }

  // Resolve every union node (polymorphic base or intermediate base class) to
  // its deduplicated set of concrete leaf models, flattening transitive unions
  // (e.g. `SharedEntity -> SharedList -> NegativeKeywordList`, and
  // `Recommendation -> RecommendationBase -> CampaignBudgetRecommendation`).
  const collectConcreteLeaves = (rootName: string): string[] => {
    const leaves: string[] = [];
    const leafSet = new Set<string>();
    const visited = new Set<string>([rootName]);
    const queue: string[] = [
      ...(directMappingTargets.get(rootName) ?? []),
      ...(directSubclasses.get(rootName) ?? []),
    ];
    while (queue.length > 0) {
      const next = queue.shift()!;
      if (visited.has(next)) continue;
      visited.add(next);
      if (isUnionNode(next)) {
        for (const child of directMappingTargets.get(next) ?? []) queue.push(child);
        for (const child of directSubclasses.get(next) ?? []) queue.push(child);
      } else if (!leafSet.has(next)) {
        leafSet.add(next);
        leaves.push(next);
      }
    }
    return leaves;
  };

  const unionArms = new Map<string, string[]>();
  for (const name of knownModels) {
    if (isUnionNode(name)) {
      unionArms.set(name, collectConcreteLeaves(name));
    }
  }

  const schemas: Record<string, any> = {};

  for (const schema of parsedSchemas.values()) {
    if (schema.kind === "enum") {
      schemas[schema.name] = { type: "string", enum: schema.values };
      continue;
    }

    if (schema.kind === "flag") {
      schemas[schema.name] = {
        type: "string",
        ...(schema.wireNames.length > 0
          ? { description: `Comma-separated flags: ${schema.wireNames.join(", ")}` }
          : {}),
      };
      continue;
    }

    if (schema.kind === "polymorphic" || isUnionNode(schema.name)) {
      const arms = unionArms.get(schema.name) ?? [];
      if (arms.length === 0) {
        schemas[schema.name] = { type: "object", additionalProperties: true };
      } else {
        schemas[schema.name] = {
          oneOf: arms.map((arm) => ({ $ref: `#/components/schemas/${arm}` })),
        };
      }
      continue;
    }

    // Concrete model
    const properties: Record<string, any> = {};
    const required: string[] = [];
    const wireTypes = subtypeWireTypes.get(schema.name);

    for (const field of schema.fields) {
      let propSchema = parsePythonType(
        field.typeRaw,
        knownModels,
        `${svc.modelDir}/${schema.name}.${field.wireName}`,
      );
      if (field.wireName === "Type" && wireTypes && wireTypes.length > 0) {
        propSchema = {
          type: "string",
          enum: wireTypes,
        };
        properties[field.wireName] = propSchema;
        required.push(field.wireName);
        continue;
      }
      properties[field.wireName] = propSchema;
      if (field.required) required.push(field.wireName);
    }

    schemas[schema.name] = {
      type: "object",
      properties,
      ...(required.length > 0 ? { required } : {}),
    };
  }

  // Parse all operations in the service API file
  const apiText = await fs.readFile(apiPath, "utf8");
  const operations = parseApiFile(apiText, svc.apiFile);

  const paths: Record<string, Record<string, any>> = {};
  for (const op of operations) {
    let reqSchema: Record<string, any>;
    if (op.requestModel === "Dict[str, Any]" || op.requestModel === "Dict[StrictStr, Any]") {
      reqSchema = { type: "object", properties: {} };
    } else if (knownModels.has(op.requestModel)) {
      reqSchema = { $ref: `#/components/schemas/${op.requestModel}` };
    } else {
      throw new Error(
        `Request model ${op.requestModel} for ${op.fnName} not found in ${svc.modelDir}`,
      );
    }

    let resSchema: Record<string, any>;
    if (op.responseModel === "object") {
      resSchema = { type: "object", additionalProperties: true };
    } else if (knownModels.has(op.responseModel)) {
      resSchema = { $ref: `#/components/schemas/${op.responseModel}` };
    } else {
      throw new Error(
        `Response model ${op.responseModel} for ${op.fnName} not found in ${svc.modelDir}`,
      );
    }

    const pathItem = (paths[op.resourcePath] ??= {});
    if (pathItem[op.method] !== undefined) {
      throw new Error(
        `Duplicate route ${op.method.toUpperCase()} ${op.resourcePath} in ${svc.apiFile}`,
      );
    }
    pathItem[op.method] = {
      operationId: pascal(op.fnName),
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: reqSchema,
          },
        },
      },
      responses: {
        "200": {
          description: "OK",
          content: {
            "application/json": {
              schema: resSchema,
            },
          },
        },
      },
    };
  }

  return {
    openapi: "3.0.3",
    info: { title: svc.title, version: "v13" },
    paths,
    components: { schemas },
  };
};

await runOpenApiConvert({
  root: ROOT,
  specs: SERVICES.map((svc) => ({
    name: svc.slug,
    specPath: MANIFEST_PATH,
    preprocess: () => buildOpenApiForService(svc),
    options: {
      namespace: svc.namespace,
      serviceName: svc.serviceName,
    },
  })),
  patchesDir: "patches",
  options: {
    namespace: "com.microsoft.ads",
    serviceName: "MicrosoftAds",
    // Non-2xx ApplicationFault envelopes are parsed and classified by src/protocol.ts.
    statusToErrorClass: {},
  },
});
