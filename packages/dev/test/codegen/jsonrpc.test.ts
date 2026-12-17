import { describe, expect, test } from "vitest";
import {
  convertJsonRpcToSmithy,
  JSONRPC_HANDLED_BY_TRAIT,
  JSONRPC_METHOD_TRAIT,
  JSONRPC_NOTIFICATION_TRAIT,
  JSONRPC_PROTOCOL_TRAIT,
  type JsonRpcMethod,
} from "../../src/codegen/jsonrpc.ts";
import { NULLABLE_TRAIT } from "../../src/codegen/openapi.ts";

const NS = "com.example.rpc";
const PEERS = ["server", "client"] as const;
type Peer = (typeof PEERS)[number];

const object = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: "object",
  properties,
  required,
});
const ref = (name: string) => ({ $ref: `#/$defs/${name}` });
const tagged = (key: string, value: string, target: string) => ({
  type: "object",
  properties: { [key]: { type: "string", const: value } },
  required: [key],
  allOf: [ref(target)],
});

const BASE_DEFINITIONS = {
  PingRequest: object({ id: { type: "string" } }, ["id"]),
  PingResponse: object({ ok: { type: "boolean" } }, ["ok"]),
  LogNotification: object({ line: { type: "string" } }, ["line"]),
  CancelNotification: object({ requestId: { type: "integer" } }, ["requestId"]),
};

const BASE_METHODS: JsonRpcMethod<Peer>[] = [
  {
    method: "app/ping",
    kind: "request",
    handledBy: "server",
    params: "PingRequest",
    result: "PingResponse",
  },
  { method: "app/log", kind: "notification", handledBy: "client", params: "LogNotification" },
  { method: "$/cancel", kind: "notification", handledBy: "either", params: "CancelNotification" },
];

const convert = (
  definitions: Record<string, unknown> = BASE_DEFINITIONS,
  methods: JsonRpcMethod<Peer>[] = BASE_METHODS,
) =>
  convertJsonRpcToSmithy<Peer>({
    namespace: NS,
    serviceName: "Example",
    version: "1",
    peers: PEERS,
    definitions,
    methods,
  });

const shape = (model: { shapes: Record<string, any> }, name: string) =>
  model.shapes[`${NS}#${name}`];
const local = (target: string) => target.split("#")[1];
const arms = (model: { shapes: Record<string, any> }, name: string) =>
  Object.values<any>(shape(model, name).members).map((m) => local(m.target));
const enumValues = (model: { shapes: Record<string, any> }, target: string) =>
  Object.values<any>(model.shapes[target].members).map((m) => m.traits["smithy.api#enumValue"]);

describe("methods", () => {
  test("a request, a notification and an either-side method become operations with JSON-RPC traits", () => {
    const model = convert();
    expect(shape(model, "PingApp")).toEqual({
      type: "operation",
      input: { target: `${NS}#PingRequest` },
      output: { target: `${NS}#PingResponse` },
      traits: { [JSONRPC_METHOD_TRAIT]: "app/ping", [JSONRPC_HANDLED_BY_TRAIT]: ["server"] },
    });
    expect(shape(model, "AppLog")).toMatchObject({
      input: { target: `${NS}#LogNotification` },
      output: { target: "smithy.api#Unit" },
      traits: {
        [JSONRPC_METHOD_TRAIT]: "app/log",
        [JSONRPC_NOTIFICATION_TRAIT]: {},
        [JSONRPC_HANDLED_BY_TRAIT]: ["client"],
      },
    });
    expect(shape(model, "Cancel").traits[JSONRPC_HANDLED_BY_TRAIT]).toEqual(["server", "client"]);
    expect(shape(model, "Example")).toMatchObject({
      type: "service",
      version: "1",
      operations: [
        { target: `${NS}#PingApp` },
        { target: `${NS}#AppLog` },
        { target: `${NS}#Cancel` },
      ],
      traits: { [JSONRPC_PROTOCOL_TRAIT]: { peers: ["server", "client"] } },
    });
    expect(Object.values<any>(model.shapes).filter((s) => s.type === "operation")).toHaveLength(3);
  });

  test("an explicit name wins, and a method without params takes Unit", () => {
    const model = convert(BASE_DEFINITIONS, [
      {
        method: "app/ping",
        kind: "request",
        handledBy: "server",
        result: "PingResponse",
        name: "ping",
      },
    ]);
    expect(shape(model, "Ping")).toMatchObject({
      input: { target: "smithy.api#Unit" },
      output: { target: `${NS}#PingResponse` },
    });
  });

  test("a protocol whose methods reference no definitions still converts", () => {
    const model = convert(BASE_DEFINITIONS, [
      { method: "exit", kind: "notification", handledBy: "server", name: "Exit" },
    ]);
    expect(shape(model, "Exit")).toMatchObject({
      input: { target: "smithy.api#Unit" },
      output: { target: "smithy.api#Unit" },
    });
  });

  test("the same wire method may be handled by each peer once", () => {
    const model = convert(BASE_DEFINITIONS, [
      {
        method: "app/log",
        kind: "notification",
        handledBy: "server",
        params: "LogNotification",
        name: "LogToServer",
      },
      {
        method: "app/log",
        kind: "notification",
        handledBy: "client",
        params: "LogNotification",
        name: "LogToClient",
      },
    ]);
    expect(shape(model, "LogToServer").traits[JSONRPC_METHOD_TRAIT]).toBe("app/log");
    expect(shape(model, "LogToClient").traits[JSONRPC_METHOD_TRAIT]).toBe("app/log");
  });
});

