#!/usr/bin/env -S node --conditions=bun
/**
 * convert — the Rex server's description of its control API → Smithy JSON
 * models in .generated-specs.
 *
 * Rex publishes no schema file. A running server describes itself, and the
 * spec mirror holds what the latest stable server answered:
 *
 *   help.json            `GET /api/help`: every method, with JSON Schemas
 *   llms.txt             the API reference, whose "Event Reference" is the only
 *                        description of the control connection's events
 *   block-creators.json  `block_creator.list`: the events of each block type
 *
 * A method is a `request` named after its last segments (`session.new_block` →
 * `NewBlock`), in the model of its first (`session`). A block type's methods
 * are a model named after the type (`com.superlogical.terminal` →
 * `terminal`). The events are one `event` message, `RexEvents`, in the `events`
 * model: Rex numbers them in one sequence, whatever their type.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { convertMessagesToSmithy, type MessageSpec } from "@distilled.cloud/dev/codegen/messages";
import { clearModels, readModel, writeModel } from "@distilled.cloud/dev/codegen/models";
import { finalizeConvert } from "@distilled.cloud/dev/codegen/patches";
import { resolveSpecPath } from "@distilled.cloud/dev/codegen/spec-path";
import { blockEvents, parseControlEvents } from "./events.ts";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, ".generated-specs");

/** On the discriminator of a union's catch-all arm: the tags of the other arms. */
const OPEN_TAG_TRAIT = "com.superlogical.rex#openTag";
/** On the events service: the methods whose reply holds a secret. */
const SECRET_REPLIES_TRAIT = "com.superlogical.rex#secretReplies";

type Json = Readonly<Record<string, any>>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const read = (file: string) =>
  fs.readFileSync(resolveSpecPath(root, `specs/spec-mirror-rex/specs/${file}`), "utf8");

const pascal = (name: string): string =>
  name
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");

const lastSegment = (name: string): string => name.slice(name.lastIndexOf(".") + 1);

const ref = (name: string) => ({ $ref: `#/$defs/${name}` });

class Definitions {
  readonly schemas: Record<string, Json> = {};

  add(name: string, schema: Json): Json {
    const existing = this.schemas[name];
    if (existing !== undefined && !isDeepStrictEqual(existing, schema)) {
      throw new Error(`two schemas are named ${name}, and differ`);
    }
    this.schemas[name] = schema;
    return ref(name);
  }

  /**
   * A schema the converter reads as it is meant: each `$anchor` is a
   * definition, and `{ type: "object" }` alone is an object with any members.
   */
  hoist(node: unknown): any {
    if (Array.isArray(node)) return node.map((item) => this.hoist(item));
    if (!isObject(node)) return node;
    const { $anchor, ...schema } = Object.fromEntries(
      Object.entries(node).map(([key, value]) => [key, this.hoist(value)]),
    );
    if (
      [schema.type].flat().includes("object") &&
      schema.properties === undefined &&
      schema.additionalProperties === undefined
    ) {
      schema.additionalProperties = true;
    }
    if (typeof schema.$ref === "string") {
      const anchor = /^#([A-Za-z][\w-]*)$/.exec(schema.$ref)?.[1];
      if (anchor === undefined) throw new Error(`$ref ${schema.$ref} is not an anchor`);
      schema.$ref = ref(pascal(anchor)).$ref;
    }
    return typeof $anchor === "string" ? this.add(pascal($anchor), schema) : schema;
  }
}

interface Model {
  readonly namespace: string;
  readonly definitions: Definitions;
  readonly messages: MessageSpec[];
  /** The methods that answer `{}`. */
  readonly emptyReplies: string[];
}

const help: Json = JSON.parse(read("help.json"));
const llms = read("llms.txt");
const revisions = new Set([...llms.matchAll(/describes API revision (\d+)\./g)].map((m) => m[1]!));
const [revision] = revisions;
if (revisions.size !== 1 || revision === undefined) {
  throw new Error(`llms.txt describes API revisions [${[...revisions].join(", ")}], expected one`);
}

const models = new Map<string, Model>();

