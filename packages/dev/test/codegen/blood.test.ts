import { describe, expect, it } from "vitest";
import { graphqlToSmithy } from "../../src/codegen/blood-graphql.ts";
import {
  generateApiErrors,
  generateBlood,
  type BloodServiceError,
  type BloodTarget,
} from "../../src/codegen/blood.ts";

const NULLABLE = "com.distilled.openapi#nullable";
const MATCHERS = "com.distilled.openapi#errorMatchers";

const error = (
  name: string,
  matchers: BloodServiceError["matchers"],
  categories: readonly string[] = [],
): BloodServiceError => ({ name, matchers, categories, transient: false, throttling: false });

const target: BloodTarget = {
  root: "demo",
  namespace: "demo.things",
  system: "demo",
  serviceErrors: [error("Unauthorized", [{ status: 401 }], ["AuthError"])],
};

const model = (extra: Record<string, unknown> = {}, member: Record<string, unknown> = {}) => ({
  shapes: {
    "demo#UpdateThing": {
      type: "operation",
      input: { target: "demo#UpdateThingRequest" },
      output: { target: "demo#Thing" },
      errors: [{ target: "demo#ThingNotFound" }],
      traits: { "smithy.api#http": { method: "PATCH", uri: "/things/{id}", code: 200 } },
    },
    "demo#UpdateThingRequest": {
      type: "structure",
      members: {
        id: {
          target: "smithy.api#String",
          traits: { "smithy.api#httpLabel": {}, "smithy.api#required": {} },
        },
        type: { target: "smithy.api#String", traits: { [NULLABLE]: {}, ...member } },
      },
    },
    "demo#Thing": {
      type: "structure",
      members: { id: { target: "smithy.api#String", traits: { "smithy.api#required": {} } } },
    },
    "demo#ThingNotFound": {
      type: "structure",
      members: { message: { target: "smithy.api#String" } },
      traits: {
        "smithy.api#error": "client",
        [MATCHERS]: [{ status: 404, body: { "/name": "costs $5" } }],
      },
    },
    ...extra,
  },
});

describe("generateBlood", () => {
  it("maps requirements to `needs` and the error union to `fails`", () => {
    const { operations, emitted } = generateBlood(model(), target);
    expect(emitted).toBe(1);
    expect(operations).toContain("pub fn update_thing(req: UpdateThingRequest) -> Thing");
    expect(operations).toContain("needs { distilled.Runtime, demo.Credentials }");
    expect(operations).toContain(
      "fails { ThingNotFound, demo.ApiError, distilled.InvalidInput, http.ClientError }",
    );
  });

  it("escapes keywords, and `$` in string literals", () => {
    const { types, operations } = generateBlood(model(), target);
    expect(types).toContain("pub r#type: std.FieldPatch<str> = .Unchanged");
    expect(operations).toContain('.BodyIs { at: "/name", is: "costs $$5" }');
  });

  it("spells a body's whole numbers as JSON does when it can hold a fraction", () => {
    const whole = "std.json.Writer.finish(move w)";
    expect(generateBlood(model(), target).operations).toContain(whole);
    const priced = model({
      "demo#Price": { type: "structure", members: { usd: { target: "smithy.api#Double" } } },
    });
    const input = priced.shapes["demo#UpdateThingRequest"].members as Record<string, unknown>;
    input.price = { target: "demo#Price" };
    const { operations } = generateBlood(priced, target);
    expect(operations).toContain("distilled.finish(move w)");
    expect(operations).not.toContain(whole);
  });

  it("ranks an operation's matchers by how specific they are, beside the service's", () => {
    const { operations } = generateBlood(model(), target);
    // Core tries the rules of both by rank, and the operation's first among equals.
    expect(operations).toContain(
      'name: "ThingNotFound", rank: 2, when: [.Status(404), .BodyIs { at: "/name", is: "costs $$5" }] }',
    );
    expect(operations).toContain("rules: demo.API_RULES");
  });

  it("retries an operation's own error only when its traits say so", () => {
    const quota = model();
    const traits = quota.shapes["demo#ThingNotFound"].traits as Record<string, unknown>;
    expect(generateBlood(model(), target).operations).not.toContain("transient: true");
    traits["smithy.api#retryable"] = { throttling: true };
    expect(generateBlood(quota, target).operations).toMatch(
      /name: "ThingNotFound", .*, transient: true, throttling: true }/,
    );
  });

  it("leaves out an operation it can't express, and says why", () => {
    const { operations, emitted, omitted } = generateBlood(
      model({}, { "demo#unheardOf": {} }),
      target,
    );
    expect(emitted).toBe(0);
    expect(operations).not.toContain("update_thing");
    expect(omitted).toEqual([
      { operation: "UpdateThing", part: "operation", reason: "the member trait demo#unheardOf" },
    ]);
  });

  it("holds the types of a big knot as their JSON", () => {
    const knot = Object.fromEntries(
      Array.from({ length: 12 }, (_, i) => [
        `demo#K${i}`,
        {
          type: "structure",
          members: Object.fromEntries(
            Array.from({ length: 12 }, (_, j) => [`k${j}`, { target: `demo#K${j}` }]),
          ),
        },
      ]),
    );
    const m = model(knot);
    (m.shapes["demo#Thing"].members as Record<string, unknown>).k = { target: "demo#K0" };
    const { types } = generateBlood(m, target);
    expect(types).toContain("k3: Option<distilled.Encoded<K3>>");
    expect(types).toContain("pub k: Option<K0>");
  });
});

