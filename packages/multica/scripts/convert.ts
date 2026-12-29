#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Multica's official TypeScript API client → one Smithy JSON model
 * in .generated-specs.
 *
 * Input:  specs/spec-mirror-multica/specs/_manifest.json  (+ the client and
 *         type files beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/multica.json
 *
 * Multica publishes no OpenAPI document for its main REST API. The spec
 * mirror saves `ApiClient` (packages/core/api/client.ts in
 * multica-ai/multica), the typed client Multica's own apps use, and
 * `client-to-openapi.ts` reads it into one OpenAPI document (see that file
 * for how each method is read); the shared OpenAPI → Smithy conversion takes
 * it from there. Where the client is wrong or incomplete, the fix is a patch
 * in patches/.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { clientToOpenApi } from "./client-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-multica/specs/_manifest.json";

/**
 * Multica's docs name the workspace of a call with the `X-Workspace-ID`
 * header (apps/docs/content/docs/auth-tokens.mdx, "Using a PAT in API
 * requests"); the server resolves it in its workspace middleware. The client
 * sets it from app state, so its methods do not show it: every `/api/`
 * operation gets it as an optional member, which wins over the default
 * workspace in the credentials (src/protocol.ts).
 */
const WORKSPACE_HEADER = {
  name: "X-Workspace-ID",
  in: "header",
  required: false,
  description:
    "The workspace this call acts on. Defaults to the credentials' workspace (MULTICA_WORKSPACE_ID).",
  schema: { type: "string" },
};

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "multica",
      specPath: MANIFEST,
      // The manifest only lists the files; read the client from the same directory.
      preprocess: () => {
        const client = clientToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));
        for (const warning of client.warnings) console.log(`   ⚠️  ${warning}`);
        const paths = client.spec.paths as Record<string, Record<string, any>>;
        for (const [uri, item] of Object.entries(paths)) {
          if (!uri.startsWith("/api/")) continue;
          for (const operation of Object.values(item)) {
            operation.parameters = [...(operation.parameters ?? []), WORKSPACE_HEADER];
          }
        }
        return client.spec;
      },
    },
  ],
  options: {
    namespace: "ai.multica.api",
    serviceName: "Multica",
    headerParams: true,
  },
});
