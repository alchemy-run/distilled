import { stripTypeScriptTypes } from "node:module";
import { decoderFor } from "@distilled.cloud/core/response-validation-strict";
import * as S from "@distilled.cloud/core/schema-lite";
import * as T from "@distilled.cloud/core/trait";
import { describe, expect, test } from "vitest";
import { generateService, type SdkSpec } from "../../src/codegen/generator.ts";
import { OPEN_ENUM_TRAIT } from "../../src/codegen/members.ts";
import { convertOpenApiToSmithy } from "../../src/codegen/openapi.ts";
import { convertProtoToSmithy, parseProto } from "../../src/codegen/proto.ts";
import { typecheck } from "./typecheck.ts";

const NS = "com.example";
const NULLABLE = `${NS}#nullable`;
const open = { [OPEN_ENUM_TRAIT]: {} };
const required = { "smithy.api#required": {} };
const member = (target: string, traits?: Record<string, unknown>) => ({
  target,
  ...(traits ? { traits } : {}),
});
const enumOf = (
  values: readonly (string | number)[],
  traits?: Record<string, unknown>,
  type: "enum" | "intEnum" = typeof values[0] === "number" ? "intEnum" : "enum",
) => ({
  type,
  members: Object.fromEntries(
    values.map((v) => [`V${v}`, member("smithy.api#Unit", { "smithy.api#enumValue": v })]),
  ),
  ...(traits ? { traits } : {}),
});

const model = {
  smithy: "2.0",
  shapes: {
    [`${NS}#Example`]: {
      type: "service",
      version: "1",
      operations: [{ target: `${NS}#PutThing` }],
    },
    [`${NS}#PutThing`]: {
      type: "operation",
      input: { target: `${NS}#PutThingRequest` },
      output: { target: `${NS}#Thing` },
      traits: { "smithy.api#http": { method: "POST", uri: "/things" } },
    },
    [`${NS}#PutThingRequest`]: {
      type: "structure",
      traits: { "smithy.api#input": {} },
      members: {
        plan: member(`${NS}#Plan`),
        status: member(`${NS}#Status`),
        level: member(`${NS}#Level`),
      },
    },
    [`${NS}#Thing`]: {
      type: "structure",
      members: {
        plan: member(`${NS}#Plan`, required),
        maybe_plan: member(`${NS}#Plan`, { [NULLABLE]: {} }),
        plans: member(`${NS}#PlanList`, required),
        plan_by_name: member(`${NS}#PlanMap`, required),
        level: member(`${NS}#Level`, required),
        status: member(`${NS}#Status`, required),
        shape: member(`${NS}#Shape`, required),
      },
    },
    [`${NS}#Plan`]: enumOf(["free", "pro"], open),
    [`${NS}#Level`]: enumOf([1, 2], open),
    [`${NS}#Status`]: enumOf(["active", "deleted"]),
    [`${NS}#PlanList`]: { type: "list", member: member(`${NS}#Plan`) },
    [`${NS}#PlanMap`]: {
      type: "map",
      key: member("smithy.api#String"),
      value: member(`${NS}#Plan`),
    },
    [`${NS}#Shape`]: {
      type: "union",
      members: { circle: member(`${NS}#Circle`), square: member(`${NS}#Square`) },
    },
    [`${NS}#Circle`]: {
      type: "structure",
      members: {
        kind: member(`${NS}#CircleKind`, required),
        radius: member("smithy.api#Double", required),
        unit: member(`${NS}#Unit`, required),
      },
    },
    [`${NS}#Square`]: {
      type: "structure",
      members: {
        kind: member(`${NS}#SquareKind`, required),
        side: member("smithy.api#Double", required),
      },
    },
    [`${NS}#CircleKind`]: enumOf(["circle"]),
    [`${NS}#SquareKind`]: enumOf(["square"]),
    [`${NS}#Unit`]: enumOf(["cm"], open),
  },
};

const spec: SdkSpec = {
  header: () =>
    [
      `import * as S from "@distilled.cloud/core/schema-lite";`,
      `import * as T from "@distilled.cloud/core/trait";`,
      "",
    ].join("\n"),
  operation: () => "",
  unionStyle: "untagged",
  nullableTrait: NULLABLE,
  operationDecl: {
    contextType: "ExampleContext",
    commonErrorType: "ExampleError",
    commonErrorClasses: [],
    protocol: "ExampleProtocol",
  },
};

const generated = generateService(model, spec).code;