describe("generateApiErrors", () => {
  it("matches codes, headers and JSON scalars", () => {
    const errors = generateApiErrors("demo", [
      error("Odd", [{ code: 7, headers: { "x-kind": "a" }, body: { "/success": false } }]),
    ]);
    expect(errors).toContain(
      'when: [.CodeIs(7), .ScalarIs { at: "/success", is: "false" }, .HeaderIs { name: "x-kind", is: "a" }]',
    );
  });
});

describe("graphqlToSmithy", () => {
  it("makes a root field a call whose selection is the caller's type", () => {
    const arg = (type: string) => ({ type });
    const { operations, types } = generateBlood(
      graphqlToSmithy(
        {
          version: 1,
          queryType: "Query",
          mutationType: "Mutation",
          errors: {},
          globalErrors: [],
          types: {
            String: { kind: "SCALAR", scalar: "string" },
            Query: {
              kind: "OBJECT",
              fields: {
                things: { type: "ThingConnection!", args: { after: arg("String") }, errors: [] },
              },
            },
            Mutation: {
              kind: "OBJECT",
              fields: {
                thingUpdate: {
                  type: "Thing",
                  args: { input: arg("ThingUpdateInput!") },
                  errors: [],
                },
              },
            },
            ThingConnection: {
              kind: "OBJECT",
              fields: {
                nodes: { type: "[Thing!]!", args: {}, errors: [] },
                pageInfo: { type: "PageInfo!", args: {}, errors: [] },
              },
            },
            Thing: { kind: "OBJECT", fields: { id: { type: "String!", args: {}, errors: [] } } },
            ThingUpdateInput: { kind: "INPUT_OBJECT", inputFields: { name: arg("String") } },
          },
        },
        "/graphql",
      ),
      target,
    );
    expect(operations).toContain(
      "pub fn things<T: distilled.graphql.Selection + std.Json>(req: ThingsArgs) -> distilled.graphql.Connection<T>",
    );
    expect(operations).toContain('"query Things($$after: String)", "things(after: $$after)"');
    expect(operations).toContain("pub fn things_nodes<T");
    // Leaving a member out of an update and clearing it are different calls.
    expect(types).toContain("pub name: std.FieldPatch<str> = .Unchanged");
    // A mutation can have happened by the time its answer is lost.
    const once = "retry: distilled.RetryOverride { max_attempts: .Some(1) }";
    const update = operations.indexOf("const THING_UPDATE:");
    expect(operations.slice(update, operations.indexOf("fn thing_update"))).toContain(once);
    expect(operations.slice(0, update)).not.toContain(once);
  });
});
