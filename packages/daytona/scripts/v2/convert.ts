#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Daytona's v2 contract → Smithy JSON models in `.generated-specs/v2`.
 *
 * Daytona publishes the v2 contract in `daytona/clients/contract/`
 * (mirrored at `specs/spec-mirror-daytona/specs/v2/`). Two of its files are
 * OpenAPI 3.1 documents this SDK is generated from:
 *
 *   • `api-openapi.json`      the v2 API (sandboxes, images, orgs, …)
 *   • `toolbox-openapi.json`  the in-sandbox toolbox (processes, files, git, …)
 *
 * The pipeline:
 *
 *   1. Bucket each document's operations by PRIMARY (first) tag; one model,
 *      so one service module, per tag. A toolbox tag the API also uses
 *      (`system`, `volumes`) is prefixed `toolbox_`.
 *   2. Convert each bucket through the shared `convertOpenApiToSmithy`. No
 *      per-status error classes: the service errors in `src/errors.ts` cover
 *      every HTTP status.
 *   3. Mark every toolbox operation `server: "toolbox"`: the toolbox is
 *      served per sandbox, so the protocol sends those calls to the
 *      sandbox's toolbox URL.
 *   4. Type the error codes. Both documents list their codes in
 *      `x-daytona-error-codes` (`{ [code]: { status, source, extras } }`)
 *      and name the codes an operation can return in its error responses'
 *      descriptions, in backticks. Each cited code becomes an error class on
 *      that operation, matched by status and the envelope's `code`, with the
 *      envelope's members and the code's `extras`. A code a service error
 *      already matches (`DaytonaServiceErrors`) stays with the service.
 *   5. Convert the sandbox events socket, `sandbox-events-protocol.json`, to
 *      the `sandbox_events` model. It gives example frames, not schemas: a
 *      frame's schema is what its examples have in common.
 *   6. `finalizeConvert` applies `patches/v2/<model>/*.json` and the verbNoun
 *      renames.
 *
 * `scripts/generate.ts` then compiles the models.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { getErrorMatchers } from "@distilled.cloud/core/trait";
import {
  convertMessagesToSmithy,
  type MessagesDocument,
} from "@distilled.cloud/dev/codegen/messages";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import {
  ERROR_MATCHERS_TRAIT,
  NULLABLE_TRAIT,
  convertOpenApiToSmithy,
  type SmithyModel,
} from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { DaytonaServiceErrors } from "../../src/v2/errors.ts";

const rootDir = path.resolve(import.meta.dirname, "../..");
// Beside the v0 models in `.generated-specs`: the v2 modules are generated apart.
const outDir = path.join(rootDir, ".generated-specs", "v2");

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

type Json = Record<string, any>;

interface SpecDoc {
  /** Prefix for a tag this document shares with an earlier one. */
  readonly name: string;
  readonly specPath: string;
  /** The `smithy.api#http` server every operation of this document runs on. */
  readonly server?: string;
}

const DOCS: readonly SpecDoc[] = [
  { name: "api", specPath: "specs/spec-mirror-daytona/specs/v2/api-openapi.json" },
  {
    name: "toolbox",
    specPath: "specs/spec-mirror-daytona/specs/v2/toolbox-openapi.json",
    server: "toolbox",
  },
];

/**
 * Operation names the verbNoun heuristic gets wrong, by operationId: ids
 * that collide with a schema of the same name (`docker_status` would be
 * `dockerStatus2` next to the `DockerStatus` schema), read noun-first
 * (`complete_build_context_upload`), or are a bare verb inside their module
 * (the toolbox's computer-use `start`). The git ids the heuristic does not
 * reorder follow the ones it does (`git_add` → `addGit`).
 */
