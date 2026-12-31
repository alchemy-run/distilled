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
    {
      name: "SendUpdate",
      kind: "notification",
      type: "session/send",
      input: { $ref: "#/schemas/Update" },
    },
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

const generate = (patches: ReadonlyArray<object> = []) => {
  const model = convertMessagesToSmithy(document, { namespace: "test", serviceName: "Peer" });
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
    expect(code).toContain("export const sendUpdate: (input: Update) =>");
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
});
