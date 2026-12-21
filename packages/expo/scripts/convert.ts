#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Expo Push Service reference → one Smithy JSON model in
 * .generated-specs.
 *
 *   push   Markdown  specs/spec-mirror-expo-eas/specs/push/_manifest.json
 *                    (+ the page beside it)
 *          → .generated-specs/push.json
 *          patches: patches/push/*.json (Smithy)
 *
 * Expo publishes no OpenAPI document for its push API. The spec mirror saves
 * the Markdown twin of "Send notifications with the Expo Push Service", and
 * `docs-to-openapi.ts` reads it into one OpenAPI document; the shared
 * OpenAPI → Smithy conversion takes it from there. Where the page is wrong or
 * incomplete, the fix is a patch in patches/push/.
 *
 * The EAS GraphQL API is a Query SDK: scripts/convert-graphql.ts.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-expo-eas/specs/push/_manifest.json";

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "push",
      specPath: MANIFEST,
      preprocess: () => {
        const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));
        for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);
        return docs.spec;
      },
    },
  ],
  options: {
    namespace: "host.exp.push",
    serviceName: "ExpoPush",
    // The SDK names the page's `/send` and `/getReceipts` as Expo's Node
    // client does (`sendPushNotificationsAsync`, `getPushNotificationReceiptsAsync`).
    operationNames: {
      send: "sendPushNotifications",
      getReceipts: "getPushNotificationReceipts",
    },
  },
});
