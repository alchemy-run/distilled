#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Mastodon API reference → one Smithy JSON model in
 * .generated-specs.
 *
 * Input:  specs/spec-mirror-mastodon/specs/_manifest.json  (+ the method and
 *         entity pages beside it)
 *         patches/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/mastodon.json
 *
 * Mastodon publishes no OpenAPI document. The spec mirror saves the Markdown
 * source of every reference page, and `docs-to-openapi.ts` reads them into
 * one OpenAPI document (see that file for how each page is read); the shared
 * OpenAPI → Smithy conversion takes it from there. Where the reference is
 * wrong or incomplete, the fix is a patch in patches/.
 *
 * Every Mastodon server serves the same API under its own host, so the model
 * carries no base URL; the protocol takes it from the credentials.
 *
 * List methods page through the `Link` response header: each response links
 * the next page with a `max_id` (`<...?max_id=109406336446186031>;
 * rel="next"`). Every GET that takes `max_id` and returns an array is
 * stamped with core's link pagination on `max_id`, with `limit` as the page
 * size.
 */

import * as path from "node:path";
import { readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { docsToOpenApi } from "./docs-to-openapi.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-mastodon/specs/_manifest.json";
const modelPath = path.join(root, ".generated-specs", "mastodon.json");

const docs = docsToOpenApi(path.dirname(resolveSpecPath(root, MANIFEST)));

await runOpenApiConvert({
  root,
  specs: [
    {
      name: "mastodon",
      specPath: MANIFEST,
      // The manifest only lists the pages; the document is read from them.
      preprocess: () => {
        for (const warning of docs.warnings) console.log(`   ⚠️  ${warning}`);
        return docs.spec;
      },
    },
  ],
  // The finalizeConvert below applies the patches, after the pagination stamp.
  patchesDir: false,
  finalize: false,
  options: {
    namespace: "org.joinmastodon",
    serviceName: "Mastodon",
    skipDeprecated: true,
    // No per-operation status errors: the pages describe each failure in
    // prose, and every status maps through core's shared classes
    // (`MastodonServiceErrors`).
    statusToErrorClass: {},
    // `Idempotency-Key` on `POST /api/v1/statuses`.
    headerParams: true,
    // Media and avatar uploads are multipart file parts.
    binaryTypes: true,
    // The names come from each method's title on its page
    // (`Post a new status` → `postNewStatus`); keep them as written.
    operationNaming: "as-is",
    // Titles that do not name their method, or that two methods share.
    operationNames: {
      // `## Test`.
      "POST /api/v1/admin/canonical_email_blocks/test": "adminTestCanonicalEmailBlock",
      // `## Update a domain block`, on the IP blocks page.
      "PUT /api/v1/admin/ip_blocks/{id}": "adminUpdateIpBlock",
      // `## Get the number of unread notifications`, on both notification pages.
      "GET /api/v1/notifications/unread_count": "getNumberOfUnreadNotifications",
      "GET /api/v2/notifications/unread_count": "getNumberOfUnreadNotificationGroups",
    },
  },
});

const query = (member: any): string | undefined => member?.traits?.["smithy.api#httpQuery"];

/** `types[]` → `types`, `source[privacy]` → `source_privacy`: the TS name of a bracketed wire name. */
const bracketMember = (wire: string): string =>
  wire
    .replace(/\[\]$/, "")
    .replace(/\]\[|\[/g, "_")
    .replace(/\]/g, "")
    .replace(/[^A-Za-z0-9_]/g, "_");

const model = readModel(modelPath) as { shapes: Record<string, any> };
for (const shape of Object.values<any>(model.shapes)) {
  // Query and multipart members keep their bracketed wire names (`types[]`,
  // `source[privacy]`, as Rails reads them) under plain TS names.
  if (shape.type === "structure" && shape.members) {
    const renamed: Record<string, any> = {};
    for (const [member, def] of Object.entries<any>(shape.members)) {
      const wire = query(def) ?? def.traits?.["smithy.api#jsonName"];
      const tsName = typeof wire === "string" && wire.includes("[") ? bracketMember(wire) : member;
      renamed[tsName in renamed ? member : tsName] = def;
    }
    shape.members = renamed;
  }
}
for (const op of Object.values<any>(model.shapes)) {
  if (op.type !== "operation" || op.traits?.["smithy.api#http"]?.method !== "GET") continue;
  const input = Object.values<any>(model.shapes[op.input?.target]?.members ?? {});
  if (!input.some((m) => query(m) === "max_id")) continue;
  const output = Object.entries<any>(model.shapes[op.output?.target]?.members ?? {});
  const lists = output.filter(([, m]) => model.shapes[m.target]?.type === "list");
  if (lists.length !== 1 || output.length !== 1) continue;
  op.traits = {
    ...op.traits,
    "smithy.api#paginated": {
      mode: "link",
      inputToken: "max_id",
      ...(input.some((m) => query(m) === "limit") ? { pageSize: "limit" } : {}),
      items: lists[0]![0],
    },
  };
}
writeModel(modelPath, model);

await finalizeConvert({
  root,
  operationNaming: "as-is",
  // One model: its patches are patches/*.json.
  patchesFor: () => "",
  include: (resource) => resource === "mastodon",
});
