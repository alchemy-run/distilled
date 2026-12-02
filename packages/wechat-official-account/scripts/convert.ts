#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the WeChat Official Account API reference → one Smithy JSON model
 * in .generated-specs.
 *
 * Input:  specs/spec-mirror-wechat-official-account/specs/_manifest.json
 *         (+ the Chinese and English pages beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/wechat-official-account.json
 *
 * WeChat publishes no OpenAPI document. The spec mirror saves the Markdown
 * twin of every API reference page, and `docs-to-openapi.ts` reads them into
 * one OpenAPI document (see that file for how each page is read); the shared
 * OpenAPI → Smithy conversion takes it from there. Where the reference is
 * wrong or incomplete, the fix is a patch in patches/.
 */
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-wechat-official-account/specs/_manifest.json";

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "wechat-official-account",
      specPath: MANIFEST,
      // The manifest only lists the pages; read them from the same directory.
      preprocess: () => {
        for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);
        return docs.spec;
      },
    },
  ],
  patchesDir: "patches",
  options: {
    namespace: "com.qq.weixin.mp",
    serviceName: "WeChatOfficialAccount",
    // The reference declares no error per HTTP status: WeChat answers a
    // failure with HTTP 200 and a non-zero `errcode` in the body, which the
    // protocol reads.
    statusToErrorClass: {},
    // `formdata` parameters are multipart file parts.
    binaryTypes: true,
  },
});
