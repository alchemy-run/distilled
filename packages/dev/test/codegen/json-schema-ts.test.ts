import { describe, expect, test } from "vitest";
import { jsonSchemaToTs } from "../../src/codegen/json-schema-ts.ts";

describe("jsonSchemaToTs", () => {
  test("types properties, required members, enums and nested arrays", () => {
    const ts = jsonSchemaToTs(
      {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", description: "Service name" },
          replicas: { type: "integer" },
          mode: { enum: ["fast", "safe"] },
          kind: { const: "web" },
          tags: { type: "array", items: { type: "string" } },
          "dashed-key": { type: "boolean" },
        },
      },
      "Test",
    );
    expect(ts).toContain("/** Service name */\n  readonly name: string;");
    expect(ts).toContain("readonly replicas?: number | undefined;");
    expect(ts).toContain('readonly mode?: "fast" | "safe" | undefined;');
    expect(ts).toContain('readonly kind?: "web" | undefined;');
    expect(ts).toContain("readonly tags?: ReadonlyArray<string> | undefined;");
    expect(ts).toContain('readonly "dashed-key"?: boolean | undefined;');
  });

  test("flattens anyOf and oneOf, removes duplicates and puts null last", () => {
    const ts = jsonSchemaToTs(
      {
        type: "object",
        properties: {
          nullableDup: { anyOf: [{ type: ["string", "null"] }, { type: "null" }] },
          leadingNull: { oneOf: [{ type: "null" }, { type: "string" }, { type: "number" }] },
        },
      },
      "Test",
    );
    expect(ts).toContain("readonly nullableDup?: string | null | undefined;");
    expect(ts).toContain("readonly leadingNull?: string | number | null | undefined;");
    expect(ts).not.toContain("| null | null");
  });

  test("types maps and keeps declared members of open objects", () => {
    const ts = jsonSchemaToTs(
      {
        type: "object",
        required: ["services", "open"],
        properties: {
          services: { additionalProperties: { type: "number" } },
          open: {
            type: "object",
            properties: { port: { type: "number" } },
            additionalProperties: { type: "string" },
          },
          closed: { type: "object", additionalProperties: false },
          anything: { type: "object" },
        },
      },
      "Test",
    );
    expect(ts).toContain("readonly services: {\n    readonly [key: string]: number;\n  };");
    expect(ts).toContain(
      "readonly port?: number | undefined;\n    readonly [key: string]: unknown;",
    );
    expect(ts).toContain("readonly closed?: Readonly<Record<string, never>> | undefined;");
    expect(ts).toContain("readonly anything?: Readonly<Record<string, unknown>> | undefined;");
  });

  test("fails with the schema name and location on a keyword it can't type", () => {
    expect(() =>
      jsonSchemaToTs(
        { type: "object", properties: { extra: { $ref: "#/$defs/Extra" } } },
        "EnvironmentConfig",
      ),
    ).toThrow('EnvironmentConfig: unsupported JSON Schema keyword "$ref" at #/properties/extra');
    expect(() => jsonSchemaToTs({ allOf: [] }, "Test")).toThrow('"allOf"');
    expect(() => jsonSchemaToTs({ type: "array", items: [{ type: "string" }] }, "Test")).toThrow(
      "tuple",
    );
    expect(() => jsonSchemaToTs({ anyOf: [], type: "string" }, "Test")).toThrow(
      'conflicting "anyOf" and "type"',
    );
  });
});
