import { expect, test } from "vitest";
import { generateService, type SdkSpec } from "../src/codegen/generator.ts";
import { convertOpenApiToSmithy } from "../src/codegen/openapi.ts";
import { applyOperation } from "../src/json-patch.ts";

const spec: SdkSpec = {
  operationDecl: { contextType: "Ctx", commonErrorType: "OpError", protocol: "P" },
  upgrade: { framing: "frames", output: "Frame", from: "../frames.ts" },
};

const generate = (trait: object, sdk = spec) => {
  const model = convertOpenApiToSmithy(
    {
      openapi: "3.1.0",
      info: { title: "t", version: "1" },
      paths: {
        "/exec/{id}": {
          post: {
            operationId: "StartExec",
            parameters: [
              { name: "id", in: "path", required: true, schema: { type: "string" } },
              { name: "detach", in: "query", schema: { type: "boolean" } },
            ],
            responses: { "200": { description: "ok" } },
          },
        },
      },
    },
    {
      namespace: "test",
      serviceName: "T",
      operationNaming: "as-is",
      statusToErrorClass: {},
    } as any,
  );
  applyOperation(model, {
    op: "add",
    path: "/shapes/test#StartExec/traits/com.distilled.duplex#upgrade",
    value: trait,
  } as never);
  const { code, connections } = generateService(model, sdk);
  return { code, modules: connections("t") };
};

const exec = { protocol: "tcp", connection: "Session", name: "exec", input: { detach: false } };

test("a patch turns an operation into a connection, and keeps the operation", () => {
  const { code, modules } = generate(exec);
  expect(code).toContain("export const startExec: API.OperationMethod<");
  expect(modules.map((m) => m.name)).toEqual(["session"]);
  const session = modules[0]!.code;
  expect(session).toContain(
    'export const exec: (input: Omit<StartExecRequest, "detach">) => Layer.Layer<Session, StartExecError | ConnectionError',
  );
  expect(session).toContain(
    'Upgrade.connect(Session, startExec, { protocol: "tcp", input: {"detach":false}, framing: frames })',
  );
  for (const name of ["output", "write", "closeStdin"]) {
    expect(session).toContain(`export const ${name}: `);
  }
});

test("a mark the SDK can't emit fails the run", () => {
  expect(() => generate({ ...exec, input: { nope: 1 } })).toThrow("nope is not in the input");
  expect(() => generate({ ...exec, name: "write" })).toThrow("are the same");
  expect(() => generate(exec, { ...spec, upgrade: undefined })).toThrow("needs `upgrade`");
});
