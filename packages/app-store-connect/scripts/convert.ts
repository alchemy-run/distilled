#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- Apple's OpenAPI document -> one Smithy JSON model per resource.
 *
 * Input:  specs/spec-mirror-app-store-connect/specs/openapi.json, patches/
 * Output: .generated-specs/<resource>.json (in memory under generate)
 *
 * Apple publishes one 7.8 MB document. Every operation is tagged with its
 * resource (`Apps`, `BetaGroups`), and each resource becomes one module, so a
 * program loads only the types of the resources it uses.
 *
 * The rules below follow the document's JSON:API structure. A correction to
 * one shape is a patch in patches/<resource>/.
 *
 * Ported from https://github.com/utopyin/appstoreconnect-sdk (Apache-2.0).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import { convertOpenApiToSmithy } from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { operationName } from "./operation-names.ts";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, ".generated-specs");

const METHODS = ["get", "post", "put", "patch", "delete"] as const;
const JSON_TYPE = "application/json";

type Method = (typeof METHODS)[number];
type Model = ReturnType<typeof convertOpenApiToSmithy>;

const specPath = resolveSpecPath(root, "specs/spec-mirror-app-store-connect/specs/openapi.json");
const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));

/** Require in `schema` what every one of `cases` requires, at any depth. */
const requireCommon = (schema: any, cases: any[]): void => {
  const required = Object.keys(schema.properties ?? {}).filter((name) =>
    cases.every((option) => option?.required?.includes(name)),
  );
  if (required.length > 0) {
    schema.required = [...new Set([...(schema.required ?? []), ...required])];
  }
  for (const [name, property] of Object.entries<any>(schema.properties ?? {})) {
    requireCommon(
      property,
      cases.map((option) => option?.properties?.[name]),
    );
  }
};

/**
 * Drop an `anyOf` that stands next to `properties`. Its cases only say which
 * of those properties go together (a placement has an image or a video), and
 * conversion would keep the cases and lose the properties. What every case
 * requires stays required; Apple checks the rest.
 */
const dropRefinements = (node: any): void => {
  if (typeof node !== "object" || node === null) return;
  if (Array.isArray(node.anyOf) && node.properties !== undefined) {
    requireCommon(node, node.anyOf);
    delete node.anyOf;
  }
  for (const child of Object.values(node)) dropRefinements(child);
};
dropRefinements(spec.components.schemas);

/** `GET /v1/apps/{id}/builds` is documented at `.../get-v1-apps-_id_-builds`. */
const docsUrl = (method: Method, route: string): string =>
  `https://developer.apple.com/documentation/appstoreconnectapi/${method}${route
    .replaceAll("/", "-")
    .replace(/[{}]/g, "_")
    .toLowerCase()}`;

/**
 * Leave one media type per success response, the one the SDK reads, and
 * return the `Accept` it takes when that is not JSON.
 *
 * - JSON next to another type (price points also come as CSV): JSON.
 * - `application/vnd.apple.*+json`: JSON, under its own `Accept`.
 * - Anything else (gzip reports, CSV codes): a binary download.
 */
const normalizeResponse = (response: any): string | undefined => {
  const content: Record<string, any> = response.content ?? {};
  const types = Object.keys(content);
  if (types.length === 0) return undefined;
  if (JSON_TYPE in content) {
    response.content = { [JSON_TYPE]: content[JSON_TYPE] };
    return undefined;
  }
  if (types.length > 1) throw new Error(`cannot choose between media types ${types.join(", ")}`);
  const type = types[0]!;
  response.content = type.endsWith("+json")
    ? { [JSON_TYPE]: content[type] }
    : { [type]: { schema: { type: "string", format: "binary" } } };
  return type;
};

/** The component a success response's JSON schema refers to. */
const responseSchema = (response: any): any => {
  const ref: string | undefined = response.content?.[JSON_TYPE]?.schema?.$ref;
  return ref && spec.components.schemas[ref.slice(ref.lastIndexOf("/") + 1)];
};

/**
 * A related resource that does not exist answers `200 { "data": null }`: a
 * build without a beta review submission, for one. The document reuses the
 * response of the resource itself, where `data` is always there, so these
 * operations get a response of their own.
 */
const allowNoData = (response: any): void => {
  const schema = responseSchema(response);
  const data = schema?.properties?.data;
  if (data === undefined) throw new Error("a to-one response has no `data`");
  response.content[JSON_TYPE].schema = {
    ...schema,
    properties: {
      ...schema.properties,
      data: "$ref" in data ? { allOf: [data], nullable: true } : { ...data, nullable: true },
    },
  };
};

/** The links of a relationship: those of a document, and the resource it leads to. */
for (const name of ["DocumentLinks", "PagedDocumentLinks"]) {
  const links = spec.components.schemas[name];
  spec.components.schemas[`Relationship${name}`] = {
    ...links,
    properties: {
      ...links.properties,
      related: { type: "string", format: "uri-reference" },
    },
  };
}

