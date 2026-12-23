#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- the X Money (X Pay) OpenAPI description -> one Smithy JSON model
 * in .generated-specs/money.
 *
 * Input:  specs/spec-mirror-x/specs/money/openapi.yaml
 *         patches/money/*.json (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/money/money.json
 *
 * X Money publishes one OpenAPI 3.1 document for its business API
 * (https://api.money.x.com/docs/openapi.yaml): one host, one bearer secret
 * key and one error body (`{ code, message }`). Pagination is a patch in
 * patches/money/.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { parse as parseYaml } from "yaml";

const root = path.resolve(import.meta.dirname, "../..");

const SCHEMA_PREFIX = "api.v1.";
const OPERATION_PREFIX = "api.v1.XMoneyAPIService.";
const REF_PREFIX = "#/components/schemas/";

/**
 * The document names every schema and operation after its protobuf package
 * (`api.v1.Payment`, `api.v1.XMoneyAPIService.CreatePayment`). Drop that
 * prefix so the SDK says `Payment` and `createPayment`.
 */
const stripPackagePrefix = (spec: any): void => {
  const schemas: Record<string, unknown> = spec.components?.schemas ?? {};
  const renamed: Record<string, unknown> = {};
  for (const [name, schema] of Object.entries(schemas)) {
    const short = name.startsWith(SCHEMA_PREFIX) ? name.slice(SCHEMA_PREFIX.length) : name;
    if (short in renamed) throw new Error(`schema ${name} collides with ${short}`);
    renamed[short] = schema;
  }
  spec.components.schemas = renamed;
  const repoint = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(repoint);
    if (node === null || typeof node !== "object") return;
    const rec = node as Record<string, unknown>;
    if (typeof rec.$ref === "string" && rec.$ref.startsWith(REF_PREFIX + SCHEMA_PREFIX)) {
      rec.$ref = REF_PREFIX + rec.$ref.slice(REF_PREFIX.length + SCHEMA_PREFIX.length);
    }
    Object.values(rec).forEach(repoint);
  };
  repoint(spec);
  for (const item of Object.values<any>(spec.paths ?? {})) {
    for (const op of Object.values<any>(item)) {
      if (typeof op?.operationId === "string" && op.operationId.startsWith(OPERATION_PREFIX)) {
        op.operationId = op.operationId.slice(OPERATION_PREFIX.length);
      }
    }
  }
};

await runOpenApiConvert({
  root,
  outDir: ".generated-specs/money",
  patchesDir: false,
  finalize: false,
  parse: (text) => parseYaml(text),
  specs: [
    {
      name: "money",
      specPath: "specs/spec-mirror-x/specs/money/openapi.yaml",
      preprocess: stripPackagePrefix,
    },
  ],
  options: {
    namespace: "com.x.money",
    serviceName: "XMoney",
    headerParams: true,
    // Every error status answers the same `{ code, message }` body, so
    // failures map to core's status classes in `XMoneyServiceErrors`.
    statusToErrorClass: {},
  },
});

await finalizeConvert({
  root,
  outDir: ".generated-specs/money",
  patchesDir: "patches/money",
  operationNaming: "as-is",
  telemetry: { system: "x-money-api", prefix: "XMoney", labelNamespace: "x_money" },
});
