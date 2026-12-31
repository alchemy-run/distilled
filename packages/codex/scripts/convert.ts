#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Codex app-server protocol schema → a Smithy JSON model in
 * .generated-specs.
 *
 * openai/codex publishes the app-server's JSON-RPC protocol as one JSON Schema
 * bundle (mirrored at
 * `specs/spec-mirror-codex/specs/codex_app_server_protocol.schemas.json`).
 * Four unions list its messages, each arm a `method` and its `params`:
 *
 *   ClientRequest       request       we ask, Codex answers
 *   ClientNotification  notification  we tell Codex
 *   ServerNotification  event         Codex tells us
 *   ServerRequest       ask           Codex asks, we answer
 *
 * The bundle does not pair a request with its response. A request's response
 * is the def named like its params with `Response` for `Params`
 * (`ThreadStartParams` → `ThreadStartResponse`). The requests that break the
 * rule, or carry no params, get their response from `patches/responses.json`,
 * and convert fails for any request left without one.
 *
 * A request is named after its method (`thread/start` → `ThreadStart`), an
 * event after its method plus `Notifications` (two events share one params
 * def), and an ask after its params def (`CommandExecutionRequestApproval`).
 * {@link NAMES} lists the exceptions.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { convertMessagesToSmithy, type MessageSpec } from "@distilled.cloud/dev/codegen/messages";
import { readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";

const root = path.resolve(import.meta.dirname, "..");
const NAMESPACE = "com.openai.codex";
const specPath = resolveSpecPath(
  root,
  "specs/spec-mirror-codex/specs/codex_app_server_protocol.schemas.json",
);
const { definitions } = JSON.parse(fs.readFileSync(specPath, "utf8"));

// The v2 defs sit under `definitions.v2`; the two names both levels hold are the same type.
const { v2, ...v1 } = definitions;
const schemas: Record<string, any> = JSON.parse(
  JSON.stringify({ ...v1, ...v2 }).replaceAll('"#/definitions/v2/', '"#/definitions/'),
);

/** Methods whose name is already a type's: the converter's list of turns, and a readiness enum. */
const NAMES: Record<string, string> = {
  "thread/turns/list": "ListThreadTurns",
  "windowsSandbox/readiness": "ReadWindowsSandboxReadiness",
};

/**
 * schemars writes an empty Rust struct as `{ type: "object" }`, which the
 * converter reads as any value. A response def like that is an empty structure.
 */
const isEmpty = (schema: any) =>
  schema?.type === "object" &&
  schema.properties === undefined &&
  schema.additionalProperties === undefined;

const pascal = (method: string) =>
  method
    .split(/[/_]/)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");

/** The params def an arm names, alone or as `anyOf: [def, null]`; none when params is `null`. */
const paramsOf = (arm: any): string | undefined => {
  const params = arm.properties.params;
  const ref = params?.$ref ?? params?.anyOf?.find((option: any) => option.$ref)?.$ref;
  return ref?.replace("#/definitions/", "");
};

const ref = (name: string) => ({ $ref: `#/definitions/${name}` });

const responseName = (params: string | undefined) => {
  const response = params?.replace(/Params$/, "Response");
  return response !== undefined && response !== params && response in schemas
    ? response
    : undefined;
};

const KINDS = {
  ClientRequest: "request",
  ClientNotification: "notification",
  ServerNotification: "event",
  ServerRequest: "ask",
} as const;

const messages: MessageSpec[] = [];
/** Operation → its empty response def, set as the output once the model exists. */
const emptyReplies = new Map<string, string>();
for (const [union, kind] of Object.entries(KINDS)) {
  for (const arm of schemas[union].oneOf) {
    const method: string = arm.properties.method.enum[0];
    const params = paramsOf(arm);
    const response = kind === "request" || kind === "ask" ? responseName(params) : undefined;
    const name =
      NAMES[method] ??
      (kind === "event"
        ? `${pascal(method)}Notifications`
        : kind === "ask"
          ? params!.replace(/Params$/, "")
          : pascal(method));
    if (response !== undefined && isEmpty(schemas[response])) emptyReplies.set(name, response);
    messages.push({
      name,
      kind,
      type: method,
      ...(arm.description === undefined ? {} : { description: arm.description }),
      ...(params === undefined ? {} : { input: ref(params) }),
      ...(response === undefined || isEmpty(schemas[response]) ? {} : { output: ref(response) }),
    });
  }
}

const options = { namespace: NAMESPACE, serviceName: "Codex" };
const model = convertMessagesToSmithy({ schemas, messages }, options);

// Every response def goes in the model, so a patch can pair a request with one
// that no message reaches. The generator emits only the shapes operations reach.
const unreached = Object.keys(schemas).filter(
  (name) =>
    name.endsWith("Response") &&
    !isEmpty(schemas[name]) &&
    model.shapes[`${NAMESPACE}#${name}`] === undefined,
);
const holder = convertMessagesToSmithy(
  {
    schemas,
    messages: [
      {
        name: "UnreachedResponses",
        kind: "event",
        type: "",
        input: {
          type: "object",
          properties: Object.fromEntries(unreached.map((n) => [n, ref(n)])),
        },
      },
    ],
  },
  options,
);
const wrapper = holder.shapes[`${NAMESPACE}#UnreachedResponses`].input.target;
for (const [id, shape] of Object.entries<any>(holder.shapes)) {
  if (id === wrapper || shape.type === "operation" || shape.type === "service") continue;
  if (model.shapes[id]?.type === "operation") {
    throw new Error(`${id}: the message's name is also a schema's; rename one`);
  }
  model.shapes[id] ??= shape;
}

for (const [name, schema] of Object.entries(schemas)) {
  if (name.endsWith("Response") && isEmpty(schema)) {
    model.shapes[`${NAMESPACE}#${name}`] ??= { type: "structure", members: {} };
  }
}
for (const [operation, response] of emptyReplies) {
  model.shapes[`${NAMESPACE}#${operation}`].output = { target: `${NAMESPACE}#${response}` };
}

const modelPath = path.join(root, ".generated-specs/codex.json");
writeModel(modelPath, model);
await finalizeConvert({ root });

const { shapes } = readModel(modelPath);
const unpaired = messages.filter(
  (message) =>
    message.kind === "request" &&
    (shapes[`${NAMESPACE}#${message.name}`].output?.target ?? "smithy.api#Unit") ===
      "smithy.api#Unit",
);
if (unpaired.length > 0) {
  throw new Error(
    `no response for ${unpaired.map((m) => m.type).join(", ")}: add it to patches/responses.json`,
  );
}
