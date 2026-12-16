#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Telegram Bot API reference → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-telegram/specs/_manifest.json  (+ the method and
 *         type pages beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/telegram.json
 *
 * Telegram publishes no OpenAPI document. The spec mirror saves the Markdown
 * twin of every reference page, and `docs-to-openapi.ts` reads them into one
 * OpenAPI document (see that file for how each page is read); the shared
 * OpenAPI → Smithy conversion takes it from there. Where the reference is
 * wrong or incomplete, the fix is a patch in patches/.
 *
 * Every method is `POST /<method>` under `https://api.telegram.org/bot<token>`,
 * so the model carries no base URL; the protocol builds it from the
 * credentials.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-telegram/specs/_manifest.json";

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "telegram",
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
    namespace: "org.telegram.bot",
    serviceName: "Telegram",
    // The reference lists no error per method: every failure is the
    // `{ ok: false, error_code, description }` envelope with the HTTP status
    // `error_code` names, which the protocol maps through core's shared
    // status classes.
    statusToErrorClass: {},
    // `InputFile` parameters are multipart file parts.
    binaryTypes: true,
    // The methods' own names are already verbNoun (`getMe`, `sendMessage`);
    // the reorder heuristic would turn `declineSuggestedPost` into
    // `postDeclineSuggested`. Keep every method's name as Telegram spells it.
    operationNames: Object.fromEntries(docs.methods.map((method) => [method, method])),
  },
});
