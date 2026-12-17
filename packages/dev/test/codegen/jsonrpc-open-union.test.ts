import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import * as JsonRpc from "@distilled.cloud/core/jsonrpc";
import { decoderFor } from "@distilled.cloud/core/response-validation-strict";
import * as Effect from "effect/Effect";
import type * as AST from "effect/SchemaAST";
import { describe, expect, test } from "vitest";
import { generateJsonRpc } from "../../src/codegen/jsonrpc-emit.ts";
import {
  convertJsonRpcToSmithy,
  JSONRPC_OPEN_TAG_TRAIT,
  type JsonRpcMethod,
} from "../../src/codegen/jsonrpc.ts";
import * as Example from "./__snapshots__/jsonrpc-open-union.example.ts";

const repoRoot = path.resolve(import.meta.dirname, "../../../..");
const devRoot = path.join(repoRoot, "packages/dev");
const tsrs = path.join(repoRoot, "node_modules/.bin/tsrs");

const NS = "com.example.acp";
type Peer = "agent" | "client";

const object = (
  properties: Record<string, unknown>,
  required: string[] = [],
  extra: Record<string, unknown> = {},
) => ({ type: "object", properties, required, ...extra });
const str = { type: "string" };
const nullable = (type: string) => ({ type: [type, "null"] });
const meta = { type: ["object", "null"], additionalProperties: true };
const ref = (name: string) => ({ $ref: `#/$defs/${name}` });
const tagged = (d: string, tag: string, target?: string) => ({
  type: "object",
  properties: { [d]: { type: "string", const: tag } },
  required: [d],
  ...(target ? { allOf: [ref(target)] } : {}),
});
const catchAll = (
  d: string,
  known: readonly string[],
  properties: Record<string, unknown> = {},
  required: string[] = [],
) => ({
  title: "other",
  type: "object",
  properties: { [d]: { description: "Custom or future variant.", type: "string" }, ...properties },
  required: [d, ...required],
  not: { anyOf: known.map((tag) => tagged(d, tag)) },
  additionalProperties: true,
});
const openUnion = (
  d: string,
  arms: ReadonlyArray<readonly [string, string | undefined]>,
  other: { properties?: Record<string, unknown>; required?: string[] } = {},
  untagged: readonly unknown[] = [],
) => ({
  anyOf: [
    ...arms.map(([tag, target]) => tagged(d, tag, target)),
    catchAll(
      d,
      arms.map(([tag]) => tag),
      other.properties,
      other.required,
    ),
    ...untagged,
  ],
});

const FILLERS = Array.from({ length: 20 }, (_, i) => `filler_${i}`);