/**
 * `GET .../relationships/builds` also links to the builds themselves, as
 * `links.related`, which the document leaves out. Live responses have it
 * unless `data` is null (2026-12-24, 56 of 74 responses).
 */
const allowRelatedLink = (response: any): void => {
  const properties = responseSchema(response)?.properties;
  if (properties?.links === undefined) throw new Error("a relationship response has no `links`");
  properties.links = {
    $ref: properties.links.$ref.replace(/schemas\/(?!Relationship)/, "schemas/Relationship"),
  };
};

/** Whether a success response is a page: its `links` have a `next`. */
const isPage = (response: any): boolean =>
  /\/(Relationship)?PagedDocumentLinks$/.test(
    responseSchema(response)?.properties?.links?.$ref ?? "",
  );

/** `"GET /v1/apps"` -> the `Accept` header, for operations that need one. */
const accepts = new Map<string, string>();
const buckets = new Map<string, Record<string, any>>();

for (const [route, item] of Object.entries<any>(spec.paths)) {
  for (const method of METHODS) {
    const op = item[method];
    if (!op || op.deprecated) continue;
    const id = `${method.toUpperCase()} ${route}`;

    op.description ??= `[${id}](${docsUrl(method, route)})`;

    for (const [status, response] of Object.entries<any>(op.responses)) {
      if (!status.startsWith("2")) continue;
      const accept = normalizeResponse(response);
      if (accept !== undefined) accepts.set(id, accept);
      if (method === "get" && route.includes("/relationships/")) allowRelatedLink(response);
      if (/_getToOne(Related|Relationship)$/.test(op.operationId) && accept === undefined) {
        allowNoData(response);
      }
      // The document leaves out the parameter that `links.next` carries.
      if (isPage(response)) {
        op.parameters.push({
          name: "cursor",
          in: "query",
          description:
            "where the page starts: the `cursor` in the previous page's `links.next`. `.pages()` and `.items()` send it for you",
          schema: { type: "string" },
        });
      }
    }

    // The first tag is the resource; metrics operations also carry `Metrics`.
    const tag: string | undefined = op.tags?.[0];
    if (tag === undefined) throw new Error(`${id} has no tag, so no module to go in`);
    const resource = tag.charAt(0).toLowerCase() + tag.slice(1);
    const paths = buckets.get(resource) ?? {};
    buckets.set(resource, paths);
    paths[route] ??= { parameters: item.parameters ?? [] };
    paths[route][method] = op;
  }
}

/**
 * Finish a converted model with what OpenAPI conversion has no option for:
 * query members under Apple's own names (`"filter[bundleId]"`, not
 * `filter_bundleId_`), the `Accept` headers and pagination.
 */
const finishModel = (model: Model): void => {
  for (const op of Object.values<any>(model.shapes)) {
    if (op.type !== "operation") continue;
    const http = op.traits["smithy.api#http"];
    const accept = accepts.get(`${http.method} ${http.uri}`);
    if (accept !== undefined) http.accept = accept;

    const input = model.shapes[op.input?.target];
    if (!input?.members) continue;
    input.members = Object.fromEntries(
      Object.entries<any>(input.members).map(([name, member]) => [
        member.traits?.["smithy.api#httpQuery"] ?? name,
        member,
      ]),
    );
    if ("cursor" in input.members) {
      op.traits["smithy.api#paginated"] = {
        mode: "cursor",
        inputToken: "cursor",
        outputToken: "links.next",
        items: "data",
        ...("limit" in input.members ? { pageSize: "limit" } : {}),
      };
    }
  }
};

clearModels(outDir);
for (const resource of [...buckets.keys()].sort()) {
  const model = convertOpenApiToSmithy(
    { ...spec, paths: buckets.get(resource) },
    {
      namespace: `com.apple.appstoreconnect.${resource}`,
      serviceName: resource,
      deferNaming: true,
      operationNames: operationName,
      binaryTypes: true,
      // Every failure has one body, `{ errors: [...] }`, whatever the
      // operation, so the status errors are declared once, on the service
      // (src/errors.ts).
      statusToErrorClass: {},
      // `assetToken` names an uploaded image, it grants nothing.
      notSecretNouns: ["token"],
    },
  );
  finishModel(model);
  writeModel(path.join(outDir, `${resource}.json`), model);
}

await finalizeConvert({
  root,
  outDir,
  operationNaming: "as-is",
  telemetry: {
    system: "appstoreconnect-api",
    prefix: "AppStoreConnect",
    labelNamespace: "appstoreconnect",
    // Apple's request ID. An older response had it as `x-request-id`.
    responseHeaders: ["x-apple-jingle-correlation-key", "x-request-id"].map((header) => ({
      header,
      name: `http.response.header.${header}`,
      transform: "list",
    })),
  },
});
