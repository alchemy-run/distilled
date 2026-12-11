#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Bluesky's Lexicon documents → one Smithy JSON model per NSID
 * group in .generated-specs.
 *
 * Input:  specs/spec-mirror-bluesky/specs/_manifest.json (+ the Lexicon
 *         documents beside it, from bluesky-social/atproto and
 *         bluesky-social/bsky)
 *         patches/<service>/*.json  (RFC-6902 patches to the Smithy model)
 * Output: .generated-specs/<service>.json (`bsky-feed`, `atproto-repo`,
 *         `chat-convo`, ...)
 *
 * Bluesky publishes no OpenAPI document: the Lexicons are the API's
 * description. `./lexicon.ts` reads them into one OpenAPI document per NSID
 * group, and the shared OpenAPI → Smithy conversion takes it from there.
 * Two XRPC conventions that OpenAPI can't express are added to the Smithy
 * model here, for every method alike:
 *
 *   • errors: each name in a method's `errors` list becomes an error shape
 *     matched on the body's `error` member (`{ "error": "RecordNotFound" }`),
 *     whatever the status (XRPC servers answer them with 400 or 401).
 *   • pagination: a query with a `cursor` parameter whose output has a
 *     `cursor` and an array member pages by cursor (`limit` is the page
 *     size).
 */

import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import {
  convertOpenApiToSmithy,
  ERROR_MATCHERS_TRAIT,
  type SmithyModel,
} from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { groupMethods, groupToOpenApi, readLexicons, unionMembers } from "./lexicon.ts";

const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = "specs/spec-mirror-bluesky/specs/_manifest.json";
const outDir = path.join(root, ".generated-specs");

const docs = readLexicons(path.dirname(resolveSpecPath(root, MANIFEST)));
const unions = unionMembers(docs);
const groups = groupMethods(docs);

const pascal = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Error names that core's status classes already use; prefixed with `Xrpc`. */
const CORE_ERROR_NAMES = new Set([
  "Unauthorized",
  "Forbidden",
  "NotFound",
  "BadRequest",
  "Conflict",
  "UnprocessableEntity",
  "TooManyRequests",
  "Locked",
  "InternalServerError",
  "BadGateway",
  "ServiceUnavailable",
  "GatewayTimeout",
]);

/** Model each method's declared XRPC errors (see the module comment). */
const addXrpcErrors = (model: SmithyModel, spec: any, namespace: string): void => {
  for (const item of Object.values<any>(spec.paths)) {
    for (const operation of Object.values<any>(item)) {
      const errors: { name: string; description?: string }[] = operation["x-xrpc-errors"];
      if (errors.length === 0) continue;
      const shape = model.shapes[`${namespace}#${pascal(operation.operationId)}`];
      if (shape?.type !== "operation") {
        throw new Error(`${operation["x-xrpc-nsid"]}: no operation shape to attach errors to`);
      }
      for (const error of errors) {
        const name = CORE_ERROR_NAMES.has(error.name) ? `Xrpc${error.name}` : error.name;
        const id = `${namespace}#${name}`;
        const existing = model.shapes[id];
        if (existing !== undefined && existing.traits?.["smithy.api#error"] === undefined) {
          throw new Error(`${operation["x-xrpc-nsid"]}: error ${name} clashes with a schema`);
        }
        model.shapes[id] ??= {
          type: "structure",
          members: {},
          traits: {
            "smithy.api#error": "client",
            "smithy.api#documentation": `The XRPC error \`${error.name}\`.${error.description ? ` ${error.description}` : ""}`,
            [ERROR_MATCHERS_TRAIT]: [{ body: { "/error": error.name } }],
          },
        };
        shape.errors ??= [];
        if (!shape.errors.some((e: any) => e.target === id)) shape.errors.push({ target: id });
      }
    }
  }
};

/**
 * A procedure whose input is bytes (`uploadBlob`, `importRepo`,
 * `uploadVideo`): a `body` member sent as the whole request body, and its
 * media type as the `Content-Type` header.
 */