const DEFINITIONS = {
  Annotations: object({ priority: nullable("number") }),
  TextContent: object(
    { text: str, annotations: { anyOf: [ref("Annotations"), { type: "null" }] }, _meta: meta },
    ["text"],
  ),
  ImageContent: object({ data: str, mimeType: str, uri: nullable("string"), _meta: meta }, [
    "data",
    "mimeType",
  ]),
  AudioContent: object({ data: str, mimeType: str, _meta: meta }, ["data", "mimeType"]),
  ResourceLink: object({ name: str, uri: str, _meta: meta }, ["name", "uri"]),
  EmbeddedResource: object({ resource: object({ uri: str, text: str }, ["uri"]), _meta: meta }, [
    "resource",
  ]),
  ContentBlock: openUnion("type", [
    ["text", "TextContent"],
    ["image", "ImageContent"],
    ["audio", "AudioContent"],
    ["resource_link", "ResourceLink"],
    ["resource", "EmbeddedResource"],
  ]),
  ReplayFromStart: object({ _meta: meta }),
  ReplayFrom: openUnion("type", [["start", "ReplayFromStart"]]),
  CommandAvailableCommand: object({ name: str, description: str }, ["name", "description"]),
  AvailableCommand: openUnion("type", [["command", "CommandAvailableCommand"]], {
    properties: { name: str, description: str },
    required: ["name", "description"],
  }),
  StringMultiSelectItems: object({ enum: { type: "array", items: str } }, ["enum"]),
  TitledMultiSelectItems: object(
    {
      anyOf: {
        type: "array",
        items: object({ const: str, title: str }, ["const", "title"]),
      },
    },
    ["anyOf"],
  ),
  MultiSelectItems: openUnion("type", [["string", "StringMultiSelectItems"]], {}, [
    { title: "titled", allOf: [ref("TitledMultiSelectItems")] },
  ]),
  AuthMethodAgent: object({ methodId: str, name: str, description: nullable("string") }, [
    "methodId",
    "name",
  ]),
  AuthMethodTerminal: object({ methodId: str, name: str, args: { type: "array", items: str } }, [
    "methodId",
    "name",
  ]),
  AuthMethod: openUnion(
    "type",
    [
      ["agent", "AuthMethodAgent"],
      ["terminal", "AuthMethodTerminal"],
    ],
    { properties: { methodId: str, name: str }, required: ["methodId", "name"] },
  ),
  RunningStateUpdate: object({ background: { type: "array", items: str } }),
  IdleStateUpdate: object({}, [], { additionalProperties: true }),
  StateUpdate: openUnion("state", [
    ["running", "RunningStateUpdate"],
    ["idle", "IdleStateUpdate"],
  ]),
  StringPropertySchema: object({ minLength: nullable("integer") }),
  NumberPropertySchema: object({ minimum: nullable("number") }),
  MultiSelectPropertySchema: object({ items: ref("MultiSelectItems") }, ["items"]),
  ElicitationPropertySchema: openUnion("type", [
    ["string", "StringPropertySchema"],
    ["number", "NumberPropertySchema"],
    ["array", "MultiSelectPropertySchema"],
  ]),
  SelectedPermissionOutcome: object({ optionId: str }, ["optionId"]),
  CancelledPermissionOutcome: object({ _meta: meta }),
  RequestPermissionOutcome: openUnion("outcome", [
    ["selected", "SelectedPermissionOutcome"],
    ["cancelled", "CancelledPermissionOutcome"],
  ]),
  ContentChunk: object({ messageId: str, content: ref("ContentBlock") }, ["messageId", "content"]),
  PlanRemoved: object({ planId: str }, ["planId"]),
  TerminalOutputChunk: object({ data: str }, ["data"]),
  SessionUpdate: openUnion("sessionUpdate", [
    ["agent_message_chunk", "ContentChunk"],
    ["plan_removed", "PlanRemoved"],
    ["terminal_output_chunk", "TerminalOutputChunk"],
    ["state_update", "StateUpdate"],
    ...FILLERS.map((tag) => [tag, undefined] as const),
  ]),
  PromptRequest: object({ sessionId: str, prompt: { type: "array", items: ref("ContentBlock") } }, [
    "sessionId",
    "prompt",
  ]),
  PromptResponse: object({ stopReason: str }, ["stopReason"]),
  SessionNotification: object({ sessionId: str, update: ref("SessionUpdate") }, [
    "sessionId",
    "update",
  ]),
  Probe: object({
    block: ref("ContentBlock"),
    replay: ref("ReplayFrom"),
    command: ref("AvailableCommand"),
    items: ref("MultiSelectItems"),
    auth: ref("AuthMethod"),
    state: ref("StateUpdate"),
    schema: ref("ElicitationPropertySchema"),
    outcome: ref("RequestPermissionOutcome"),
  }),
};

const METHODS: JsonRpcMethod<Peer>[] = [
  {
    method: "session/prompt",
    kind: "request",
    handledBy: "agent",
    params: "PromptRequest",
    result: "PromptResponse",
    name: "Prompt",
  },
  {
    method: "session/update",
    kind: "notification",
    handledBy: "client",
    params: "SessionNotification",
    name: "UpdateSession",
  },
  {
    method: "probe",
    kind: "request",
    handledBy: "agent",
    params: "Probe",
    result: "Probe",
    name: "Check",
  },
];

const convert = (definitions: Readonly<Record<string, unknown>> = DEFINITIONS) =>
  convertJsonRpcToSmithy<Peer>({
    namespace: NS,
    serviceName: "Example",
    version: "1",
    peers: ["agent", "client"],
    definitions,
    methods: METHODS,
  });