describe("schemas", () => {
  test("const discriminators make a tagged union whose arms keep their definition names", () => {
    const model = convert(
      {
        ...BASE_DEFINITIONS,
        Circle: object({ radius: { type: "number" } }, ["radius"]),
        Square: object({ side: { type: "number" } }, ["side"]),
        Shape: {
          anyOf: [
            tagged("kind", "circle", "Circle"),
            tagged("kind", "square", "Square"),
            {
              title: "other",
              type: "object",
              properties: { kind: { type: "string" } },
              required: ["kind"],
              not: {
                anyOf: [
                  object({ kind: { const: "circle" } }, ["kind"]),
                  object({ kind: { const: "square" } }, ["kind"]),
                ],
              },
              additionalProperties: true,
            },
          ],
        },
        DrawRequest: object({ shape: ref("Shape") }, ["shape"]),
      },
      [{ method: "draw", kind: "notification", handledBy: "server", params: "DrawRequest" }],
    );
    expect(shape(model, "Shape").type).toBe("union");
    expect(arms(model, "Shape")).toEqual(["Circle", "Square", "ShapeOther"]);
    const kind = shape(model, "Circle").members.kind;
    expect(kind.traits["smithy.api#required"]).toEqual({});
    expect(enumValues(model, kind.target)).toEqual(["circle"]);
    expect(Object.keys(shape(model, "Circle").members).sort()).toEqual(["kind", "radius"]);
  });

  test("an arm over a definition used elsewhere gets its own shape named after the union and its tag", () => {
    const model = convert(
      {
        ...BASE_DEFINITIONS,
        Circle: object({ radius: { type: "number" } }, ["radius"]),
        Shape: {
          oneOf: [tagged("kind", "circle", "Circle")],
          discriminator: { propertyName: "kind" },
        },
        DrawRequest: object({ shape: ref("Shape"), plain: ref("Circle") }, ["shape"]),
      },
      [{ method: "draw", kind: "notification", handledBy: "server", params: "DrawRequest" }],
    );
    expect(shape(model, "ShapeCircle").members.kind).toBeDefined();
    expect(shape(model, "Circle").members.kind).toBeUndefined();
  });

  test("a union of literals is one enum, with or without a catch-all arm", () => {
    const model = convert(
      {
        ...BASE_DEFINITIONS,
        Color: {
          anyOf: [
            { type: "string", const: "red" },
            { type: "string", const: "blue" },
            { title: "other", type: "string" },
          ],
        },
        Code: {
          anyOf: [
            { title: "A", type: "integer", const: -1 },
            { title: "B", type: "integer", const: -2 },
          ],
        },
        PaintRequest: object({ color: ref("Color"), code: ref("Code") }, ["color"]),
      },
      [{ method: "paint", kind: "notification", handledBy: "server", params: "PaintRequest" }],
    );
    expect(shape(model, "Color").type).toBe("enum");
    expect(enumValues(model, `${NS}#Color`)).toEqual(["red", "blue"]);
    expect(shape(model, "Code").type).toBe("intEnum");
    expect(enumValues(model, `${NS}#Code`)).toEqual([-1, -2]);
  });

  test("a null arm or a null type makes a member nullable", () => {
    const model = convert(
      {
        ...BASE_DEFINITIONS,
        Note: object({ text: { type: "string" } }, ["text"]),
        SaveRequest: object(
          {
            note: { anyOf: [ref("Note"), { type: "null" }] },
            title: { type: ["string", "null"] },
            body: { type: "string" },
          },
          ["note"],
        ),
      },
      [{ method: "save", kind: "notification", handledBy: "server", params: "SaveRequest" }],
    );
    const members = shape(model, "SaveRequest").members;
    expect(members.note).toEqual({
      target: `${NS}#Note`,
      traits: { "smithy.api#required": {}, [NULLABLE_TRAIT]: {} },
    });
    expect(members.title.traits[NULLABLE_TRAIT]).toEqual({});
    expect(members.body.traits?.[NULLABLE_TRAIT]).toBeUndefined();
  });

  test("an object schema with no members is an open map, not a document", () => {
    const model = convert(
      {
        ...BASE_DEFINITIONS,
        Capabilities: { type: "object" },
        HelloRequest: object({ capabilities: { anyOf: [ref("Capabilities"), { type: "null" }] } }),
      },
      [{ method: "hello", kind: "notification", handledBy: "server", params: "HelloRequest" }],
    );
    expect(shape(model, "HelloRequest").members.capabilities.target).toBe(`${NS}#Capabilities`);
    expect(shape(model, "Capabilities")).toMatchObject({
      type: "map",
      value: { target: "smithy.api#Document" },
    });
  });

  test("members beside a union go into every arm, and an arm's literal wins over the base", () => {
    const model = convert(
      {
        ...BASE_DEFINITIONS,
        SetRequest: {
          type: "object",
          properties: { id: { type: "string" }, kind: { type: ["string", "null"] } },
          required: ["id"],
          anyOf: [
            object({ kind: { const: "flag" }, value: { type: "boolean" } }, ["kind", "value"]),
            object({ kind: { const: "text" }, value: { type: "string" } }, ["kind", "value"]),
          ],
        },
      },
      [{ method: "set", kind: "notification", handledBy: "server", params: "SetRequest" }],
    );
    expect(arms(model, "SetRequest")).toEqual(["SetRequestFlag", "SetRequestText"]);
    const flag = shape(model, "SetRequestFlag").members;
    expect(Object.keys(flag).sort()).toEqual(["id", "kind", "value"]);
    expect(flag.id.traits["smithy.api#required"]).toEqual({});
    expect(enumValues(model, flag.kind.target)).toEqual(["flag"]);
  });

  test("an arm that extends a union is a union of that union's arms, each with the arm's tag", () => {
    const model = convert(
      {
        ...BASE_DEFINITIONS,
        Idle: {
          type: "object",
          properties: { note: { type: "string" } },
          anyOf: [
            object({ reason: { const: "done" } }, ["reason"]),
            object({ reason: { const: "failed" }, code: { type: "integer" } }, ["reason", "code"]),
          ],
        },
        Busy: object({ job: { type: "string" } }, ["job"]),
        State: { anyOf: [tagged("state", "idle", "Idle"), tagged("state", "busy", "Busy")] },
        Holder: object({ state: { description: "the state", allOf: [ref("State")] } }, ["state"]),
      },
      [{ method: "app/report", kind: "notification", handledBy: "client", params: "Holder" }],
    );
    expect(arms(model, "State")).toEqual(["StateIdle", "Busy"]);
    expect(arms(model, "StateIdle")).toEqual(["StateIdleDone", "StateIdleFailed"]);
    const failed = shape(model, "StateIdleFailed").members;
    expect(Object.keys(failed).sort()).toEqual(["code", "note", "reason", "state"]);
    expect(failed.code.traits["smithy.api#required"]).toEqual({});
    expect(enumValues(model, failed.state.target)).toEqual(["idle"]);
    expect(enumValues(model, failed.reason.target)).toEqual(["failed"]);
    expect(shape(model, "Holder").members.state.target).toBe(`${NS}#State`);
  });
});