const addByteInputs = (model: SmithyModel, spec: any, namespace: string): void => {
  for (const item of Object.values<any>(spec.paths)) {
    for (const operation of Object.values<any>(item)) {
      const encoding: string | undefined = operation["x-xrpc-input-encoding"];
      if (encoding === undefined) continue;
      const shape = model.shapes[`${namespace}#${pascal(operation.operationId)}`];
      const input = model.shapes[shape?.input?.target];
      if (input?.type !== "structure") {
        throw new Error(`${operation["x-xrpc-nsid"]}: no input shape to add the body to`);
      }
      input.members.body = {
        target: "smithy.api#Blob",
        traits: {
          "smithy.api#httpPayload": {},
          "smithy.api#required": {},
          "smithy.api#documentation": "The bytes to upload.",
        },
      };
      input.members.contentType = {
        target: "smithy.api#String",
        traits: {
          "smithy.api#httpHeader": "content-type",
          "smithy.api#required": {},
          "smithy.api#documentation": `Media type of the body${encoding === "*/*" ? " (e.g. `image/jpeg`); the server records it as the blob's `mimeType`" : ` (\`${encoding}\`)`}.`,
        },
      };
    }
  }
};

/** Cursor pagination on every query that pages (see the module comment). */
const addPagination = (model: SmithyModel): void => {
  for (const shape of Object.values<any>(model.shapes)) {
    if (shape.type !== "operation" || shape.input === undefined || shape.output === undefined) {
      continue;
    }
    const input = model.shapes[shape.input.target];
    const output = model.shapes[shape.output.target];
    if (input?.members?.cursor === undefined || output?.members?.cursor === undefined) continue;
    const items = Object.entries<any>(output.members).find(
      ([, member]) => model.shapes[member.target]?.type === "list",
    )?.[0];
    if (items === undefined) continue;
    shape.traits ??= {};
    shape.traits["smithy.api#paginated"] = {
      mode: "cursor",
      inputToken: "cursor",
      outputToken: "cursor",
      items,
      ...(input.members.limit !== undefined ? { pageSize: "limit" } : {}),
    };
  }
};

/**
 * Keep the AT Protocol's `$`-prefixed keys (`$type`, `$link`, `$bytes`) as
 * the member names. The converter names them `_type` with a `$type` JSON
 * name; callers write `$type` in records and union values, and union values
 * pass through unmapped, so the TS name must be the wire name.
 */
const keepDollarNames = (model: SmithyModel): void => {
  for (const shape of Object.values<any>(model.shapes)) {
    if (shape.type !== "structure" || shape.members === undefined) continue;
    const members: Record<string, any> = {};
    for (const [name, member] of Object.entries<any>(shape.members)) {
      const json = member.traits?.["smithy.api#jsonName"];
      if (typeof json === "string" && json.startsWith("$")) {
        const { "smithy.api#jsonName": _, ...traits } = member.traits;
        members[json] = { ...member, traits };
      } else {
        members[name] = member;
      }
    }
    shape.members = members;
  }
};

clearModels(outDir);
let count = 0;
for (const group of groups) {
  const spec = groupToOpenApi(group, docs, unions);
  const namespace = `bluesky.${group.service.replace(/-/g, "_")}`;
  const model = convertOpenApiToSmithy(spec, {
    namespace,
    serviceName: group.service.split("-").map(pascal).join(""),
    deferNaming: true,
    // XRPC errors are modeled from the Lexicons above; statuses map to
    // core's status classes at run time.
    statusToErrorClass: {},
    // `atproto-proxy` is a header parameter of every method.
    headerParams: true,
    // Uploads (`uploadBlob`, `importRepo`) and downloads (`getBlob`,
    // `getRepo`) are bytes.
    binaryTypes: true,
    // The method names are already verbNoun (`getTimeline`, `createRecord`);
    // keep them as the Lexicon spells them.
    operationNaming: "as-is",
    operationNames: Object.fromEntries(
      group.methods.map((method) => {
        const name = method.id.split(".").at(-1)!;
        return [name, name];
      }),
    ),
    // Deprecated methods still work and are still called.
    skipDeprecated: false,
  });
  addXrpcErrors(model, spec, namespace);
  addByteInputs(model, spec, namespace);
  addPagination(model);
  keepDollarNames(model);
  writeModel(path.join(outDir, `${group.service}.json`), model);
  count += group.methods.length;
}
console.log(`✅ ${groups.length} Smithy models (${count} operations) → ${outDir}`);

await finalizeConvert({ root, operationNaming: "as-is" });
