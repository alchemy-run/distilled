#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Expo Push Service reference → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-expo-push/specs/_manifest.json  (+ the page
 *         beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/push.json
 *
 * Expo publishes no OpenAPI document for its push API. The spec mirror saves
 * the Markdown twin of "Send notifications with the Expo Push Service", and
 * `docs-to-openapi.ts` reads it into one OpenAPI document (see that file for
 * how the page is read); the shared OpenAPI → Smithy conversion takes it
 * from there. Where the page is wrong or incomplete, the fix is a patch in
 * patches/.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-expo-push/specs/_manifest.json";

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "push",
      specPath: MANIFEST,
      // The manifest only lists the page; read it from the same directory.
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
    // The page's endpoints are `/send` and `/getReceipts`; the SDK names
    // them as Expo's own Node client does (`sendPushNotificationsAsync`,
    // `getPushNotificationReceiptsAsync` in expo/expo-server-sdk-node).
    operationNames: {
      send: "sendPushNotifications",
      getReceipts: "getPushNotificationReceipts",
    },
  },
});
