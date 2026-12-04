#!/usr/bin/env -S node --conditions=bun
/**
 * convert — Agent37's hand-written OpenAPI fragments → Smithy JSON models in
 * .generated-specs.
 *
 * Agent37 publishes no machine-readable API description, so the committed
 * source is `manual-specs/`: one directory per plane, each split into
 * OpenAPI 3.0 fragments.
 *
 *   sandbox  manual-specs/sandbox/*.openapi.json  → .generated-specs/sandbox.json
 *            the Sandbox API (control plane), https://api.agent37.com
 *   agent    manual-specs/agent/*.openapi.json    → .generated-specs/agent.json
 *            the Agent API, https://{instanceId}.agent37.app
 *
 * Each directory's fragments merge into one document, paths by path and
 * method, components by name. A path, method or component that two
 * fragments both declare fails the run and names both files.
 *
 * The converter keeps only the schemas an operation reaches. Schemas the SDK
 * still needs, {@link TYPE_ROOTS}, convert as synthetic POST operations whose
 * request body is the schema, as in packages/resend and packages/github; the
 * operations are then dropped and `<Name>Request` is renamed `<Name>`.
 *
 * Patches are Smithy ops on the converted models, under `patches/<model>/`,
 * applied by the finalizeConvert at the end.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { clearModels, writeModel } from "@distilled.cloud/dev/codegen/models";
import {
  convertOpenApiToSmithy,
  type OpenApiConvertOptions,
} from "@distilled.cloud/dev/codegen/openapi";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, ".generated-specs");

/** Every `*.openapi.json` in `manual-specs/<dir>`, merged into one document. */
const mergeFragments = (dir: string, title: string): any => {
  const abs = path.join(root, "manual-specs", dir);
  const files = fs
    .readdirSync(abs)
    .filter((f) => f.endsWith(".openapi.json"))
    .sort();
  if (files.length === 0) throw new Error(`manual-specs/${dir} has no *.openapi.json fragments`);

  const merged: any = { openapi: undefined, info: { title, version: "v1" }, paths: {} };
  const components: Record<string, Record<string, unknown>> = {};
  const owner = new Map<string, string>();
  const claim = (key: string, file: string) => {
    const first = owner.get(key);
    if (first !== undefined) {
      throw new Error(`${key} is declared by both manual-specs/${dir}/${first} and ${file}`);
    }
    owner.set(key, file);
  };

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(abs, file), "utf8"));
    if (merged.openapi !== undefined && doc.openapi !== merged.openapi) {
      throw new Error(
        `manual-specs/${dir}/${file} is OpenAPI ${doc.openapi}, the other fragments ${merged.openapi}`,
      );
    }
    merged.openapi = doc.openapi;
    for (const [route, item] of Object.entries<Record<string, unknown>>(doc.paths ?? {})) {
      const target = (merged.paths[route] ??= {});
      for (const [key, value] of Object.entries(item)) {
        claim(`paths["${route}"].${key}`, file);
        target[key] = value;
      }
    }
    for (const [kind, entries] of Object.entries<Record<string, unknown>>(doc.components ?? {})) {
      const target = (components[kind] ??= {});
      for (const [name, value] of Object.entries(entries)) {
        claim(`components.${kind}.${name}`, file);
        target[name] = value;
      }
    }
  }
  merged.components = components;
  return merged;
};

const shared: Partial<OpenApiConvertOptions> = {
  deferNaming: true,
  skipDeprecated: true,
  // `runInstanceCron` answers `202 Accepted` with its run.
  successStatuses: ["200", "201", "202", "204"],
};

/**
 * Schemas no operation reaches, by model: the payload of a webhook delivery,
 * and the Server-Sent Events of a turn (patches/agent/stream-events.json
 * makes them the frames of the streaming operations).
 */
const TYPE_ROOTS: Readonly<Record<string, ReadonlyArray<string>>> = {
  sandbox: ["WebhookEvent"],
  agent: ["AgentStreamEvents"],
};

const TYPE_ROOT_PREFIX = "/__types/";

/** `doc` with one synthetic operation per root, its request body the schema. */
const withTypeRoots = (doc: any, roots: ReadonlyArray<string>): any => {
  const paths = { ...doc.paths };
  for (const name of roots) {
    if (doc.components?.schemas?.[name] === undefined) {
      throw new Error(`type root ${name} is not a schema of the merged fragments`);
    }
    paths[`${TYPE_ROOT_PREFIX}${name}`] = {
      post: {
        operationId: name,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: `#/components/schemas/${name}` } } },
        },
        responses: { "200": { description: "Delivered" } },
      },
    };
  }
  return { ...doc, paths };
};

/** Drop the synthetic operations and name each root's shapes after its schema. */
const dropTypeRoots = (model: any, roots: ReadonlyArray<string>): any => {
  const synthetic = new Set<string>();
  const kept: Record<string, any> = {};
  for (const [id, shape] of Object.entries<any>(model.shapes)) {
    const uri: unknown = shape.traits?.["smithy.api#http"]?.uri;
    if (shape.type === "operation" && typeof uri === "string" && uri.startsWith(TYPE_ROOT_PREFIX)) {
      synthetic.add(id);
    } else {
      kept[id] = shape;
    }
  }
  for (const shape of Object.values<any>(kept)) {
    if (shape.type === "service") {
      shape.operations = shape.operations.filter((op: any) => !synthetic.has(op.target));
    }
  }
  let json = JSON.stringify(kept);
  for (const name of roots) {
    json = json.replace(new RegExp(`#${name}Request(?=["A-Z])`, "g"), `#${name}`);
  }
  const shapes: Record<string, any> = JSON.parse(json);
  for (const name of roots) {
    const id = Object.keys(shapes).find((k) => k.endsWith(`#${name}`));
    if (id === undefined) throw new Error(`type root ${name} did not convert`);
    const { "smithy.api#input": _, ...traits } = shapes[id].traits ?? {};
    shapes[id].traits = traits;
  }
  return { ...model, shapes };
};

const models: ReadonlyArray<{ name: string; options: OpenApiConvertOptions }> = [
  {
    name: "sandbox",
    options: { ...shared, namespace: "com.agent37.sandbox", serviceName: "Agent37Sandbox" },
  },
  {
    name: "agent",
    options: {
      ...shared,
      namespace: "com.agent37.agent",
      serviceName: "Agent37Agent",
      // `writeFile` takes the `X-Expected-Mtime` guard as a header.
      headerParams: true,
      // `readFile` and `downloadArchive` answer the file's bytes.
      binaryTypes: true,
    },
  },
];

clearModels(outDir);
for (const { name, options } of models) {
  const roots = TYPE_ROOTS[name] ?? [];
  const model = dropTypeRoots(
    convertOpenApiToSmithy(withTypeRoots(mergeFragments(name, `Agent37 ${name}`), roots), options),
    roots,
  );
  const ops = Object.values<any>(model.shapes).filter((s) => s.type === "operation").length;
  writeModel(path.join(outDir, `${name}.json`), model);
  console.log(`   ✅ ${name}: ${ops} operations, ${Object.keys(model.shapes).length} shapes`);
}

await finalizeConvert({ root });
