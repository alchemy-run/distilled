#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn LINE's OpenAPI documents into Smithy 2.0 JSON models, one
 * per API:
 *
 *   messaging             specs/spec-mirror-line/specs/messaging-api.yml
 *   channel_access_token  specs/spec-mirror-line/specs/channel-access-token.yml
 *   insight               specs/spec-mirror-line/specs/insight.yml
 *   audience              specs/spec-mirror-line/specs/manage-audience.yml
 *   liff                  specs/spec-mirror-line/specs/liff.yml
 *   module                specs/spec-mirror-line/specs/module.yml
 *   shop                  specs/spec-mirror-line/specs/shop.yml
 *
 * LINE publishes these in line/line-openapi, the source of its official
 * SDKs; the mirror keeps them as YAML, parsed here with the `yaml` package.
 * Every document is served from `https://api.line.me`. A few operations
 * (message content, rich menu images, audience uploads) declare
 * `https://api-data.line.me` in their own `servers`: they carry the server
 * name `data`, which the protocol maps to the data host from the
 * credentials.
 *
 * Patches: patches/<name>/*.json (Smithy ops on upstream names), applied by
 * finalizeConvert. The OpenAPI→Smithy converter lives in
 * `@distilled.cloud/dev/codegen/openapi`; `scripts/generate.ts` compiles the
 * models into src/services.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { parse as parseYaml } from "yaml";

const mirror = (file: string) => `specs/spec-mirror-line/specs/${file}`;

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: [
    {
      name: "messaging",
      specPath: mirror("messaging-api.yml"),
      options: {
        namespace: "com.line.messaging",
        serviceName: "LineMessaging",
        // LINE's own ids, which its SDKs use; the verbNoun heuristic would
        // turn them into `readMarkMessagesAs` and `getLoadingAnimation`.
        operationNames: {
          markMessagesAsRead: "markMessagesAsRead",
          showLoadingAnimation: "showLoadingAnimation",
        },
      },
    },
    {
      name: "channel_access_token",
      specPath: mirror("channel-access-token.yml"),
      options: { namespace: "com.line.channelaccesstoken", serviceName: "LineChannelAccessToken" },
    },
    {
      name: "insight",
      specPath: mirror("insight.yml"),
      options: { namespace: "com.line.insight", serviceName: "LineInsight" },
    },
    {
      name: "audience",
      specPath: mirror("manage-audience.yml"),
      options: { namespace: "com.line.audience", serviceName: "LineAudience" },
    },
    {
      name: "liff",
      specPath: mirror("liff.yml"),
      options: { namespace: "com.line.liff", serviceName: "LineLiff" },
    },
    {
      name: "module",
      specPath: mirror("module.yml"),
      options: { namespace: "com.line.module", serviceName: "LineModule" },
    },
    {
      name: "shop",
      specPath: mirror("shop.yml"),
      options: { namespace: "com.line.shop", serviceName: "LineShop" },
    },
  ],
  parse: (text) => parseYaml(text),
  patchesDir: "patches",
  options: {
    namespace: "com.line",
    serviceName: "Line",
    skipDeprecated: true,
    // `X-Line-Retry-Key` (push, multicast, narrowcast, broadcast) and
    // `X-Line-Delivery-Tag` (LINE notification messages) are per-call
    // inputs; the documents declare no other header parameter.
    headerParams: true,
    // Message content and rich menu images are binary responses; the
    // audience uploads send a file part.
    binaryTypes: true,
    // `pushTemplatedMessagesByPhone` answers 202 Accepted.
    successStatuses: ["200", "201", "202", "204"],
    // Operations that declare their own server. The protocol maps the name
    // to a base URL from the credentials.
    servers: { "https://api-data.line.me": "data" },
  },
});