const OPERATION_NAMES: Readonly<Record<string, string>> = {
  complete_build_context_upload: "completeBuildContextUpload",
  preview_member_update: "previewMemberUpdate",
  preview_organization_role_update: "previewOrganizationRoleUpdate",
  preview_service_account_update: "previewServiceAccountUpdate",
  // toolbox
  info: "getInfo",
  version: "getVersion",
  docker_status: "getDockerStatus",
  file_info: "getFileInfo",
  system_metrics: "getSystemMetrics",
  port_in_use: "checkPortInUse",
  process_logs: "getProcessLogs",
  process_signals: "signalProcess",
  process_stdin: "writeProcessStdin",
  start: "startComputerUse",
  stop: "stopComputerUse",
  restart: "restartComputerUse",
  status: "getComputerUseStatus",
  git_checkout: "checkoutGit",
  git_history: "getGitHistory",
  git_init: "initGit",
  git_pull: "pullGit",
  git_push: "pushGit",
  git_status: "getGitStatus",
};

/** Tag → model name (the generated module's file name). */
const toSlug = (tag: string): string =>
  tag
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();

/** `snake_case` / `SCREAMING_CASE` → `PascalCase`. */
const toPascal = (s: string): string =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");

const loadSpec = (doc: SpecDoc): Json => {
  const specPath = resolveSpecPath(rootDir, doc.specPath);
  if (!fs.existsSync(specPath)) {
    throw new Error(
      `${specPath} not found — run \`pnpm specs:local daytona\` (or specs:fetch) first`,
    );
  }
  return JSON.parse(fs.readFileSync(specPath, "utf-8"));
};

/** Resolve a local `#/…` JSON pointer. */
const deref = (spec: Json, value: any): any => {
  let node = value;
  for (let hops = 0; node && typeof node.$ref === "string" && hops < 16; hops++) {
    node = node.$ref
      .replace(/^#\//, "")
      .split("/")
      .reduce((acc: any, key: string) => acc?.[key.replace(/~1/g, "/").replace(/~0/g, "~")], spec);
  }
  return node;
};

// ---- Error codes -----------------------------------------------------------

interface CodeInfo {
  readonly status: number;
  readonly source: string;
  readonly extras: readonly string[];
}

/** One code an operation's error response cites. */
interface CitedCode {
  readonly code: string;
  /** The citing response's envelope schema (its `components/schemas` entry). */
  readonly envelope: Json | undefined;
}

/** The codes a service error already matches: those stay service-wide. */
const serviceCodes = new Set<string>();
for (const cls of DaytonaServiceErrors) {
  for (const matcher of getErrorMatchers(cls) ?? []) {
    const code = matcher.body?.["/code"];
    if (typeof code === "string") serviceCodes.add(code);
  }
}

/** The domain codes each operation's error responses cite, keyed `METHOD path`. */
const citedCodes = (spec: Json): Map<string, CitedCode[]> => {
  const catalog: Record<string, CodeInfo> = spec["x-daytona-error-codes"] ?? {};
  const out = new Map<string, CitedCode[]>();
  for (const [pathTemplate, pathItem] of Object.entries<Json>(spec.paths ?? {})) {
    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      // The converter skips deprecated operations, so they cite no codes.
      if (!op || op.deprecated === true) continue;
      const cited: CitedCode[] = [];
      for (const [status, rawResponse] of Object.entries<any>(op.responses ?? {})) {
        if (!/^[45]\d\d$/.test(status)) continue;
        const response = deref(spec, rawResponse);
        const description: string = response?.description ?? "";
        const schema = response?.content?.["application/json"]?.schema;
        for (const [, code] of description.matchAll(/`([A-Z][A-Z0-9_]*)`/g)) {
          if (!code || !(code in catalog) || serviceCodes.has(code)) continue;
          if (cited.some((c) => c.code === code)) continue;
          cited.push({ code, envelope: deref(spec, schema) });
        }
      }
      if (cited.length > 0) out.set(`${method.toUpperCase()} ${pathTemplate}`, cited);
    }
  }
  return out;
};