describe("open enums", () => {
  test("the alias carries the open arm and references stay plain", () => {
    expect(generated).toContain(`export type Plan = "free" | "pro" | (string & {});`);
    expect(generated).toContain(`export type Level = 1 | 2 | (number & {});`);
    expect(generated).toContain(`export const Plan = S.String;`);
    expect(generated).toContain(`export const Level = S.Number;`);
    expect(generated).toContain(`  plan?: Plan | undefined;`);
    expect(generated).toContain(`  plan: Plan;`);
    expect(generated).toContain(`export type PlanList = Array<Plan>;`);
    expect(generated).not.toContain(`Plan | (string & {})`);
    expect(generated).not.toContain(`Level | (number & {})`);
  });

  test("an unmarked enum keeps a closed alias that requests re-open", () => {
    expect(generated).toContain(`export type Status = "active" | "deleted";`);
    expect(generated).toContain(`  status?: Status | (string & {}) | undefined;`);
    expect(generated).toContain(`  status: Status;`);
  });

  test("a primitive union does not re-open an open arm", () => {
    const { code } = generateService(
      {
        smithy: "2.0",
        shapes: {
          [`${NS}#Example`]: {
            type: "service",
            version: "1",
            operations: [{ target: `${NS}#GetValue` }],
          },
          [`${NS}#GetValue`]: {
            type: "operation",
            input: { target: `${NS}#GetValueRequest` },
            output: { target: `${NS}#GetValueResponse` },
            traits: { "smithy.api#http": { method: "GET", uri: "/value" } },
          },
          [`${NS}#GetValueRequest`]: {
            type: "structure",
            traits: { "smithy.api#input": {} },
            members: {},
          },
          [`${NS}#GetValueResponse`]: {
            type: "structure",
            members: { value: member(`${NS}#Value`) },
          },
          [`${NS}#Value`]: {
            type: "union",
            members: {
              plan: member(`${NS}#Plan`),
              status: member(`${NS}#Status`),
              count: member("smithy.api#Integer"),
            },
          },
          [`${NS}#Plan`]: enumOf(["free", "pro"], open),
          [`${NS}#Status`]: enumOf(["active", "deleted"]),
        },
      },
      { ...spec, unionStyle: "primitive" },
    );
    expect(code).toContain(`export type Value = Plan | Status | (string & {}) | number;`);
  });

  test("a union arm's discriminant stays closed, and a marked one-value enum is not one", () => {
    expect(generated).toContain(`export type CircleKind = "circle";`);
    expect(generated).toContain(`export type SquareKind = "square";`);
    expect(generated).toContain(`export type Unit = "cm" | (string & {});`);
    expect(generated).toContain(`  unit: Unit;`);

    const tagged = (kind: Record<string, unknown> | undefined) =>
      generateService(
        {
          ...model,
          shapes: {
            ...model.shapes,
            [`${NS}#CircleKind`]: enumOf(["circle"], kind),
            [`${NS}#SquareKind`]: enumOf(["square"], kind),
          },
        },
        { ...spec, unionStyle: "opaque-cases" },
      ).code;
    expect(tagged(undefined)).toContain(`{"key":"kind","values":["circle","square"]}`);
    expect(tagged(open)).not.toContain(`"key":"kind"`);
  });
});

const consumer = `
import type { Level, Plan, PutThingRequest, Thing } from "./fixture.ts";

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

declare const thing: Thing;

export const aliasKeepsLiterals: Same<Plan, "free" | "pro" | (string & {})> = true;
export const aliasIsNotString: Same<Plan, string> = false;
export const intAliasKeepsLiterals: Same<Level, 1 | 2 | (number & {})> = true;
export const intAliasIsNotNumber: Same<Level, number> = false;

export const known: Plan = "pro";
export const unlisted: Plan = "enterprise";
export const unlistedLevel: Level = 3;
export const response: Thing = { ...thing, plan: "enterprise", plans: ["free", "team"], level: 9 };
export const request: PutThingRequest = { plan: "enterprise", status: "archived", level: 9 };

export const nullable: Same<Thing["maybe_plan"], Plan | null | undefined> = true;
export const listElement: Same<Thing["plans"][number], Plan> = true;
export const mapValue: Same<Thing["plan_by_name"][string], Plan | undefined> = true;
export const fallback = (t: Thing) => t.maybe_plan ?? ("none" as const);
export const inferred: Same<
  ReturnType<typeof fallback>,
  "free" | "pro" | "none" | (string & {})
> = true;

// @ts-expect-error a response value may be one the spec does not list
export const closedRead: "free" | "pro" = thing.plan;

export const label = (plan: Plan): string => {
  switch (plan) {
    case "free":
      return "Free";
    case "pro":
      return "Pro";
    default: {
      // @ts-expect-error the listed cases do not exhaust an open enum
      const rest: never = plan;
      return rest;
    }
  }
};

export const table: Record<Plan, number> = { free: 1, pro: 2, team: 3 };
// @ts-expect-error a record keyed by an open enum still needs every listed key
export const partial: Record<Plan, number> = { free: 1 };

export const closedResponse: "active" | "deleted" = thing.status;
// @ts-expect-error an unmarked enum's response type lists every value
export const notAStatus: Thing["status"] = "archived";

export const narrowed = thing.shape.kind === "circle" ? thing.shape.radius : thing.shape.side;
`;

