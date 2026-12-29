#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn TikTok's API for Business OpenAPI files into one Smithy
 * 2.0 JSON model.
 *
 * Input:  specs/spec-mirror-tiktok-business/specs/yml_files/*.yml  (spec
 *         submodule — one OpenAPI 3.0 document per endpoint, from
 *         https://github.com/tiktok/tiktok-business-api-sdk/tree/main/yml_files)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/tiktok-business.json
 *
 * The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; this script is TikTok's pipeline
 * config. It merges the endpoint files into one document and normalizes
 * how every file writes three things:
 *
 *  - Paths: the files give them relative to the API version
 *    (`/advertiser/info/`); the protocol puts the base URL and version
 *    (`https://business-api.tiktok.com/open_api/v1.3`) in front. The
 *    files' `servers` (a host without a scheme) are dropped.
 *  - Auth: every file declares the `Access-Token` header as a parameter
 *    (most of them `in: query`; TikTok's own SDKs send it as a header).
 *    The credentials send it on every call, so the parameter is dropped.
 *  - Parameters: the files type a list- or object-valued query parameter
 *    through `content: { application/json: { schema } }`. The converter
 *    reads `schema`, so the schema moves there; the protocol sends the
 *    value JSON-encoded, as TikTok's own SDKs do.
 *
 * Operation names: each file's `operationId` is a title (`Advertiser Info`).
 * The file name is the method name TikTok's own SDKs use
 * (`advertiser_info`); the converter's verbNoun naming reorders it where it
 * can (`report_integrated_get` → `getReportIntegrated`).
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { parse as parseYaml } from "yaml";

const ROOT = path.resolve(import.meta.dirname, "..");
const SPEC_DIR = "specs/spec-mirror-tiktok-business/specs/yml_files";
const METHODS = ["get", "put", "post", "patch", "delete"] as const;

/** `report_integrated_get` → `ReportIntegratedGet`. */
const pascal = (snake: string): string =>
  snake
    .split("_")
    .filter((s) => s !== "")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("");

/** A parameter typed through `content` gets that schema as its `schema`. */
const normalizeParameter = (param: any): any => {
  if (param?.schema !== undefined || param?.content === undefined) return param;
  const media = param.content["application/json"] ?? Object.values<any>(param.content)[0];
  const { content: _content, ...rest } = param;
  return { ...rest, schema: media?.schema ?? {} };
};

/** Every endpoint file, merged into one OpenAPI document. */
const mergeEndpointFiles = async (): Promise<unknown> => {
  const dir = resolveSpecPath(ROOT, SPEC_DIR);
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".yml")).sort();
  if (files.length === 0) throw new Error(`no endpoint files in ${dir}`);
  const paths: Record<string, Record<string, unknown>> = {};
  let openapi: string | undefined;
  for (const file of files) {
    const doc: any = parseYaml(await fs.readFile(path.join(dir, file), "utf8"));
    if (typeof doc?.openapi !== "string" || doc.paths === undefined) {
      throw new Error(`${file} is not an OpenAPI document`);
    }
    openapi ??= doc.openapi;
    if (doc.components !== undefined && Object.keys(doc.components).length > 0) {
      throw new Error(`${file} has components, which the merge does not carry over`);
    }
    const name = pascal(file.replace(/\.yml$/, ""));
    for (const [route, item] of Object.entries<any>(doc.paths)) {
      for (const method of METHODS) {
        const op = item?.[method];
        if (op === undefined) continue;
        const target = (paths[route] ??= {});
        if (target[method] !== undefined) {
          throw new Error(`${method.toUpperCase()} ${route} is in more than one file (${file})`);
        }
        target[method] = {
          ...op,
          operationId: name,
          parameters: (op.parameters ?? [])
            .filter((p: any) => String(p?.name).toLowerCase() !== "access-token")
            .map(normalizeParameter),
        };
      }
    }
  }
  return {
    openapi: openapi ?? "3.0.1",
    info: { title: "TikTok API for Business", version: "v1.3" },
    paths,
  };
};

await runOpenApiConvert({
  root: ROOT,
  specs: [
    {
      name: "tiktok-business",
      // The merged document replaces what this file holds.
      specPath: "specs/spec-mirror-tiktok-business/specs/_manifest.json",
      preprocess: () => mergeEndpointFiles(),
    },
  ],
  patchesDir: "patches",
  options: {
    namespace: "com.tiktok.business",
    serviceName: "TiktokBusiness",
    binaryTypes: true,
    // Failures come back as a `code` in the body, read by src/protocol.ts.
    statusToErrorClass: {},
  },
});