/** A JSON-schema property → a Smithy member (prelude targets only). */
const memberFor = (property: Json | undefined): Json => {
  const types: string[] = Array.isArray(property?.type)
    ? property.type
    : property?.type
      ? [property.type]
      : [];
  const nonNull = types.filter((t) => t !== "null");
  const target =
    nonNull.length !== 1
      ? "smithy.api#Document"
      : ((
          {
            string: "smithy.api#String",
            integer: "smithy.api#Long",
            number: "smithy.api#Double",
            boolean: "smithy.api#Boolean",
          } as Record<string, string>
        )[nonNull[0]!] ?? "smithy.api#Document");
  return {
    target,
    traits: {
      ...(types.includes("null") ? { [NULLABLE_TRAIT]: {} } : {}),
      ...(typeof property?.description === "string"
        ? { "smithy.api#documentation": property.description }
        : {}),
    },
  };
};

/**
 * Add an error class per cited code to `model` and list it on the
 * operations that cite it. `takenNames` holds the class names a code's
 * PascalCase name must not reuse (service errors); a clash with one of the
 * model's own shapes takes an `Error` suffix too.
 */
const attachErrorCodes = (
  model: SmithyModel,
  namespace: string,
  spec: Json,
  cited: Map<string, CitedCode[]>,
  takenNames: ReadonlySet<string>,
): number => {
  const catalog: Record<string, CodeInfo> = spec["x-daytona-error-codes"] ?? {};
  // Envelope members that belong to every code: not some code's `extras`.
  const extrasOfAnyCode = new Set<string>(
    [
      ...Object.values<CodeInfo>(catalog),
      ...Object.values<CodeInfo>(spec["x-daytona-generic-codes"] ?? {}),
    ].flatMap((c) => c.extras ?? []),
  );
  const ids = new Map<string, string>(); // code → shape id
  const shapeIdFor = (code: string, envelope: Json | undefined): string => {
    const known = ids.get(code);
    if (known !== undefined) return known;
    let name = toPascal(code);
    if (takenNames.has(name) || `${namespace}#${name}` in model.shapes) name = `${name}Error`;
    const id = `${namespace}#${name}`;
    if (id in model.shapes) {
      throw new Error(`${namespace}: no free shape name for error code ${code} (tried ${name})`);
    }
    const info = catalog[code]!;
    const properties: Json = envelope?.properties ?? {};
    const members: Json = {
      message: { target: "smithy.api#String", traits: { "smithy.api#required": {} } },
    };
    for (const [member, property] of Object.entries<Json>(properties)) {
      if (member === "code" || member === "message" || extrasOfAnyCode.has(member)) continue;
      members[member] = memberFor(property);
    }
    for (const extra of info.extras ?? []) members[extra] = memberFor(properties[extra]);
    model.shapes[id] = {
      type: "structure",
      members,
      traits: {
        "smithy.api#error": info.status < 500 ? "client" : "server",
        "smithy.api#httpError": info.status,
        // 429 and 503 say "try again later" by their HTTP meaning.
        ...(info.status === 429
          ? { "smithy.api#retryable": { throttling: true } }
          : info.status === 503
            ? { "smithy.api#retryable": {} }
            : {}),
        // The code's own line: a response's description may cite several codes.
        "smithy.api#documentation": `Daytona error \`${code}\` (HTTP ${info.status}, source \`${info.source}\`).`,
        [ERROR_MATCHERS_TRAIT]: [{ status: info.status, body: { "/code": code } }],
      },
    };
    ids.set(code, id);
    return id;
  };

  for (const shape of Object.values<Json>(model.shapes)) {
    if (shape.type !== "operation") continue;
    const http = shape.traits?.["smithy.api#http"];
    const key = `${http?.method} ${http?.uri}`;
    const codes = cited.get(key);
    if (!codes) continue;
    attached.add(key);
    const errors: Json[] = (shape.errors ??= []);
    for (const { code, envelope } of codes) {
      const target = shapeIdFor(code, envelope);
      if (!errors.some((e) => e.target === target)) errors.push({ target });
    }
  }
  return ids.size;
};

