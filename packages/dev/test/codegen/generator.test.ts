import { describe, expect, test } from "vitest";
import { generateService, type SdkSpec } from "../../src/codegen/generator.ts";

const primitiveUnionModel = (kind: "enum" | "intEnum", request: boolean) => ({
  smithy: "2.0",
  shapes: {
    "com.example.union#Example": {
      type: "service",
      version: "2024-01-01",
      operations: [{ target: "com.example.union#GetValue" }],
    },
    "com.example.union#GetValue": {
      type: "operation",
      input: { target: "com.example.union#Request" },
      output: { target: "com.example.union#Response" },
      traits: { "smithy.api#http": { method: "POST", uri: "/value" } },
    },
    "com.example.union#Request": {
      type: "structure",
      traits: { "smithy.api#input": {} },
      members: request ? { value: { target: "com.example.union#Value" } } : {},
    },
    "com.example.union#Response": {
      type: "structure",
      members: { value: { target: "com.example.union#Value" } },
    },
    "com.example.union#Mode": {
      type: kind,
      members: {
        STOP: {
          target: "smithy.api#Unit",
          traits: { "smithy.api#enumValue": kind === "enum" ? "stop" : 1 },
        },
      },
    },
    "com.example.union#Value": {
      type: "union",
      members: {
        mode: { target: "com.example.union#Mode" },
        legacy: { target: "smithy.api#Boolean" },
      },
    },
  },
});

const spec: SdkSpec = {
  unionStyle: "primitive",
  operationDecl: {
    contextType: "ExampleContext",
    commonErrorType: "ExampleError",
    commonErrorClasses: [],
    protocol: "ExampleProtocol",
    retry: "Retry.Retry",
  },
};

describe("operation protocol overrides", () => {
  for (const retry of [undefined, "Retry.Retry"]) {
    for (const overridden of [false, true]) {
      test(`${overridden ? "overridden" : "default"} protocol with ${retry ? "configured" : "disabled"} retries`, () => {
        const { code } = generateService(primitiveUnionModel("enum", false), {
          ...spec,
          operationDecl: {
            contextType: "ExampleContext",
            commonErrorType: "ExampleError",
            commonErrorClasses: [],
            protocol: "ExampleProtocol",
            retry,
            overrides: () =>
              overridden ? { contextType: "PublicContext", protocol: "PublicProtocol" } : undefined,
          },
        });
        expect(code).toContain(`  protocol: ${overridden ? "PublicProtocol" : "ExampleProtocol"},`);
        expect(code).toContain(`  ${overridden ? "PublicContext" : "ExampleContext"}\n>`);
        if (retry) expect(code).toContain(`  retry: ${retry},`);
        else expect(code).not.toContain("  retry:");
      });
    }
  }
});

describe("primitive union generation", () => {
  for (const kind of ["enum", "intEnum"] as const) {
    for (const request of [false, true]) {
      test(`${kind}/Boolean stays open when ${request ? "request-reachable" : "response-only"}`, () => {
        const { code } = generateService(primitiveUnionModel(kind, request), spec);
        const primitive = kind === "enum" ? "string" : "number";
        expect(code).toContain(`export type Value = Mode | (${primitive} & {}) | boolean;`);
        expect(code).toContain(
          "export const Value: S.Schema<Value> = /*@__PURE__*/ S.Union([Mode, S.Boolean]);",
        );
        expect(code).toContain(
          kind === "enum" ? "export const Mode = S.String;" : "export const Mode = S.Number;",
        );
        expect(code).not.toContain("export type Value = Mode | boolean;");
      });
    }
  }

  test("opaque-cases retains its existing primitive union codec", () => {
    const { code } = generateService(primitiveUnionModel("enum", false), {
      ...spec,
      unionStyle: "opaque-cases",
    });
    expect(code).toContain("export type Value = Mode | boolean;");
    expect(code).toContain(
      "export const Value = /*@__PURE__*/ S.Unknown.pipe(T.UnionCases([[],[]]));",
    );
    expect(code).not.toContain("S.Union([Mode, S.Boolean])");
  });

  test("primitive union emission requires an explicit style", () => {
    expect(() =>
      generateService(primitiveUnionModel("enum", false), {
        ...spec,
        unionStyle: undefined,
      }),
    ).toThrow("no union emission configured for shape com.example.union#Value");
  });

  test("primitive style rejects object cases", () => {
    const model = primitiveUnionModel("enum", false);
    model.shapes["com.example.union#Value"].members.mode.target = "com.example.union#Request";
    expect(() => generateService(model, spec)).toThrow(
      "no union emission configured for shape com.example.union#Value",
    );
  });

  test("custom union emission retains precedence", () => {
    const { code } = generateService(primitiveUnionModel("enum", false), {
      ...spec,
      union: ({ name }) => [`export type ${name} = CustomUnion;`],
    });
    expect(code).toContain("export type Value = CustomUnion;");
    expect(code).not.toContain("S.Union([Mode, S.Boolean])");
  });
});

