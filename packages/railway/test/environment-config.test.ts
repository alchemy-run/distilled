import { describe, expect, test } from "vitest";
import { generateEnvironmentConfig } from "../scripts/environment-config.ts";
import type { EnvironmentConfig } from "../src/environment-config.ts";

describe("generateEnvironmentConfig", () => {
  test("deduplicates unions containing JSDoc apostrophes, pipes, and arrows without corrupting nested types", () => {
    const code = generateEnvironmentConfig(
      {
        type: "object",
        properties: {
          tracing: {
            anyOf: [
              {
                type: "object",
                properties: {
                  autoInstrumentation: {
                    description: "Instrument the service's processes (input -> output > 0 | off)",
                    type: ["boolean", "null"],
                  },
                },
              },
              { type: "null" },
            ],
          },
          nullableDup: {
            anyOf: [{ type: ["string", "null"] }, { type: "null" }],
          },
          leadingNull: {
            anyOf: [{ type: "null" }, { type: "string" }, { type: "number" }],
          },
        },
      },
      "test.schema.json",
    );

    expect(code).toContain("/** Instrument the service's processes (input -> output > 0 | off) */");
    expect(code).toContain("readonly autoInstrumentation?: boolean | null | undefined;");
    expect(code).toContain("readonly nullableDup?: string | null | undefined;");
    expect(code).toContain("readonly leadingNull?: string | number | null | undefined;");
    expect(code).toContain("} | null | undefined;");
    expect(code).not.toContain("| null | null");
  });

  test("emits an open index signature when named properties combine with additionalProperties and still validates nested schemas", () => {
    const code = generateEnvironmentConfig(
      {
        type: "object",
        properties: {
          service: {
            type: "object",
            properties: {
              port: { type: "number" },
            },
            required: ["port"],
            additionalProperties: { type: "string" },
          },
          openWithProps: {
            type: "object",
            properties: {
              port: { type: "number" },
            },
            additionalProperties: true,
          },
        },
        required: ["service", "openWithProps"],
      },
      "test.schema.json",
    );

    expect(code).not.toContain("& Readonly<Record<");
    expect(code).toContain("readonly port: number;\n    readonly [key: string]: unknown;");
    expect(code).toContain(
      "readonly port?: number | undefined;\n    readonly [key: string]: unknown;",
    );

    // Real generated EnvironmentConfig open objects with named properties remain directly constructable.
    const config: EnvironmentConfig = {
      services: {
        db: {
          databaseSpec: {
            protocol: "postgres",
            credentials: {
              password: "${{POSTGRES_PASSWORD}}",
              extraCredentialField: 123,
            },
            extraSpecField: true,
          },
          build: {
            nixpacksPlan: {
              providers: ["node"],
              customPhase: "build",
            },
          },
          networking: {
            tcpProxies: {
              "5432": {},
            },
          },
        },
      },
    };
    expect(config.services?.db?.databaseSpec?.protocol).toBe("postgres");

    // Unsupported keywords inside additionalProperties still fail generation.
    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            service: {
              type: "object",
              properties: {
                port: { type: "number" },
              },
              additionalProperties: { $ref: "#/$defs/Extra" },
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: unsupported "$ref" at #/properties/service/additionalProperties',
    );
  });

  test("distinguishes closed empty objects, open objects, and implicit objects or arrays without explicit type", () => {
    const code = generateEnvironmentConfig(
      {
        type: "object",
        properties: {
          closed: {
            type: "object",
            properties: {},
            additionalProperties: false,
          },
          open: {
            type: "object",
          },
          openWithEmptyProps: {
            type: "object",
            properties: {},
          },
          implicitWithProps: {
            properties: {
              flag: { type: "boolean" },
            },
          },
          implicitWithAdditional: {
            additionalProperties: { type: "number" },
          },
          implicitWithItems: {
            items: { type: "string" },
          },
        },
        required: [
          "closed",
          "open",
          "openWithEmptyProps",
          "implicitWithProps",
          "implicitWithAdditional",
          "implicitWithItems",
        ],
      },
      "test.schema.json",
    );

    expect(code).toContain("readonly closed: Readonly<Record<string, never>>;");
    expect(code).toContain("readonly open: Readonly<Record<string, unknown>>;");
    expect(code).toContain("readonly openWithEmptyProps: Readonly<Record<string, unknown>>;");
    expect(code).toContain("readonly flag?: boolean | undefined;");
    expect(code).toContain("readonly [key: string]: number;");
    expect(code).toContain("readonly implicitWithItems: ReadonlyArray<string>;");
  });

  test("normalizes CR/LF and omits whitespace-only descriptions", () => {
    const code = generateEnvironmentConfig(
      {
        type: "object",
        properties: {
          blank: {
            description: "   \r\n\t  ",
            type: "string",
          },
          crlf: {
            description: "Line one\r\nLine two\rLine three",
            type: "string",
          },
        },
      },
      "test.schema.json",
    );

    expect(code).not.toContain("/**  */");
    expect(code).not.toContain("\r");
    expect(code).toContain("/** Line one\n   * Line two\n   * Line three */");
  });

  test("handles empty anyOf, oneOf, enum, and boolean array items cleanly", () => {
    const code = generateEnvironmentConfig(
      {
        type: "object",
        properties: {
          emptyAnyOf: { anyOf: [] },
          emptyOneOf: { oneOf: [] },
          emptyEnum: { enum: [] },
          emptyTuple: { type: "array", items: false },
          anyItems: { type: "array", items: true },
        },
        required: ["emptyAnyOf", "emptyOneOf", "emptyEnum", "emptyTuple", "anyItems"],
      },
      "test.schema.json",
    );

    expect(code).toContain("readonly emptyAnyOf: never;");
    expect(code).toContain("readonly emptyOneOf: never;");
    expect(code).toContain("readonly emptyEnum: never;");
    expect(code).toContain("readonly emptyTuple: readonly [];");
    expect(code).toContain("readonly anyItems: ReadonlyArray<unknown>;");
  });

  test("ignores validation, annotation, and vendor metadata keywords without throwing", () => {
    const code = generateEnvironmentConfig(
      {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        $id: "https://backboard.railway.com/schema/environment.schema.json",
        $comment: "Generated from Railway schema",
        title: "EnvironmentConfig",
        type: "object",
        minProperties: 0,
        maxProperties: 100,
        "x-railway-schema-version": 2,
        properties: {
          credentials: {
            type: "object",
            properties: {
              user: {
                anyOf: [
                  {
                    type: "string",
                    maxLength: 256,
                    pattern: "^[A-Za-z_][A-Za-z0-9_]*$",
                    format: "hostname",
                    default: "postgres",
                    examples: ["postgres"],
                    deprecated: false,
                    readOnly: false,
                    writeOnly: false,
                    contentEncoding: "utf-8",
                    contentMediaType: "text/plain",
                  },
                  { type: "null" },
                ],
              },
              port: {
                type: "integer",
                multipleOf: 1,
              },
              tags: {
                type: "array",
                uniqueItems: true,
                items: { type: "string" },
              },
            },
            required: ["port", "tags"],
          },
        },
      },
      "test.schema.json",
    );

    expect(code).toContain("readonly user?: string | null | undefined;");
    expect(code).toContain("readonly port: number;");
    expect(code).toContain("readonly tags: ReadonlyArray<string>;");
  });

  test("throws on unhandled type-shaping keywords, conflicting sibling keywords, and tuple items", () => {
    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            service: { $ref: "#/$defs/Service" },
          },
        },
        "test.schema.json",
      ),
    ).toThrow('environment.schema.json: unsupported "$ref" at #/properties/service');

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            service: { allOf: [{ type: "object" }] },
          },
        },
        "test.schema.json",
      ),
    ).toThrow('environment.schema.json: unsupported "allOf" at #/properties/service');

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            service: {
              type: "object",
              patternProperties: { "^[a-z]+$": { type: "string" } },
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow('environment.schema.json: unsupported "patternProperties" at #/properties/service');

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            tuple: {
              type: "array",
              items: [{ type: "string" }],
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow('environment.schema.json: unsupported tuple "items" at #/properties/tuple/items');

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            bothUnions: { anyOf: [{ type: "string" }], oneOf: [{ type: "number" }] },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: conflicting "anyOf" and "oneOf" at #/properties/bothUnions',
    );

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            unionWithType: { type: "object", anyOf: [{ type: "string" }, { type: "null" }] },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: conflicting "anyOf" and "type" at #/properties/unionWithType',
    );

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            unionWithProps: {
              anyOf: [{ type: "string" }],
              properties: { a: { type: "string" } },
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: conflicting "anyOf" and "properties" at #/properties/unionWithProps',
    );

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            oneOfWithExtra: {
              oneOf: [{ type: "string" }],
              additionalProperties: true,
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: conflicting "oneOf" and "additionalProperties" at #/properties/oneOfWithExtra',
    );

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            oneOfWithItems: {
              oneOf: [{ type: "string" }],
              items: { type: "number" },
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: conflicting "oneOf" and "items" at #/properties/oneOfWithItems',
    );

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            objectAndArray: {
              properties: { a: { type: "string" } },
              items: { type: "number" },
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: conflicting object and "items" keywords at #/properties/objectAndArray',
    );

    expect(() =>
      generateEnvironmentConfig(
        {
          type: "object",
          properties: {
            nullBranchWithRef: {
              anyOf: [{ type: "string" }, { type: "null", $ref: "#/defs/x" }],
            },
          },
        },
        "test.schema.json",
      ),
    ).toThrow(
      'environment.schema.json: unsupported "$ref" at #/properties/nullBranchWithRef/anyOf/1',
    );
  });
});