describe("loud failures", () => {
  test.each<[string, Record<string, unknown>, JsonRpcMethod<Peer>[], RegExp]>([
    [
      "a method names a definition that does not exist",
      BASE_DEFINITIONS,
      [
        {
          method: "app/ping",
          kind: "request",
          handledBy: "server",
          params: "Missing",
          result: "PingResponse",
        },
      ],
      /app\/ping: definition Missing does not exist/,
    ],
    [
      "a wire method is declared twice for one peer",
      BASE_DEFINITIONS,
      [
        { method: "app/log", kind: "notification", handledBy: "client", params: "LogNotification" },
        {
          method: "app/log",
          kind: "notification",
          handledBy: "either",
          params: "LogNotification",
          name: "Log2",
        },
      ],
      /app\/log is declared twice for client/,
    ],
    [
      "a request has no result definition",
      BASE_DEFINITIONS,
      [{ method: "app/ping", kind: "request", handledBy: "server", params: "PingRequest" }],
      /app\/ping: a request needs a result definition/,
    ],
    [
      "a notification has a result definition",
      BASE_DEFINITIONS,
      [
        {
          method: "app/log",
          kind: "notification",
          handledBy: "client",
          params: "LogNotification",
          result: "PingResponse",
        },
      ],
      /app\/log: a notification has no result/,
    ],
    [
      "a $ref does not resolve",
      { ...BASE_DEFINITIONS, PingRequest: object({ id: ref("Nowhere") }) },
      BASE_METHODS,
      /PingRequest: \$ref "#\/\$defs\/Nowhere" does not resolve/,
    ],
    [
      "an operation name is taken by a definition",
      BASE_DEFINITIONS,
      [
        {
          method: "app/ping",
          kind: "request",
          handledBy: "server",
          params: "PingRequest",
          result: "PingResponse",
          name: "PingResponse",
        },
      ],
      /app\/ping: operation name com\.example\.rpc#PingResponse is taken by a structure shape/,
    ],
  ])("%s", (_, definitions, methods, error) => {
    expect(() => convert(definitions, methods)).toThrow(error);
  });
});
