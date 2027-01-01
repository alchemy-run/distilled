#!/usr/bin/env -S node --conditions=bun
/** Convert the official Instabox API by security profile and primary tag. */

import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { HTTP_STATUS_MAP } from "@distilled.cloud/core/errors";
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
// one object are an AND. A credential must satisfy an entire alternative.
const accepts = (spec: Spec, op: Record<string, any>, scheme: string) =>
  (op.security ?? spec.security ?? []).some(
    (requirement: Record<string, unknown>) =>
      Object.keys(requirement).length === 1 && Object.hasOwn(requirement, scheme),
  );

// The spec's empty security declaration also denotes interactive authorization,
// credential exchange, callbacks and separately authenticated ticket routes.
// Only these documented credential-free discovery/status GETs are public here.
const publicGets = new Set([
  "/.well-known/oauth-authorization-server",
  "/.well-known/oauth-protected-resource",
  "/.well-known/oauth-protected-resource/mcp",
  "/auth/cli/provider-choice",
  "/auth/providers",
  "/v1/openapi.json",
  "/v1/orca/keys",
  "/v1/stats",
]);

// Explicit native sign-in/claim primitives, not a browser login, OAuth
// client, credential store or refresh layer. These use their operation input
// only; neither SDK credential is sent.
const bootstrapPosts = new Set([
  "/v1/auth/agent",
  "/v1/auth/agent/token",
  "/v1/auth/device",
  "/v1/auth/device/token",
  "/v1/auth/cli/token",
  "/v1/auth/refresh",
]);

const linkGets = new Set(["/v1/machines/{id}/desktop/stream/state", "/v1/tunnels/{ticket}"]);

type Profile = "common" | "session" | "public" | "bootstrap" | "link";
const profileFor = (
  spec: Spec,
  route: string,
  method: string,
  op: Record<string, any>,
): Profile | undefined =>
  accepts(spec, op, "apiKey")
    ? "common"
    : accepts(spec, op, "bearerAuth")
      ? "session"
      : (op.security ?? spec.security ?? []).length !== 0
        ? undefined
        : method === "get" && publicGets.has(route)
          ? "public"
          : method === "post" && bootstrapPosts.has(route)
            ? "bootstrap"
            : method === "get" && linkGets.has(route)
              ? "link"
              : undefined;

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
  const groups = new Map<
    string,
    { profile: Profile; tag: string; paths: Record<string, Record<string, any>> }
  >();
  const skipped = { deprecated: 0, auth: 0, upgrade: 0 };
  for (const [route, pathItem] of Object.entries(spec.paths)) {
    for (const method of methods) {
      const op = pathItem[method];
      if (!op) continue;
      if (op.deprecated === true) {
        skipped.deprecated++;
        continue;
      }
      const profile = profileFor(spec, route, method, op);
      if (profile === undefined) {
        skipped.auth++;
        continue;
      }
      // HTTP 101 is a WebSocket upgrade, not a successful REST response.
      if (op.responses?.["101"]) {
        skipped.upgrade++;
        continue;
      }
      const tag = tagFor(route, op);
      // Keep the original API-key modules stable, and put sign-in-only and
      // credential-free operations behind clearly distinct service subpaths.
      const name = profile === "common" ? tag : `${profile}_${tag}`;
      const paths = groups.get(name)?.paths ?? {};
      const item = paths[route] ?? (pathItem.parameters ? { parameters: pathItem.parameters } : {});
      item[method] = op;
      paths[route] = item;
      groups.set(name, { profile, tag, paths });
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
  specs: [...groups.keys()].sort().map((name) => {
    const { profile, tag } = groups.get(name)!;
    const tagName = tag.charAt(0).toUpperCase() + tag.slice(1);
    return {
      name,
      specPath,
      preprocess: (spec: Spec) => ({ ...spec, paths: bucket(spec).groups.get(name)?.paths }),
      options: {
        namespace: profile === "common" ? `com.instabox.${tag}` : `com.instabox.${profile}.${tag}`,
        serviceName:
          profile === "common"
            ? tagName
            : profile.charAt(0).toUpperCase() + profile.slice(1) + tagName,
        // These profiles use shared status classes and protected error bodies.
        ...((profile === "session" || profile === "bootstrap" || profile === "link") && {
          defaultErrorStatuses: Object.keys(HTTP_STATUS_MAP),
        }),
      },
    };
  }),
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
