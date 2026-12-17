#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Viber API reference → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-viber/specs/_manifest.json  (+ the page files
 *         beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/viber.json
 *
 * Viber publishes no OpenAPI document. The spec mirror transcribes the REST
 * Bot API and Channels Post API reference pages, and `docs-to-openapi.ts`
 * reads them into one OpenAPI document (see that file for how each page is
 * read); the shared OpenAPI → Smithy conversion takes it from there. Where
 * the reference is wrong or incomplete, the fix is a patch in patches/.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi, operationName } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-viber/specs/_manifest.json";

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "viber",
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
    namespace: "com.viber.chatapi",
    serviceName: "Viber",
    // The reference declares no error per method: every answer is HTTP 200
    // with `{ status, status_message }`, and a `status` other than 0 is the
    // failure, which the protocol reads (src/protocol.ts).
    statusToErrorClass: {},
    // Viber's methods are snake_case (`send_message`); the SDK names them in
    // camelCase (`sendMessage`), and the callbacks `<event>Callback`.
    operationNames: Object.fromEntries([
      ...docs.methods.map((method) => [method, operationName(method)]),
      ...docs.events.map((event) => [`${event}_callback`, operationName(`${event}_callback`)]),
    ]),
  },
});