describe("models without operations", () => {
  const typesOnly = {
    smithy: "2.0",
    shapes: {
      "com.example.hooks#PingEvent": {
        type: "structure",
        members: { zen: { target: "smithy.api#String" } },
      },
    },
  };

  test("emit nothing by default", () => {
    expect(generateService(typesOnly, spec).code).toBe("");
  });

  test("emit the shapes extraRoots names", () => {
    const { code, operations } = generateService(typesOnly, {
      ...spec,
      extraRoots: () => ["com.example.hooks#PingEvent"],
    });
    expect(operations).toBe(0);
    expect(code).toContain("export interface PingEvent {");
  });
});

describe("operation type annotation overrides", () => {
  test("replace the annotation and cast the value to it", () => {
    const { code } = generateService(primitiveUnionModel("enum", false), {
      ...spec,
      operationDecl: {
        ...spec.operationDecl!,
        overrides: () => ({ typeAnnotation: "API.OperationMethod<A, B, C, D> & Overload" }),
      },
    });
    expect(code).toContain("export const getValue: API.OperationMethod<A, B, C, D> & Overload =");
    expect(code).toMatch(/\}\)\) as any;/);
  });
});

describe("pagination over a bare-array response", () => {
  const model = {
    smithy: "2.0",
    shapes: {
      "ns#Example": { type: "service", version: "1", operations: [{ target: "ns#ListThings" }] },
      "ns#ListThings": {
        type: "operation",
        input: { target: "ns#ListThingsRequest" },
        output: { target: "ns#ListThingsResponse" },
        traits: {
          "smithy.api#http": { method: "GET", uri: "/things" },
          "smithy.api#paginated": {
            mode: "link",
            inputToken: "page",
            pageSize: "per_page",
            items: "body",
          },
        },
      },
      "ns#ListThingsRequest": {
        type: "structure",
        traits: { "smithy.api#input": {} },
        members: {
          page: { target: "smithy.api#Integer", traits: { "smithy.api#httpQuery": "page" } },
          per_page: {
            target: "smithy.api#Integer",
            traits: { "smithy.api#httpQuery": "per_page" },
          },
        },
      },
      "ns#ListThingsResponse": {
        type: "structure",
        members: { body: { target: "ns#ThingList", traits: { "ns#raw": {} } } },
      },
      "ns#ThingList": { type: "list", member: { target: "ns#Thing" } },
      "ns#Thing": { type: "structure", members: { id: { target: "smithy.api#String" } } },
    },
  };
  const pageSpec: SdkSpec = {
    ...spec,
    extraBindings: [
      {
        trait: "ns#raw",
        binding: "rawResponse",
        pipe: "T.RawResponse()",
        rootPipe: "T.RawResponseRoot()",
      },
    ],
    paginationProfiles: { link: { strategy: "paginateLink", itemsFallback: "" } },
  };

  test("items naming the sole member keeps the response the array and types items as its element", () => {
    const { code } = generateService(model, pageSpec);
    expect(code).toContain("export type ListThingsResponse = ThingList;");
    expect(code).toMatch(
      /PaginatedOperationMethod<\s*ListThingsRequest,\s*ListThingsResponse,\s*ListThingsError,\s*ExampleContext,\s*Thing\s*>/,
    );
  });

  test.each(["paginatePageNumber", undefined] as const)(
    "accepts an items-only pagination trait with strategy %s",
    (strategy) => {
      const operation = model.shapes["ns#ListThings"];
      const numbered = {
        ...model,
        shapes: {
          ...model.shapes,
          "ns#ListThings": {
            ...operation,
            traits: {
              ...operation.traits,
              "smithy.api#paginated": {
                ...operation.traits["smithy.api#paginated"],
                mode: "page",
              },
            },
          },
        },
      };
      const { code } = generateService(numbered, {
        ...pageSpec,
        paginationProfiles: {
          page: { strategy, itemsFallback: "" },
        },
      });
      expect(code).toContain("export type ListThingsResponse = ThingList;");
      expect(code).toMatch(
        /PaginatedOperationMethod<\s*ListThingsRequest,\s*ListThingsResponse,\s*ListThingsError,\s*ExampleContext,\s*Thing\s*>/,
      );
      if (strategy) expect(code).toContain("paginatePageNumber");
    },
  );

  test("a profile that injects a page member keeps the struct form", () => {
    const { code } = generateService(model, {
      ...pageSpec,
      paginationProfiles: {
        link: {
          strategy: "paginateLink",
          itemsFallback: "",
          syntheticOutputs: ["resultInfo"],
          injectOutputMember: {
            tsName: "resultInfo",
            interfaceLines: ["  resultInfo?: string | null;"],
            structLine: `  "resultInfo": S.optional(S.NullOr(S.String)),`,
          },
        },
      },
    });
    expect(code).not.toContain("export type ListThingsResponse = ThingList;");
    expect(code).toContain("resultInfo?: string | null;");
  });
});