/** `METHOD path` keys whose codes reached an operation. */
const attached = new Set<string>();

// ---- 1. Bucket each document by primary tag --------------------------------

interface Bucket {
  readonly slug: string;
  readonly doc: SpecDoc;
  readonly spec: Json;
  readonly paths: Json;
}

const claimed = new Map<string, string>(); // slug → document name
const buckets: Bucket[] = [];
const specs = new Map<SpecDoc, Json>();

for (const doc of DOCS) {
  const spec = loadSpec(doc);
  specs.set(doc, spec);
  const byTag = new Map<string, Json>();
  for (const [pathTemplate, pathItem] of Object.entries<Json>(spec.paths ?? {})) {
    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (!op) continue;
      const tag: unknown = Array.isArray(op.tags) ? op.tags[0] : undefined;
      if (typeof tag !== "string") {
        throw new Error(`${doc.name}: ${method.toUpperCase()} ${pathTemplate} has no tag`);
      }
      const slug = toSlug(tag);
      const paths = byTag.get(slug) ?? {};
      byTag.set(slug, paths);
      paths[pathTemplate] ??= pathItem.parameters ? { parameters: pathItem.parameters } : {};
      paths[pathTemplate][method] = op;
    }
  }
  for (const [tagSlug, paths] of byTag) {
    const slug = claimed.has(tagSlug) ? `${doc.name}_${tagSlug}` : tagSlug;
    if (claimed.has(slug)) throw new Error(`model name collision: ${slug}`);
    claimed.set(slug, doc.name);
    buckets.push({ slug, doc, spec, paths });
  }
}

// ---- 2–4. Convert each bucket ----------------------------------------------

clearModels(outDir);

const serviceErrorNames = new Set<string>(DaytonaServiceErrors.map((cls) => cls.name));
const citedBySpec = new Map<Json, Map<string, CitedCode[]>>(
  [...specs.values()].map((spec) => [spec, citedCodes(spec)]),
);

let totalOps = 0;
let totalErrors = 0;
for (const { slug, doc, spec, paths } of buckets.sort((a, b) => a.slug.localeCompare(b.slug))) {
  const namespace = `com.daytona.${slug}`;
  const model = convertOpenApiToSmithy(
    { ...spec, paths },
    {
      deferNaming: true,
      namespace,
      serviceName: toPascal(slug),
      operationNames: OPERATION_NAMES,
      // `Idempotency-Key`, `If-Match` and `If-None-Match` are per-call inputs.
      headerParams: true,
      // File downloads, screenshots and PDFs answer bytes.
      binaryTypes: true,
      // Sandbox creates and lifecycle actions answer 202 Accepted with a body.
      successStatuses: ["200", "201", "202", "204"],
      // Every status has a service error (src/errors.ts); codes are typed below.
      statusToErrorClass: {},
    },
  );

  const operations = Object.values<Json>(model.shapes).filter((s) => s.type === "operation");
  if (doc.server !== undefined) {
    for (const op of operations) op.traits["smithy.api#http"].server = doc.server;
  }
  totalErrors += attachErrorCodes(
    model,
    namespace,
    spec,
    citedBySpec.get(spec)!,
    serviceErrorNames,
  );

  writeModel(path.join(outDir, `${slug}.json`), model);
  totalOps += operations.length;
}

// An operation whose route the converter rewrote would lose its codes.
const unattached = [...citedBySpec.values()].flatMap((cited) =>
  [...cited.keys()].filter((key) => !attached.has(key)),
);
if (unattached.length > 0) {
  throw new Error(`error codes cited by operations not in any model: ${unattached.join(", ")}`);
}

console.log(
  `✅ ${buckets.length} Smithy models (${totalOps} operations, ${totalErrors} error classes) → ${outDir}`,
);