const evaluate = (code: string): Record<string, any> => {
  const js = stripTypeScriptTypes(code)
    .replace(/^import .*$/gm, "")
    .replace(/^export /gm, "");
  const names = [...js.matchAll(/^const ([A-Za-z]\w*)/gm)].map((m) => m[1]!);
  return new Function("S", "T", `${js}\nreturn { ${names.join(", ")} };`)(S, T);
};

describe("open enum types and schemas agree", () => {
  test("types keep the listed values and accept any other", { timeout: 60_000 }, () => {
    expect(typecheck({ "fixture.ts": generated, "consumer.ts": consumer })).toEqual([]);
  });

  test("the schema accepts an unlisted value in every validating mode", () => {
    const { Thing } = evaluate(generated);
    const body = {
      plan: "enterprise",
      maybe_plan: null,
      plans: ["free", "team"],
      plan_by_name: { a: "team" },
      level: 9,
      status: "active",
      shape: { kind: "circle", radius: 1, unit: "mm" },
    };
    for (const exact of [false, true]) {
      expect(decoderFor(Thing.ast, exact)(body)).toBeUndefined();
      expect(decoderFor(Thing.ast, exact)({ ...body, plan: 1 })).toBeDefined();
    }
  });
});

describe("OpenAPI string literals next to a plain string", () => {
  const convert = (schemas: Record<string, unknown>) =>
    convertOpenApiToSmithy(
      {
        openapi: "3.1.0",
        info: { title: "Models", version: "1" },
        components: { schemas },
        paths: {
          "/message": {
            get: {
              operationId: "getMessage",
              responses: {
                "200": {
                  content: {
                    "application/json": { schema: { $ref: "#/components/schemas/Message" } },
                  },
                },
              },
            },
          },
        },
      },
      { namespace: NS, serviceName: "Models" },
    );
  const values = (shape: any) =>
    Object.values<any>(shape.members).map((m) => m.traits["smithy.api#enumValue"]);
  const message = (properties: Record<string, unknown>) => ({ type: "object", properties });

  test("enum and const branches fold into one open enum", () => {
    const { shapes } = convert({
      Message: message({
        model: { $ref: "#/components/schemas/Model" },
        beta: { anyOf: [{ type: "string" }, { $ref: "#/components/schemas/KnownBeta" }] },
        tier: { oneOf: [{ enum: ["auto"] }, { type: "string" }, { type: "null" }] },
      }),
      Model: {
        description: "The model.",
        anyOf: [{ const: "small" }, { const: "large" }, { type: "string" }],
      },
      KnownBeta: { type: "string", enum: ["files", "tools"] },
    });
    expect(shapes[`${NS}#Model`]).toMatchObject({
      type: "enum",
      traits: { [OPEN_ENUM_TRAIT]: {}, "smithy.api#documentation": "The model." },
    });
    expect(values(shapes[`${NS}#Model`])).toEqual(["small", "large"]);
    const members = shapes[`${NS}#Message`].members;
    expect(members.model.target).toBe(`${NS}#Model`);
    expect(shapes[members.beta.target].traits).toEqual(open);
    expect(values(shapes[members.beta.target])).toEqual(["files", "tools"]);
    expect(shapes[members.tier.target].traits).toEqual(open);
    expect(values(shapes[members.tier.target])).toEqual(["auto"]);
    expect(shapes[`${NS}#KnownBeta`].traits ?? {}).not.toHaveProperty(OPEN_ENUM_TRAIT);
  });

  test("a plain enum and a union with another type stay as they were", () => {
    const { shapes } = convert({
      Message: message({
        status: { type: "string", enum: ["queued", "done"] },
        size: { anyOf: [{ enum: ["auto"] }, { type: "string" }, { type: "integer" }] },
        mode: { anyOf: [{ enum: ["fast"] }, { enum: ["slow"] }] },
      }),
    });
    const members = shapes[`${NS}#Message`].members;
    expect(shapes[members.status.target].type).toBe("enum");
    expect(shapes[members.status.target].traits ?? {}).not.toHaveProperty(OPEN_ENUM_TRAIT);
    expect(shapes[members.size.target].type).toBe("union");
    expect(shapes[members.mode.target].type).toBe("union");
  });
});

describe("proto3 enums", () => {
  test("every enum is open", () => {
    const file = parseProto(`
syntax = "proto3";
package example.v1;

service Things {
  rpc GetThing(GetThingRequest) returns (Thing);
}

message GetThingRequest {
  string id = 1;
}

message Thing {
  State state = 1;
}

enum State {
  STATE_UNSPECIFIED = 0;
  STATE_READY = 1;
}
`);
    const { model } = convertProtoToSmithy({
      files: [file],
      namespace: NS,
      serviceName: "Things",
      protoService: "example.v1.Things",
    });
    const state = Object.values<any>(model.shapes).find((shape) => shape.type === "enum");
    expect(state.traits).toEqual(open);
    const { code } = generateService(model, { ...spec, unionStyle: "untagged" });
    expect(code).toContain(
      `export type State = "STATE_UNSPECIFIED" | "STATE_READY" | (string & {});`,
    );
  });
});
