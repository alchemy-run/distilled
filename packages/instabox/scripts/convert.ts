#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Instabox's OpenAPI document → one Smithy model per tag in
 * .generated-specs.
 *
 * Three kinds of operation are left out: WebSocket upgrades (src/sockets.ts),
 * browser redirects (no 2xx response) and the dashboard's own routes, which
 * take only its session cookie.
 */

import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { clearModels } from "@distilled.cloud/dev/codegen/models";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const root = path.resolve(import.meta.dirname, "..");
const specPath = "specs/spec-mirror-instabox/specs/openapi.json";

interface Operation {
  readonly tags?: readonly string[];
  readonly deprecated?: boolean;
  readonly security?: ReadonlyArray<Record<string, unknown>>;
  readonly responses: Record<string, unknown>;
}
type PathItem = Record<string, unknown>;
interface Spec {
  readonly paths: Record<string, PathItem>;
}

const isOperation = (value: unknown): value is Operation =>
  typeof value === "object" && value !== null && "responses" in value;

const isApiCall = (op: Operation): boolean =>
  op.deprecated !== true &&
  Object.keys(op.responses).some((status) => status.startsWith("2")) &&
  !(
    op.security !== undefined &&
    op.security.length > 0 &&
    op.security.every((scheme) => "sessionCookie" in scheme)
  );

// The spec leaves the sandbox port routes untagged.
const tagOf = (op: Operation): string => op.tags?.[0] ?? "machines";

const pathsOf = (spec: Spec, tag: string): Spec["paths"] =>
  Object.fromEntries(
    Object.entries(spec.paths).map(([route, item]) => [
      route,
      Object.fromEntries(
        Object.entries(item).filter(
          ([, value]) => !isOperation(value) || (isApiCall(value) && tagOf(value) === tag),
        ),
      ),
    ]),
  );

const upstream = JSON.parse(await readFile(resolveSpecPath(root, specPath), "utf8")) as Spec;
const tags = new Set(
  Object.values(upstream.paths)
    .flatMap((item) => Object.values(item))
    .filter(isOperation)
    .filter(isApiCall)
    .map(tagOf),
);

clearModels(path.join(root, ".generated-specs"));
await runOpenApiConvert({
  root,
  specs: [...tags].sort().map((tag) => ({
    name: tag,
    specPath,
    preprocess: (spec: Spec) => ({ ...spec, paths: pathsOf(spec, tag) }),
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