// ---- 5. The sandbox events socket ------------------------------------------

/** The JSON Schema that every example matches. */
const schemaOf = (examples: readonly unknown[]): Json => {
  const values = examples.filter((value) => value !== null);
  const nullable = values.length < examples.length;
  const typed = (schema: Json): Json =>
    nullable ? { ...schema, type: [schema.type, "null"] } : schema;
  const [first] = values;
  if (Array.isArray(first)) {
    return typed({ type: "array", items: schemaOf((values as unknown[][]).flat()) });
  }
  if (typeof first === "object") {
    const objects = values as Json[];
    const keys = [...new Set(objects.flatMap((value) => Object.keys(value)))];
    return typed({
      type: "object",
      properties: Object.fromEntries(
        keys.map((key) => [
          key,
          schemaOf(objects.filter((value) => key in value).map((value) => value[key])),
        ]),
      ),
      required: keys.filter((key) => objects.every((value) => key in value)),
    });
  }
  return typed({ type: typeof first });
};

interface FrameExample {
  readonly name: string;
  readonly frame: Json;
  readonly semantics: string;
}

const eventsDocument = (protocol: Json): MessagesDocument => {
  const framesOf = (examples: readonly FrameExample[]) => {
    const byType = new Map<string, FrameExample[]>();
    for (const example of examples) {
      const { type } = example.frame;
      byType.set(type, [...(byType.get(type) ?? []), example]);
    }
    return byType;
  };
  const client = framesOf(protocol.client_frames);
  const server = framesOf(protocol.server_frames);
  const enums: Json = {
    status: Object.keys(protocol.sdk_state_decoding).filter((status) => status !== "*"),
    code: protocol.error_codes,
  };
  const schemas: Json = {};
  const pushed: Json[] = [];
  for (const [type, examples] of server) {
    if (type === "ping") continue;
    const schema = schemaOf(examples.map((example) => example.frame));
    for (const [member, values] of Object.entries<string[]>(enums)) {
      if (member in schema.properties) schema.properties[member].enum = values;
    }
    schema.properties.type = { type: "string", enum: [type] };
    const name = `${toPascal(type)}Frame`;
    schemas[name] = { ...schema, description: examples[0]!.semantics };
    pushed.push({ $ref: `#/schemas/${name}` });
  }
  const sent = (type: string) => {
    const [example] = client.get(type)!;
    const { type: _type, ...frame } = example!.frame;
    return {
      name: toPascal(type),
      kind: "notification" as const,
      type,
      description: example!.semantics,
      ...(Object.keys(frame).length === 0 ? {} : { input: schemaOf([frame]) }),
    };
  };
  return {
    schemas: { ...schemas, ServerFrame: { oneOf: pushed } },
    messages: [
      sent("subscribe"),
      sent("unsubscribe"),
      sent("ping"),
      {
        name: "SandboxEvents",
        kind: "event",
        type: "frame",
        description: "The frames the server sends, in arrival order. Consume it once.",
        input: { $ref: "#/schemas/ServerFrame" },
      },
      {
        name: "ServerPing",
        kind: "ask",
        type: "ping",
        description: server.get("ping")![0]!.semantics,
      },
    ],
  };
};

writeModel(
  path.join(outDir, "sandbox_events.json"),
  convertMessagesToSmithy(
    eventsDocument(
      loadSpec({
        name: "events",
        specPath: "specs/spec-mirror-daytona/specs/v2/sandbox-events-protocol.json",
      }),
    ),
    { namespace: "com.daytona.sandbox_events", serviceName: "DaytonaSandboxEvents" },
  ),
);

await finalizeConvert({
  root: rootDir,
  outDir: ".generated-specs/v2",
  patchesDir: "patches/v2",
  // Spans name the v2 API apart from the v0 modules of the same package.
  telemetry: { system: "daytona-v2-api", prefix: "DaytonaV2", labelNamespace: "daytona_v2" },
});