const grpcModel = () => ({
  smithy: "2.0",
  shapes: {
    "com.example.grpc#Echo": {
      type: "service",
      version: "1.0",
      operations: [{ target: "com.example.grpc#Say" }, { target: "com.example.grpc#Count" }],
    },
    "com.example.grpc#Say": {
      type: "operation",
      input: { target: "com.example.grpc#SayRequest" },
      output: { target: "com.example.grpc#SayResponse" },
      traits: { "smithy.api#http": { method: "POST", uri: "/echo.Echo/Say" } },
    },
    "com.example.grpc#Count": {
      type: "operation",
      input: { target: "com.example.grpc#SayRequest" },
      output: { target: "com.example.grpc#CountStream" },
      traits: {
        "smithy.api#http": { method: "POST", uri: "/echo.Echo/Count" },
        "com.distilled.grpc#serverStreaming": {},
      },
    },
    "com.example.grpc#SayRequest": {
      type: "structure",
      traits: { "smithy.api#input": {} },
      members: {
        text: { target: "smithy.api#String", traits: { "smithy.api#default": "" } },
        shared: { target: "com.example.grpc#Shared" },
      },
    },
    "com.example.grpc#SayResponse": {
      type: "structure",
      members: {
        text: { target: "smithy.api#String", traits: { "smithy.api#default": "" } },
        note: { target: "smithy.api#String" },
        shared: { target: "com.example.grpc#Shared" },
      },
    },
    "com.example.grpc#Shared": {
      type: "structure",
      members: {
        label: { target: "smithy.api#String", traits: { "smithy.api#default": "" } },
      },
    },
    "com.example.grpc#CountStream": {
      type: "structure",
      members: {
        items: {
          target: "com.example.grpc#SayResponseList",
          traits: { "smithy.api#required": {} },
        },
      },
    },
    "com.example.grpc#SayResponseList": {
      type: "list",
      member: { target: "com.example.grpc#SayResponse" },
    },
  },
});

