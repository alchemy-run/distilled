#!/usr/bin/env -S node --conditions=bun
/**
 * convert — turn the Dropbox OpenAPI spec into one Smithy 2.0 JSON model per
 * Dropbox namespace.
 *
 * Input:  specs/spec-mirror-dropbox/specs/openapi.yaml  (spec submodule — YAML,
 *         parsed with the `yaml` package)
 *         patches/<module>/*.json  (RFC-6902 ops on that module's model)
 * Output: .generated-specs/<module>.json, one per namespace (`files`,
 *         `sharing`, `team`, `file-properties`, ...)
 *
 * Dropbox's routes are `POST /2/<namespace>/<route>`, and its own SDKs group
 * operations the same way (`files`, `sharing`, `team`, ...). Each namespace
 * is its own model, so its own module and subpath
 * (`@distilled.cloud/dropbox/files`), and an operation is named by its route
 * inside the namespace: `/2/files/list_folder/continue` is
 * `Files.listFolderContinue`, as in Dropbox's documentation. A route that is
 * a reserved word keeps its capital (`FileRequests.Delete`, `Files.Export`),
 * as the generator does for GitHub's `Gists.Delete`.
 *
 * The content endpoints (upload, download, thumbnails) run on
 * `content.dropboxapi.com` and the long-poll on `notify.dropboxapi.com`; the
 * spec says so in each operation's `servers`, and the protocol maps the names
 * below to base URLs from the credentials (src/protocol.ts `baseUrlFor`).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { parse as parseYaml } from "yaml";

const root = path.resolve(import.meta.dirname, "..");
const SPEC_PATH = "specs/spec-mirror-dropbox/specs/openapi.yaml";

/** The namespace of a route (`/2/files/upload` → `files`). */
const namespaceOf = (route: string): string | undefined => /^\/2\/([^/]+)\//.exec(route)?.[1];

/** `file_properties` → `file-properties`: the module and subpath name. */
const moduleOf = (namespace: string): string => namespace.replace(/_/g, "-");

/** `file_properties` → `FileProperties`. */
const pascal = (s: string): string =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");

// The spec is 3.8 MB of YAML: parse it once and give each module a copy.
let parsed: unknown;
const parseOnce = (text: string): unknown => structuredClone((parsed ??= parseYaml(text)));

// The namespaces come from the spec itself, so a new one becomes a module.
const spec = parseOnce(fs.readFileSync(resolveSpecPath(root, SPEC_PATH), "utf8")) as {
  readonly paths: Record<string, unknown>;
};
const namespaces = [
  ...new Set(Object.keys(spec.paths).flatMap((route) => namespaceOf(route) ?? [])),
].sort();

await runOpenApiConvert({
  root,
  specs: namespaces.map((namespace) => ({
    name: moduleOf(namespace),
    specPath: SPEC_PATH,
    preprocess: (spec: { paths: Record<string, unknown> }) => {
      spec.paths = Object.fromEntries(
        Object.entries(spec.paths).filter(([route]) => namespaceOf(route) === namespace),
      );
    },
    options: {
      namespace: `com.dropbox.${namespace}`,
      serviceName: pascal(namespace),
    },
  })),
  parse: parseOnce,
  options: {
    // Overridden per module above.
    namespace: "com.dropbox",
    serviceName: "Dropbox",
    skipDeprecated: true,
    // `/2/files/list_folder/continue` → `ListFolderContinue` in `files`.
    operationNames: (_, { path: route }) => pascal(route.split("/").slice(3).join("_")),
    // `Dropbox-API-Arg` on the content endpoints, and the
    // `Dropbox-API-Select-User` / `-Select-Admin` / `-Path-Root` headers
    // that pick the member or root a call acts on.
    headerParams: true,
    // Upload bodies and download results are raw bytes.
    binaryTypes: true,
    // A content endpoint returns its metadata in this header next to the bytes.
    responseHeaders: ["Dropbox-API-Result"],
    servers: {
      "https://content.dropboxapi.com": "content",
      "https://notify.dropboxapi.com": "notify",
    },
  },
});
