#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Agent Client Protocol schemas → Smithy JSON models in
 * .generated-specs: `acp.json` (v1) and `v2.json`.
 *
 * ACP publishes one JSON Schema per version, mirrored at
 * `specs/spec-mirror-acp/specs/schema.json` (v1) and `specs/v2/schema.json`.
 * A version whose release tag is a prerelease (`schema-v2.0.0-beta.9`) is
 * marked unstable. Each message's
 * params and result are `$defs` that carry `x-method` (the JSON-RPC method)
 * and `x-side` (who handles it: `agent`, `client` or `protocol`). A method
 * with a `<X>Response` def is answered; one without is a notification.
 *
 * This SDK is the client side, so a method is a message of this kind:
 *
 *   answered, the agent handles it    request       we ask, the agent answers
 *   answered, the client handles it   ask           the agent asks, we answer
 *   not answered, the client gets it  event         the agent tells us
 *   not answered, anything else       notification  we tell the agent
 *
 * A message is named after its params def without `Request`/`Notification`
 * (`PromptRequest` → `Prompt`), and an event after its method, in the plural
 * (`session/update` → `SessionUpdates`): `SessionUpdate` is a schema's name.
 * {@link NAMES} lists the exceptions.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { convertMessagesToSmithy, type MessageSpec } from "@distilled.cloud/dev/codegen/messages";
import { writeModel } from "@distilled.cloud/dev/codegen/models";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { markUnstable } from "@distilled.cloud/dev/codegen/stability";

const root = path.resolve(import.meta.dirname, "..");

const VERSIONS = [
  { model: "acp", dir: "", namespace: "com.agentclientprotocol", serviceName: "Acp" },
  { model: "v2", dir: "v2/", namespace: "com.agentclientprotocol.v2", serviceName: "AcpV2" },
];

/**
 * `session/cancel` would be `Cancel`, whose input the converter names
 * `CancelRequest`, the name `$/cancel_request` takes.
 */
const NAMES: Record<string, string> = { "session/cancel": "CancelSession" };

const pascal = (method: string) =>
  method
    .split(/[/_]/)
    .filter((part) => part !== "" && part !== "$")
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");

const messagesOf = (schemas: Record<string, any>): MessageSpec[] => {
  const byMethod = new Map<string, Array<{ name: string; side: string }>>();
  for (const [name, def] of Object.entries(schemas)) {
    const method = def["x-method"];
    if (typeof method !== "string") continue;
    byMethod.set(method, [...(byMethod.get(method) ?? []), { name, side: def["x-side"] }]);
  }

  const messages: MessageSpec[] = [];
  for (const [method, defs] of byMethod) {
    const response = defs.find((def) => def.name.endsWith("Response"));
    const params = defs.filter((def) => def !== response);
    if (params.length !== 1) {
      throw new Error(`${method}: expected one params def, found ${params.map((d) => d.name)}`);
    }
    const { name, side } = params[0]!;
    const ref = (def: string) => ({ $ref: `#/$defs/${def}` });
    const kind =
      response !== undefined
        ? side === "client"
          ? "ask"
          : "request"
        : side === "client"
          ? "event"
          : "notification";
    messages.push({
      name:
        NAMES[method] ??
        (kind === "event" ? `${pascal(method)}s` : name.replace(/(Request|Notification)$/, "")),
      kind,
      type: method,
      description: schemas[name].description,
      input: ref(name),
      ...(response === undefined ? {} : { output: ref(response.name) }),
    });
  }
  return messages;
};

for (const { model: name, dir, namespace, serviceName } of VERSIONS) {
  const read = (file: string) =>
    JSON.parse(
      fs.readFileSync(resolveSpecPath(root, `specs/spec-mirror-acp/specs/${dir}${file}`), "utf8"),
    );
  const schemas: Record<string, any> = read("schema.json").$defs;
  const model = convertMessagesToSmithy(
    { schemas, messages: messagesOf(schemas) },
    { namespace, serviceName, constEnums: true },
  );
  if (/-(alpha|beta|rc)\b/.test(read("release.json").tag)) markUnstable(model);
  writeModel(path.join(root, `.generated-specs/${name}.json`), model);
}
await finalizeConvert({ root });
