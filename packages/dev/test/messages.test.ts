import { describe, expect, test } from "vitest";
import { generateService } from "../src/codegen/generator.ts";
import {
  convertMessagesToSmithy,
  messageEmission,
  type MessagesDocument,
} from "../src/codegen/messages.ts";
import { ERROR_MATCHERS_TRAIT, NULLABLE_TRAIT } from "../src/codegen/openapi.ts";
import { privatizeSchemas } from "../src/codegen/privatize.ts";
import { applyOperation } from "../src/json-patch.ts";

const string = { type: "string" };

const document: MessagesDocument = {
  schemas: {
    Update: {
      oneOf: [{ $ref: "#/schemas/TextUpdate" }, { $ref: "#/schemas/PlanUpdate" }],
    },
    TextUpdate: { type: "object", properties: { text: string }, required: ["text"] },
    PlanUpdate: { type: "object", properties: { plan: string }, required: ["plan"] },
  },
  messages: [
    {
      name: "NewSession",
      kind: "request",
      type: "session/new",
      timeout: "5 seconds",
      input: { type: "object", properties: { cwd: string, token: string }, required: ["cwd"] },
      output: { type: "object", properties: { sessionId: string }, required: ["sessionId"] },
    },
    { name: "Cancel", kind: "notification", type: "session/cancel" },
    { name: "Updates", kind: "event", type: "session/update", input: { $ref: "#/schemas/Update" } },
    {
      name: "RequestPermission",
      kind: "ask",
      type: "session/request_permission",
      input: { type: "object", properties: { tool: string }, required: ["tool"] },
      output: { type: "object", properties: { optionId: string }, required: ["optionId"] },
    },
  ],
};

const generate = (patches: ReadonlyArray<object> = [], messages = document) => {
  const model = convertMessagesToSmithy(messages, { namespace: "test", serviceName: "Peer" });
  for (const patch of patches) applyOperation(model, patch as never);
  const { code } = generateService(model, {
    nullableTrait: NULLABLE_TRAIT,
    errorMatchersTrait: ERROR_MATCHERS_TRAIT,
    unionStyle: "untagged",
    ...messageEmission({
      protocol: "PeerProtocol",
      connection: "PeerConnection",
      commonErrorType: "PeerError",
      from: "../peer-protocol.ts",
    }),
  });
  return privatizeSchemas(code).code.replace(/\s+/g, " ");
};

describe("two-way messages", () => {
  test("each kind becomes its operation, and an ask a handler", () => {
    const code = generate();
    expect(code).toContain(
      "export const newSession: (input: NewSessionRequest) => Effect.Effect<NewSessionResponse, NewSessionError, PeerConnection>",
    );
    expect(code).toContain('timeout: "5 seconds"');
    expect(code).toContain(
      "export const cancel: (input?: CancelRequest) => Effect.Effect<void, PeerError, PeerConnection>",
    );
    expect(code).toContain(
      "export const updates: () => Stream.Stream<Result.Result<Update, PeerError>, PeerError, PeerConnection>",
    );
    expect(code).toContain("export type Update = TextUpdate | PlanUpdate;");
    expect(code).toContain(
      "readonly onRequestPermission?: (input: RequestPermissionRequest) => Effect.Effect<RequestPermissionResponse, Duplex.AskRefused, R>;",
    );
    expect(code).not.toContain("export const requestPermission");
  });

  test("a patch adds a message, a typed error and a secret", () => {
    const code = generate([
      {
        op: "add",
        path: "/shapes/test#LoginRequired",
        value: {
          type: "structure",
          members: { message: { target: "smithy.api#String" } },
          traits: { "smithy.api#error": "client", [ERROR_MATCHERS_TRAIT]: [{ code: -32000 }] },
        },
      },
      {
        op: "add",
        path: "/shapes/test#NewSession/errors",
        value: [{ target: "test#LoginRequired" }],
      },
      {
        op: "add",
        path: "/shapes/test#NewSessionRequest/members/token/traits",
        value: { "smithy.api#sensitive": {} },
      },
      {
        op: "add",
        path: "/shapes/test#Ping",
        value: {
          type: "operation",
          input: { target: "smithy.api#Unit" },
          output: { target: "smithy.api#Unit" },
          traits: { "com.distilled.duplex#message": { kind: "request", type: "ping" } },
        },
      },
    ]);
    expect(code).toContain("export type NewSessionError = LoginRequired | PeerError;");
    expect(code).toContain("errors: [LoginRequired]");
    expect(code).toContain("-32000");
    expect(code).toContain("token?: Redacted.Redacted<string>");
    expect(code).toContain("export const ping: (input?: PingRequest) =>");
  });

  test("members beside a union are members of every arm", () => {
    const flag = { type: "object", properties: { on: { type: "boolean" } }, required: ["on"] };
    const code = generate([], {
      schemas: {
        Option: {
          type: "object",
          properties: { id: string, hint: string },
          required: ["id"],
          oneOf: [flag, { $ref: "#/schemas/Choice" }, { type: "null" }],
        },
        Choice: {
          type: "object",
          properties: { hint: { type: "string", enum: ["pick"] } },
          required: ["hint"],
          anyOf: [
            { type: "object", properties: { label: string }, required: ["label"] },
            { type: "object", properties: { index: { type: "integer" } }, required: ["index"] },
          ],
        },
      },
      messages: [
        {
          name: "SetOption",
          kind: "request",
          type: "option/set",
          input: { $ref: "#/schemas/Option" },
          output: {
            type: "object",
            properties: { options: { type: "array", items: { $ref: "#/schemas/Option" } } },
          },
        },
      ],
    });
    expect(code).toContain("export const setOption: (input: Option) =>");
    expect(code).toContain("export type Option = OptionCase0 | OptionChoice;");
    expect(code).toContain(
      "export interface OptionCase0 { on: boolean; id: string; hint?: string | undefined; }",
    );
    expect(code).toContain("export type OptionChoice = OptionChoiceCase0 | OptionChoiceCase1;");
    expect(code).toContain(
      "export interface OptionChoiceCase0 { label: string; hint: OptionChoiceCase0Hint; id: string; }",
    );
  });

  test("a union with an arm that is no object keeps its arms", () => {
    const code = generate([], {
      messages: [
        {
          name: "Updates",
          kind: "event",
          type: "update",
          input: {
            type: "object",
            properties: {
              value: { properties: { id: string }, anyOf: [string, { type: "integer" }] },
            },
          },
        },
      ],
    });
    expect(code).toContain("export type UpdatesRequestValue = string | number;");
  });
});