const generate = () =>
  generateJsonRpc(convert(), {
    shapes: { nullableTrait: "com.distilled.openapi#nullable", unionStyle: "untagged" },
    shapesModule: "../example.ts",
    runtime: {
      protocolModule: "../../protocol.ts",
      protocol: "ExampleProtocol",
      connection: "ExampleConnection",
      requestError: "ExampleOpError",
      notificationError: "ExampleNotifyError",
      handlerError: "ExampleHandlerError",
      errorsModule: "../../errors.ts",
      serviceErrors: "ExampleServiceErrors",
    },
  }).shapes;

const openTags = (model = convert()) =>
  Object.fromEntries(
    Object.entries<any>(model.shapes).flatMap(([id, shape]) =>
      Object.entries<any>(shape.members ?? {}).flatMap(([member, def]) =>
        def.traits?.[JSONRPC_OPEN_TAG_TRAIT] === undefined
          ? []
          : [[`${id.split("#")[1]}.${member}`, def.traits[JSONRPC_OPEN_TAG_TRAIT].known]],
      ),
    ),
  );

describe("the dialect", () => {
  test("marks the catch-all arm's discriminator of every open union with the other arms' tags", () => {
    expect(openTags()).toEqual({
      "AuthMethodOther.type": ["agent", "terminal"],
      "AvailableCommandOther.type": ["command"],
      "ContentBlockOther.type": ["text", "image", "audio", "resource_link", "resource"],
      "ElicitationPropertySchemaOther.type": ["string", "number", "array"],
      "MultiSelectItemsOther.type": ["string"],
      "ReplayFromOther.type": ["start"],
      "RequestPermissionOutcomeOther.outcome": ["selected", "cancelled"],
      "SessionUpdateOther.sessionUpdate": [
        "agent_message_chunk",
        "plan_removed",
        "terminal_output_chunk",
        "state_update",
        ...FILLERS,
      ],
      "SessionUpdateStateUpdateOther.state": ["running", "idle"],
      "StateUpdateOther.state": ["running", "idle"],
    });
  });

  test("keeps a catch-all arm's own required members", () => {
    const other = convert().shapes[`${NS}#AuthMethodOther`];
    expect(Object.keys(other.members)).toEqual(["type", "methodId", "name"]);
    expect(other.members.methodId.traits["smithy.api#required"]).toEqual({});
  });

  test("fails when a known tag starts with `_`, which every unknown tag may use", () => {
    expect(() =>
      convert({
        ...DEFINITIONS,
        ReplayFrom: openUnion("type", [
          ["start", "ReplayFromStart"],
          ["_resume", undefined],
        ]),
      }),
    ).toThrow(/tag "_resume" starts with "_"/);
  });

  test("fails when an arm's tag is missing from the catch-all arm's not", () => {
    const { anyOf } = openUnion("type", [["start", "ReplayFromStart"]]);
    expect(() =>
      convert({ ...DEFINITIONS, ReplayFrom: { anyOf: [...anyOf, tagged("type", "resume")] } }),
    ).toThrow(/the arm tagged "resume" is missing from the catch-all arm's not/);
  });

  test("fails when a catch-all arm has no definition to carry its member", () => {
    expect(() =>
      convert({
        ...DEFINITIONS,
        Probe: object({ inline: { anyOf: [tagged("kind", "a"), catchAll("kind", ["a"])] } }),
      }),
    ).toThrow(/needs a definition of its own/);
  });
});

describe("the emitted module", () => {
  test("is the committed fixture the type cases check", async () => {
    await expect(generate()).toMatchFileSnapshot("./__snapshots__/jsonrpc-open-union.example.ts");
  });

  test("types the catch-all tag as OpenTag and checks it against the known tags", () => {
    const code = generate();
    expect(code).toContain(`import type { OpenTag } from "@distilled.cloud/core/open-tag";`);
    expect(code).toMatch(/export interface ContentBlockOther \{\n(?:.*\n)?  type: OpenTag;/);
    expect(code).toContain(`"type": openTag(["text","image","audio","resource_link","resource"])`);
    expect(code.match(/: OpenTag;/g)).toHaveLength(10);
  });

  test("the type cases compile, and the by-design gaps are errors", { timeout: 120_000 }, () => {
    const cache = path.join(devRoot, "node_modules/.cache");
    fs.mkdirSync(cache, { recursive: true });
    const dir = fs.mkdtempSync(path.join(cache, "open-union-"));
    try {
      fs.writeFileSync(
        path.join(dir, "tsconfig.json"),
        JSON.stringify({
          extends: path.join(repoRoot, "tsconfig.base.json"),
          files: [
            path.join(import.meta.dirname, "jsonrpc-open-union.cases.ts"),
            path.join(import.meta.dirname, "__snapshots__/jsonrpc-open-union.example.ts"),
          ],
          compilerOptions: {
            noCheck: false,
            noEmit: true,
            paths: { "@distilled.cloud/core/*": [path.join(repoRoot, "packages/core/src/*")] },
          },
        }),
      );
      const run = spawnSync(tsrs, ["-p", path.join(dir, "tsconfig.json")], {
        cwd: dir,
        encoding: "utf8",
      });
      if (run.error) throw run.error;
      expect(`${run.stdout}${run.stderr}`).toBe("");
      expect(run.status).toBe(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

const validate = (schema: { readonly ast: AST.AST }, value: unknown, exact: boolean) =>
  decoderFor(schema.ast, exact)(value)?.message;

describe("the catch-all arm at run time", () => {
  for (const exact of [false, true]) {
    const mode = exact ? "strict" : "additionalProperties";
    test(`${mode}: a known tag with a valid body passes, a malformed one fails`, () => {
      expect(
        validate(Example.ContentBlock, { type: "image", data: "AA", mimeType: "image/png" }, exact),
      ).toBeUndefined();
      expect(validate(Example.ContentBlock, { type: "image" }, exact)).toBe(
        "Expected a union member, got an object",
      );
      expect(validate(Example.ContentBlockOther, { type: "image" }, exact)).toBe(
        `Expected OpenTag, got "image" at ["type"]`,
      );
      expect(
        validate(
          Example.SessionUpdateStateUpdateOther,
          { sessionUpdate: "state_update", state: "running" },
          exact,
        ),
      ).toBe(`Expected OpenTag, got "running" at ["state"]`);
      expect(validate(Example.AuthMethod, { type: "_vendor/sso" }, exact)).toBeDefined();
    });

    test(`${mode}: unknown and \`_\`-prefixed tags pass with any members`, () => {
      for (const value of [
        { type: "future_variant", anything: 1 },
        { type: "_vendor/thing", nested: { ok: true } },
      ]) {
        expect(validate(Example.ContentBlock, value, exact)).toBeUndefined();
      }
      expect(
        validate(
          Example.SessionUpdate,
          { sessionUpdate: "state_update", state: "_vendor/paused", since: 1 },
          exact,
        ),
      ).toBeUndefined();
      expect(
        validate(Example.AuthMethod, { type: "_vendor/sso", methodId: "m", name: "n" }, exact),
      ).toBeUndefined();
    });
  }

  test("inbound params: a malformed known tag is InvalidParams, unknown tags arrive whole", async () => {
    const results = await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const [clientEnd, agentEnd] = yield* JsonRpc.memoryPair;
          const handlers = JsonRpc.handlers(
            {
              check: JsonRpc.inboundRequest<Example.Probe, Example.Probe>("probe", () => ({
                input: Example.Probe,
                output: Example.Probe,
              })),
            },
            { check: (params) => Effect.succeed(params) },
          );
          yield* JsonRpc.connect(agentEnd, { setup: (agent) => agent.handle(handlers) });
          const client = yield* JsonRpc.connect(clientEnd);
          const send = (block: unknown) => Effect.result(client.request("probe", { block }));
          return [
            yield* send({ type: "image" }),
            yield* send({ type: "image", data: "AA", mimeType: "image/png" }),
            yield* send({ type: "future_variant", anything: 1 }),
            yield* send({ type: "_vendor/thing", nested: { ok: true } }),
          ];
        }),
      ),
    );
    expect(results[0]).toMatchObject({ _tag: "Failure", failure: { code: -32602 } });
    expect(results.slice(1).map((r) => (r._tag === "Success" ? r.success : r))).toEqual([
      { block: { type: "image", data: "AA", mimeType: "image/png" } },
      { block: { type: "future_variant", anything: 1 } },
      { block: { type: "_vendor/thing", nested: { ok: true } } },
    ]);
  });
});