const modelOf = (segment: string, namespace: string): Model => {
  const file = segment.replaceAll("_", "-");
  const model = models.get(file) ?? {
    namespace,
    definitions: new Definitions(),
    messages: [],
    emptyReplies: [],
  };
  if (model.namespace !== namespace) {
    throw new Error(`${namespace} and ${model.namespace} are both the ${file} module`);
  }
  models.set(file, model);
  return model;
};

const EMPTY = { type: "object", additionalProperties: false };

const isEmpty = (schema: Json): boolean =>
  schema.type === "object" &&
  schema.additionalProperties === false &&
  Object.keys(schema.properties ?? {}).length === 0;

const addMethod = (
  { definitions, messages, emptyReplies }: Model,
  name: string,
  entry: Json,
  input: Json | undefined,
): void => {
  const type: unknown = entry.invoke?.method;
  if (typeof type !== "string") throw new Error(`${name}: has no invoke.method`);
  // Without an output schema, a method's result is described in prose: any value.
  const output: Json = entry.output_schema ?? {};
  if (isEmpty(output)) emptyReplies.push(name);
  messages.push({
    name,
    kind: "request",
    type,
    description: [entry.description, ...(entry.validation_notes ?? [])].join("\n\n"),
    input: definitions.add(`${name}Request`, definitions.hoist(input ?? EMPTY)),
    ...(isEmpty(output)
      ? {}
      : { output: definitions.add(`${name}Response`, definitions.hoist(output)) }),
  });
};

for (const entry of help.methods as Json[]) {
  const [namespace, ...rest] = (entry.name as string).split(".");
  addMethod(
    modelOf(namespace!, `com.superlogical.rex.${namespace}`),
    pascal(rest.join("_")),
    entry,
    entry.input_schema,
  );
}

for (const { creator, methods } of help.block_types as Json[]) {
  for (const entry of methods as Json[]) {
    const args: Json = entry.args_schema ?? EMPTY;
    const required = (args.required ?? []).length > 0 ? ["args"] : [];
    addMethod(modelOf(lastSegment(creator), creator), pascal(entry.name), entry, {
      type: "object",
      properties: {
        session_id: { type: "string" },
        block_id: { type: "string" },
        ...(isEmpty(args) ? {} : { args }),
      },
      required: ["session_id", "block_id", ...required],
      additionalProperties: false,
    });
  }
}

//#region Events

const events = modelOf("events", "com.superlogical.rex.events");
const { definitions } = events;
/** Catch-all definition → its discriminator and the tags the other arms have. */
const openTags = new Map<string, { readonly member: string; readonly known: readonly string[] }>();

const tag = (value: string) => ({ type: "string", const: value });
const requires = (schema: Json): boolean => (schema.required ?? []).length > 0;

/** A union that also takes a tag this revision does not have. */
const openUnion = (
  name: string,
  member: string,
  arms: ReadonlyArray<{ readonly tag: string; readonly schema: Json }>,
  other: { readonly properties: Json; readonly required: readonly string[] },
): Json => {
  openTags.set(`${name}Other`, { member, known: arms.map((arm) => arm.tag) });
  return definitions.add(name, {
    anyOf: [
      ...arms.map((arm) => arm.schema),
      definitions.add(`${name}Other`, {
        type: "object",
        properties: { ...other.properties, [member]: { type: "string" } },
        required: other.required,
        additionalProperties: true,
      }),
    ],
  });
};

const eventArm = (name: string, description: string | undefined, payload: Json) => ({
  tag: name,
  schema: definitions.add(pascal(name), {
    type: "object",
    ...(description === undefined ? {} : { description }),
    properties: { type: tag(name), payload },
    required: requires(payload) || "$ref" in payload ? ["type", "payload"] : ["type"],
  }),
});

const control = parseControlEvents(llms);
const blockEvent = control.find((event) => event.name === "block_event")?.payload;
if (blockEvent?.properties === undefined) throw new Error("llms.txt describes no block_event");
const { block_id, creator_name, name: event_name, payload: any_payload } = blockEvent.properties;
const envelopeRequired = blockEvent.required ?? [];