describe("proto3 defaults and server streams", () => {
  const { code } = generateService(grpcModel(), { ...spec, streams: true });

  test("a member with a default is required in a response-only shape", () => {
    expect(code).toMatch(
      /export interface SayResponse \{\s*text: string;\s*note\?: string \| undefined;/,
    );
  });

  test("a member with a default stays optional where a request reaches it", () => {
    expect(code).toMatch(/export interface SayRequest \{\s*text\?: string \| undefined;/);
    expect(code).toMatch(/export interface Shared \{\s*label\?: string \| undefined;/);
  });

  test("a server-streaming operation is made with makeStreaming", () => {
    expect(code).toContain("API.StreamingOperationMethod<");
    expect(code).toContain("API.makeStreaming(");
    expect(code).toMatch(/export const say: API\.OperationMethod</);
  });
});

describe("whole-body responses", () => {
  test("a nullable response body becomes a `| null` output type", () => {
    const { code } = generateService(
      {
        smithy: "2.0",
        shapes: {
          "com.example.raw#Example": {
            type: "service",
            version: "2024-01-01",
            operations: [{ target: "com.example.raw#ListThings" }],
          },
          "com.example.raw#ListThings": {
            type: "operation",
            input: { target: "smithy.api#Unit" },
            output: { target: "com.example.raw#ListThingsResponse" },
            traits: { "smithy.api#http": { method: "GET", uri: "/things" } },
          },
          "com.example.raw#ListThingsResponse": {
            type: "structure",
            traits: { "smithy.api#output": {} },
            members: {
              body: {
                target: "com.example.raw#Things",
                traits: {
                  "com.example.raw#rawResponse": {},
                  "com.example.raw#nullable": {},
                  "smithy.api#required": {},
                },
              },
            },
          },
          "com.example.raw#Things": { type: "list", member: { target: "smithy.api#String" } },
        },
      },
      {
        ...spec,
        nullableTrait: "com.example.raw#nullable",
        extraBindings: [
          {
            trait: "com.example.raw#rawResponse",
            binding: "rawResponse",
            pipe: "T.RawResponse()",
            rootPipe: "T.RawResponseRoot()",
          },
        ],
      },
    );
    expect(code).toContain("export type ListThingsResponse = Things | null;");
    expect(code).toContain("S.NullOr(Things).pipe(T.RawResponseRoot())");
  });

  test("a bare array response body becomes an array output type", () => {
    const { code } = generateService(
      {
        smithy: "2.0",
        shapes: {
          "com.example.raw#Example": {
            type: "service",
            version: "2024-01-01",
            operations: [{ target: "com.example.raw#ListThings" }],
          },
          "com.example.raw#ListThings": {
            type: "operation",
            input: { target: "smithy.api#Unit" },
            output: { target: "com.example.raw#ListThingsResponse" },
            traits: { "smithy.api#http": { method: "GET", uri: "/things" } },
          },
          "com.example.raw#ListThingsResponse": {
            type: "structure",
            traits: { "smithy.api#output": {} },
            members: {
              body: {
                target: "com.example.raw#Things",
                traits: {
                  "com.example.raw#rawResponse": {},
                  "smithy.api#required": {},
                },
              },
            },
          },
          "com.example.raw#Things": { type: "list", member: { target: "smithy.api#String" } },
        },
      },
      {
        ...spec,
        extraBindings: [
          {
            trait: "com.example.raw#rawResponse",
            binding: "rawResponse",
            pipe: "T.RawResponse()",
            rootPipe: "T.RawResponseRoot()",
          },
        ],
      },
    );
    expect(code).toContain("export type ListThingsResponse = Things;");
    expect(code).toContain("Things.pipe(T.RawResponseRoot())");
  });
});

describe("distilled.retry#policy", () => {
  const withRetryTraits = (service?: object, operation?: object) => {
    const model = primitiveUnionModel("enum", false) as any;
    const shapes = model.shapes;
    if (service) shapes["com.example.union#Example"].traits = { "distilled.retry#policy": service };
    if (operation) {
      shapes["com.example.union#GetValue"].traits["distilled.retry#policy"] = operation;
    }
    return model;
  };

  test("no trait emits no retryPolicy", () => {
    expect(generateService(withRetryTraits(), spec).code).not.toContain("retryPolicy");
  });

  test("the service's trait applies to its operations", () => {
    const { code } = generateService(withRetryTraits({ maxAttempts: 4, baseMs: 25 }), spec);
    expect(code).toContain(`  retryPolicy: {"maxAttempts":4,"baseMs":25},`);
  });

  test("the operation's trait wins over the service's, key by key", () => {
    const { code } = generateService(
      withRetryTraits({ maxAttempts: 4, baseMs: 25 }, { baseMs: 100, capMs: 5000 }),
      spec,
    );
    expect(code).toContain(`  retryPolicy: {"maxAttempts":4,"baseMs":100,"capMs":5000},`);
  });

  test("an unknown key or a bad number fails the generation", () => {
    expect(() => generateService(withRetryTraits({ retries: 2 }), spec)).toThrow(/unknown key/);
    expect(() => generateService(withRetryTraits({ maxAttempts: 0 }), spec)).toThrow(/whole/);
    expect(() => generateService(withRetryTraits({ baseMs: 1.5 }), spec)).toThrow(/whole/);
    expect(() => generateService(withRetryTraits({ factor: 0.5 }), spec)).toThrow(/at least 1/);
  });

  test("factor may be fractional", () => {
    const { code } = generateService(withRetryTraits({ factor: 1.3 }), spec);
    expect(code).toContain(`  retryPolicy: {"factor":1.3},`);
  });
});

describe("service errors", () => {
  const error = (status: number) => ({
    type: "structure",
    members: {},
    traits: { "smithy.api#error": "client", "smithy.api#httpError": status },
  });
  const model = () => ({
    smithy: "2.0",
    shapes: {
      "com.example.errors#Example": {
        type: "service",
        version: "2024-01-01",
        operations: [{ target: "com.example.errors#GetValue" }],
        errors: [{ target: "com.example.errors#Denied" }, { target: "com.example.errors#Missing" }],
      },
      "com.example.errors#GetValue": {
        type: "operation",
        input: { target: "smithy.api#Unit" },
        output: { target: "smithy.api#Unit" },
        errors: [{ target: "com.example.errors#Missing" }],
        traits: { "smithy.api#http": { method: "GET", uri: "/value" } },
      },
      "com.example.errors#Denied": error(403),
      "com.example.errors#Missing": error(404),
    },
  });

  test("every operation returns the service's errors, after its own", () => {
    const { code } = generateService(model(), spec);
    expect(code).toContain("export class Denied ");
    expect(code).toContain("  errors: [Missing, Denied],");
  });
});

describe("error categories trait", () => {
  const model = (categories: unknown) => ({
    smithy: "2.0",
    shapes: {
      "com.example.cat#Example": {
        type: "service",
        version: "2024-01-01",
        operations: [{ target: "com.example.cat#CreateThing" }],
      },
      "com.example.cat#CreateThing": {
        type: "operation",
        input: { target: "smithy.api#Unit" },
        output: { target: "smithy.api#Unit" },
        errors: [{ target: "com.example.cat#ThingExists" }],
        traits: { "smithy.api#http": { method: "POST", uri: "/thing" } },
      },
      "com.example.cat#ThingExists": {
        type: "structure",
        members: {},
        traits: {
          "smithy.api#error": "client",
          "smithy.api#httpError": 409,
          "distilled.errors#categories": categories,
        },
      },
    },
  });

  test("adds the declared categories after the status's", () => {
    const { code } = generateService(model(["AlreadyExistsError"]), spec);
    expect(code).toContain(".pipe(C.withConflictError, C.withAlreadyExistsError)");
  });

  test("rejects a category core does not define", () => {
    expect(() => generateService(model(["AlreadyExists"]), spec)).toThrow(
      /distilled\.errors#categories/,
    );
  });
});

describe("error class member declarations", () => {
  const model = () => ({
    smithy: "2.0",
    shapes: {
      "com.example.err#Example": {
        type: "service",
        version: "2024-01-01",
        operations: [{ target: "com.example.err#GetThing" }],
      },
      "com.example.err#GetThing": {
        type: "operation",
        input: { target: "smithy.api#Unit" },
        output: { target: "smithy.api#Unit" },
        errors: [
          { target: "com.example.err#BadRequest" },
          { target: "com.example.err#TooManyRequests" },
          { target: "com.example.err#Conflict" },
        ],
        traits: {
          "smithy.api#http": { method: "GET", uri: "/thing" },
          "distilled.errors#bodies": [{ status: 409, target: "com.example.err#ConflictBody" }],
        },
      },
      "com.example.err#ConflictBody": {
        type: "structure",
        members: { reason: { target: "smithy.api#String", traits: { "smithy.api#required": {} } } },
      },
      "com.example.err#BadRequest": {
        type: "structure",
        members: {},
        traits: { "smithy.api#error": "client", "smithy.api#httpError": 400 },
      },
      "com.example.err#TooManyRequests": {
        type: "structure",
        members: {},
        traits: { "smithy.api#error": "client", "smithy.api#httpError": 429 },
      },
      "com.example.err#Conflict": {
        type: "structure",
        members: {},
        traits: { "smithy.api#error": "client", "smithy.api#httpError": 409 },
      },
    },
  });

  test("emits declare readonly types for default, response, documented-body, and retryAfter fields", () => {
    const { code } = generateService(model(), spec);
    expect(code).toContain('import type * as Duration from "effect/Duration";');
    expect(code).toContain(
      "  declare readonly code: number;\n" +
        "  declare readonly message: string;\n" +
        "  declare readonly body?: unknown;\n" +
        "  declare readonly headers?: { readonly [key: string]: string };",
    );
    expect(code).toContain("  declare readonly retryAfter?: Duration.Duration;");
    expect(code).toContain("  declare readonly body?: ConflictBody | string;");
  });

  test("omits effect/Duration import when no error declares retryAfter", () => {
    const single = model();
    single.shapes["com.example.err#GetThing"].errors = [{ target: "com.example.err#BadRequest" }];
    const { code } = generateService(single, spec);
    expect(code).not.toContain('from "effect/Duration"');
  });

  test("emits declare readonly types for custom defaultFields", () => {
    const single = model();
    single.shapes["com.example.err#GetThing"].errors = [{ target: "com.example.err#BadRequest" }];
    const { code } = generateService(single, {
      ...spec,
      errors: {
        defaultFields: () => [
          `  code: S.optional(S.Number),`,
          `  message: S.String,`,
          `  status: S.optional(S.String),`,
          `  details: S.optional(S.Array(S.Unknown)),`,
        ],
      },
    });
    expect(code).toContain(
      "  declare readonly code?: number;\n" +
        "  declare readonly message: string;\n" +
        "  declare readonly status?: string;\n" +
        "  declare readonly details?: readonly unknown[];\n" +
        "  declare readonly body?: unknown;\n" +
        "  declare readonly headers?: { readonly [key: string]: string };",
    );
  });

  test("handles quoted property names and errors.field overrides without referencing unemitted shapes", () => {
    const customModel = {
      smithy: "2.0",
      shapes: {
        "com.example.err#Example": {
          type: "service",
          version: "2024-01-01",
          operations: [{ target: "com.example.err#GetThing" }],
        },
        "com.example.err#GetThing": {
          type: "operation",
          input: { target: "smithy.api#Unit" },
          output: { target: "smithy.api#Unit" },
          errors: [{ target: "com.example.err#CustomError" }],
          traits: { "smithy.api#http": { method: "GET", uri: "/thing" } },
        },
        "com.example.err#Mode": {
          type: "enum",
          members: {
            OK: { target: "smithy.api#Unit", traits: { "smithy.api#enumValue": "ok" } },
          },
        },
        "com.example.err#CustomError": {
          type: "structure",
          members: {
            mode: { target: "com.example.err#Mode" },
            "x.y": { target: "smithy.api#String" },
          },
          traits: { "smithy.api#error": "client", "smithy.api#httpError": 400 },
        },
      },
    };
    const { code } = generateService(customModel, {
      ...spec,
      errors: {
        field: (name) =>
          name === "mode" ? `  mode: S.Literal("ok"),` : `  ${JSON.stringify(name)}: S.String,`,
      },
    });
    expect(code).toContain('  declare readonly mode: "ok";');
    expect(code).toContain('  declare readonly "x.y": string;');
    expect(code).not.toContain("declare readonly mode: Mode");
  });
});
