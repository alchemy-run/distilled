import { describe, expect, test } from "vitest";
import { generateJsonRpc, type JsonRpcEmitOptions } from "../../src/codegen/jsonrpc-emit.ts";
import { convertJsonRpcToSmithy, type JsonRpcMethod } from "../../src/codegen/jsonrpc.ts";
import { SERVICE_TRAIT } from "../../src/codegen/telemetry.ts";

const NS = "com.example.rpc";
type Peer = "server" | "client";

const object = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: "object",
  properties,
  required,
});

const DEFINITIONS = {
  PingRequest: object({ id: { type: "string" } }, ["id"]),
  PingResponse: object({ ok: { type: "boolean" } }, ["ok"]),
  AskRequest: object({ question: { type: "string" } }, ["question"]),
  AskResponse: object({ answer: { type: "string" } }, ["answer"]),
  LogNotification: object({ line: { type: "string" } }, ["line"]),
  CancelNotification: object({ requestId: { type: "integer" } }, ["requestId"]),
};

const METHODS: JsonRpcMethod<Peer>[] = [
  {
    method: "app/ping",
    kind: "request",
    handledBy: "server",
    params: "PingRequest",
    result: "PingResponse",
    name: "Ping",
  },
  {
    method: "user/ask",
    kind: "request",
    handledBy: "client",
    params: "AskRequest",
    result: "AskResponse",
    name: "Ask",
  },
  {
    method: "app/log",
    kind: "notification",
    handledBy: "client",
    params: "LogNotification",
    name: "Log",
  },
  {
    method: "$/cancel",
    kind: "notification",
    handledBy: "either",
    params: "CancelNotification",
    name: "Cancel",
  },
  {
    method: "app/reset",
    kind: "request",
    handledBy: "server",
    result: "PingResponse",
    name: "Reset",
  },
];

const model = () =>
  convertJsonRpcToSmithy<Peer>({
    namespace: NS,
    serviceName: "Example",
    version: "1",
    peers: ["server", "client"],
    definitions: DEFINITIONS,
    methods: METHODS,
  });

const OPTIONS: JsonRpcEmitOptions = {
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
};

const peer = (name: Peer, options: JsonRpcEmitOptions = OPTIONS, m = model()) =>
  generateJsonRpc(m, options).peers.find((p) => p.peer === name)!;

describe("peer modules", () => {
  test("a peer sends what the other peer handles and answers what it handles, either-side methods both ways", () => {
    const client = peer("client");
    expect([client.outbound, client.inbound]).toEqual([3, 3]);
    expect(client.code).toContain(
      `export const ping: API.OperationMethod<PingRequest, PingResponse, ExampleOpError, ExampleConnection> =\n  JsonRpc.request(() => ({\n  method: "app/ping",\n  input: PingRequest,\n  output: PingResponse,\n  serviceErrors: ExampleServiceErrors,\n  protocol: ExampleProtocol,\n}));`,
    );
    expect(client.code).toContain(
      `export const cancel: API.OperationMethod<CancelNotification, void, ExampleNotifyError, ExampleConnection> =\n  JsonRpc.notification(() => ({\n  method: "$/cancel",\n  input: CancelNotification,\n  protocol: ExampleProtocol,\n}));`,
    );
    expect(client.code).toContain(
      `  ask: JsonRpc.inboundRequest<AskRequest, AskResponse, ExampleHandlerError>("user/ask", () => ({`,
    );
    expect(client.code).toContain(
      `  log: JsonRpc.inboundNotification<LogNotification>("app/log", () => ({ input: LogNotification })),`,
    );
    expect(client.code).toContain(
      `export interface ClientHandlers<R = never> {\n  readonly ask?: (params: AskRequest) => Effect.Effect<AskResponse, ExampleHandlerError, R>;\n  readonly cancel?: (params: CancelNotification) => Effect.Effect<void, never, R>;\n  readonly log?: (params: LogNotification) => Effect.Effect<void, never, R>;\n}`,
    );
    expect(client.code).toContain(
      `export const handlers = <R = never>(implementation: ClientHandlers<R>): JsonRpc.Handlers<R> =>`,
    );
    expect(client.code).not.toMatch(/export const (ask|log)\b/);

    const server = peer("server");
    expect([server.outbound, server.inbound]).toEqual([3, 3]);
    expect(server.code).toMatch(/export const ask: API\.OperationMethod</);
    expect(server.code).toContain(`  reset: JsonRpc.inboundRequest<ResetRequest, PingResponse,`);
  });

  test("shapes are emitted once, with a named input for a method without params", () => {
    const generated = generateJsonRpc(model(), OPTIONS);
    expect(generated.operations).toBe(5);
    for (const name of ["PingRequest", "PingResponse", "AskRequest", "ResetRequest"]) {
      expect(generated.shapes).toContain(`export const ${name} =`);
      for (const p of generated.peers) expect(p.code).not.toContain(`export const ${name} =`);
    }
    expect(generated.shapes).toContain("S.Codec<PingRequest>");
    expect(peer("client").code).toMatch(
      /import \{[^}]*\bPingRequest\b[^}]*\} from "\.\.\/example\.ts";/,
    );
  });

  test("telemetry names the span and leaves rpc.method to the wire method", () => {
    const m = model();
    const service = Object.values<any>(m.shapes).find((d) => d.type === "service");
    service.traits[SERVICE_TRAIT] = { system: "jsonrpc" };
    m.shapes[`${NS}#Ping`].traits["com.distilled.telemetry#operation"] = {
      name: "Example.Ping",
      method: "Example/Ping",
    };
    const client = peer("client", OPTIONS, m);
    expect(client.code).toContain(
      `const TELEMETRY = {"system":"jsonrpc","prefix":"Example"} as const;`,
    );
    expect(client.code).toContain(`  telemetry: TELEMETRY,\n  span: "Ping",\n`);
    expect(client.code).not.toContain("Example/Ping");
  });
});

describe("loud failures", () => {
  test.each<[string, (m: any) => void, JsonRpcEmitOptions, RegExp]>([
    [
      "HTTP telemetry on the service",
      (m) => {
        const service = Object.values<any>(m.shapes).find((d) => d.type === "service");
        service.traits[SERVICE_TRAIT] = {
          system: "x",
          responseHeaders: [{ header: "x-request-id", name: "http.request_id" }],
          propagation: "w3c",
        };
      },
      OPTIONS,
      /responseHeaders, hosts or propagation, which are HTTP/,
    ],
    [
      "a method with its own errors",
      (m) => {
        m.shapes[`${NS}#Ping`].errors = [{ target: `${NS}#PingResponse` }];
      },
      OPTIONS,
      /Ping declares its own errors/,
    ],
    [
      "a shapes spec that declares operations",
      () => {},
      {
        ...OPTIONS,
        shapes: {
          ...OPTIONS.shapes,
          operationDecl: { contextType: "C", commonErrorType: "E", protocol: "P" },
        },
      },
      /the shapes spec may not set operationDecl/,
    ],
    [
      "a model without the JSON-RPC service trait",
      (m) => {
        const service = Object.values<any>(m.shapes).find((d) => d.type === "service");
        delete service.traits["com.distilled.jsonrpc#jsonRpc2"];
      },
      OPTIONS,
      /needs com\.distilled\.jsonrpc#jsonRpc2 with two distinct camelCase peers/,
    ],
  ])("%s", (_, edit, options, error) => {
    const m = model();
    edit(m);
    expect(() => generateJsonRpc(m, options)).toThrow(error);
  });
});
