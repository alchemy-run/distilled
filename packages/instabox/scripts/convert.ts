#!/usr/bin/env -S node --conditions=bun
/** Convert the official Instabox API-key surface, grouped by its primary tags. */

import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { clearModels } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const root = path.resolve(import.meta.dirname, "..");
const specPath = "specs/spec-mirror-instabox/specs/openapi.json";
const methods = ["get", "post", "put", "patch", "delete", "head", "options"] as const;

type Spec = {
  readonly paths: Record<string, Record<string, any>>;
  readonly security?: ReadonlyArray<Record<string, unknown>>;
};

// The OpenAPI security array is an OR of requirement objects; keys inside
// one object are an AND. Only a standalone API-key alternative is supported.
// Cookie, OAuth and ticket-only routes belong to different credential surfaces.
const acceptsApiKey = (spec: Spec, op: Record<string, any>) =>
  (op.security ?? spec.security ?? []).some(
    (requirement: Record<string, unknown>) =>
      Object.keys(requirement).length === 1 && Object.hasOwn(requirement, "apiKey"),
  );

const tagFor = (route: string, op: Record<string, any>) => {
  if (typeof op.tags?.[0] === "string") return op.tags[0];
  // Public-port management is untagged in the upstream API.
  if (
    route === "/v1/ports" ||
    /^\/v1\/machines\/\{id\}\/port(?:s(?:\/\{port\})?|-agent)$/.test(route)
  ) {
    return "machines";
  }
  throw new Error(`Untagged Instabox operation: ${route}`);
};

const bucket = (spec: Spec) => {
  const groups = new Map<string, Record<string, Record<string, any>>>();
  const skipped = { deprecated: 0, auth: 0, upgrade: 0, unmodeledStream: 0 };
  for (const [route, pathItem] of Object.entries(spec.paths)) {
    for (const method of methods) {
      const op = pathItem[method];
      if (!op) continue;
      if (op.deprecated === true) {
        skipped.deprecated++;
        continue;
      }
      if (!acceptsApiKey(spec, op)) {
        skipped.auth++;
        continue;
      }
      // HTTP 101 is a WebSocket upgrade, not a successful REST response.
      if (op.responses?.["101"]) {
        skipped.upgrade++;
        continue;
      }
      // A stream-only response whose item schema is just text/event-stream's
      // wire text cannot become a normal REST operation. In particular the
      // desktop watch's terminal event has no documented JSON data contract.
      const content = op.responses?.["200"]?.content;
      if (
        content?.["text/event-stream"]?.schema?.type === "string" &&
        Object.keys(content).length === 1
      ) {
        skipped.unmodeledStream++;
        continue;
      }
      const tag = tagFor(route, op);
      const paths = groups.get(tag) ?? {};
      const item = paths[route] ?? (pathItem.parameters ? { parameters: pathItem.parameters } : {});
      item[method] = op;
      paths[route] = item;
      groups.set(tag, paths);
    }
  }
  return { groups, skipped };
};

const upstream = JSON.parse(await readFile(resolveSpecPath(root, specPath), "utf8")) as Spec;
const { groups, skipped } = bucket(upstream);
console.log("Instabox excluded operations:", skipped);
clearModels(path.join(root, ".generated-specs"));
await runOpenApiConvert({
  root,
  specs: [...groups.keys()].sort().map((tag) => ({
    name: tag,
    specPath,
    preprocess: (spec: Spec) => ({ ...spec, paths: bucket(spec).groups.get(tag) }),
    options: {
      namespace: `com.instabox.${tag}`,
      serviceName: tag.charAt(0).toUpperCase() + tag.slice(1),
    },
  })),
  options: {
    namespace: "com.instabox",
    serviceName: "Instabox",
    skipDeprecated: true,
    headerParams: true,
    binaryTypes: true,
    constEnums: true,
    successStatuses: ["200", "201", "202", "204", "206"],
    responseHeaders: [
      "Accept-Ranges",
      "Content-Range",
      "ETag",
      "X-Instabox-File-Mode",
      "X-Instabox-File-Path",
    ],
  },
});