const byCreator = Map.groupBy(
  blockEvents(JSON.parse(read("block-creators.json"))),
  (event) => event.creator,
);
const blockEventUnion = openUnion(
  "RexBlockEvent",
  "creator_name",
  [...byCreator]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([creator, own]) => {
      const prefix = pascal(lastSegment(creator));
      const creatorTag = { ...creator_name, ...tag(creator) };
      return {
        tag: creator,
        schema: openUnion(
          `${prefix}BlockEvent`,
          "name",
          own.map((event) => {
            const { description: _, ...payload } = definitions.hoist(event.payload);
            return {
              tag: event.name,
              schema: definitions.add(`${prefix}${pascal(event.name)}`, {
                type: "object",
                ...(event.description === undefined ? {} : { description: event.description }),
                properties: {
                  block_id,
                  creator_name: creatorTag,
                  name: { ...event_name, ...tag(event.name) },
                  payload,
                },
                required: [
                  ...new Set([
                    ...envelopeRequired,
                    ...(requires(payload) ? ["payload"] : []),
                    "creator_name",
                    "name",
                  ]),
                ],
              }),
            };
          }),
          {
            properties: { block_id, creator_name: creatorTag, payload: any_payload },
            required: [...new Set([...envelopeRequired, "creator_name"])],
          },
        ),
      };
    }),
  { properties: { block_id, name: event_name, payload: any_payload }, required: envelopeRequired },
);

const sessionEventUnion = openUnion(
  "RexSessionEvent",
  "type",
  control
    .filter((event) => event.scope === "session")
    .map((event) =>
      eventArm(
        event.name,
        event.description,
        event.name === "block_event" ? blockEventUnion : definitions.hoist(event.payload),
      ),
    ),
  { properties: { payload: {} }, required: ["type"] },
);

const eventUnion = openUnion(
  "RexEvent",
  "type",
  [
    ...control
      .filter((event) => event.scope === "server")
      .map((event) => eventArm(event.name, event.description, definitions.hoist(event.payload))),
    eventArm("session_event", undefined, {
      type: "object",
      properties: { session_id: { type: "string" }, event: sessionEventUnion },
      required: ["session_id", "event"],
    }),
  ],
  { properties: { payload: {} }, required: ["type"] },
);

events.messages.push({
  name: "RexEvents",
  kind: "event",
  type: "event",
  input: definitions.add("DecodedEvent", {
    type: "object",
    properties: { seq: { type: "integer" }, event: eventUnion },
    required: ["seq", "event"],
  }),
});

//#endregion

clearModels(outDir);
for (const [file, model] of models) {
  const smithy = convertMessagesToSmithy(
    { schemas: model.definitions.schemas, messages: model.messages },
    {
      namespace: model.namespace,
      serviceName: pascal(file),
      serviceVersion: revision,
      constEnums: true,
    },
  );
  for (const name of model.emptyReplies) {
    const target = `${model.namespace}#${name}Response`;
    smithy.shapes[target] = { type: "structure", members: {} };
    smithy.shapes[`${model.namespace}#${name}`].output = { target };
  }
  if (model === events) {
    for (const [name, { member, known }] of openTags) {
      const target = smithy.shapes[`${model.namespace}#${name}`].members[member];
      target.traits = { ...target.traits, [OPEN_TAG_TRAIT]: known };
    }
  }
  writeModel(path.join(outDir, `${file}.json`), smithy);
}

await finalizeConvert({ root });

/** Whether a value of `shape` holds a member the patches marked as a secret. */
const holdsSecret = (shapes: Json, shape: string, seen = new Set<string>()): boolean => {
  if (seen.has(shape)) return false;
  seen.add(shape);
  const { members = {}, member, value }: Json = shapes[shape] ?? {};
  return [...Object.values<Json>(members), member, value]
    .filter(isObject)
    .some(
      ({ target, traits }) =>
        "smithy.api#sensitive" in (traits ?? {}) || holdsSecret(shapes, target, seen),
    );
};

const secretReplies = [...models.keys()].flatMap((file) => {
  const { shapes } = readModel(path.join(outDir, `${file}.json`));
  return Object.values<Json>(shapes).flatMap(({ type, output, traits }) =>
    type === "operation" && output !== undefined && holdsSecret(shapes, output.target)
      ? [traits["com.distilled.duplex#message"].type as string]
      : [],
  );
});
const eventsFile = path.join(outDir, "events.json");
const eventsModel = readModel(eventsFile);
eventsModel.shapes[`${events.namespace}#Events`].traits[SECRET_REPLIES_TRAIT] =
  secretReplies.sort();
writeModel(eventsFile, eventsModel);
