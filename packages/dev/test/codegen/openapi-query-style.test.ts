import { describe, expect, test } from "vitest";
import {
  COMMA_DELIMITED_TRAIT,
  convertOpenApiToSmithy,
  DEEP_OBJECT_TRAIT,
  QUERY_PARAMS_TRAIT,
} from "../../src/codegen/openapi.ts";

const STYLE_TRAITS = [COMMA_DELIMITED_TRAIT, DEEP_OBJECT_TRAIT, QUERY_PARAMS_TRAIT];

/** The query-style traits of each member of `ListThingsRequest`. */
const styles = (spec: Record<string, unknown>): Record<string, string[]> => {
  const model = convertOpenApiToSmithy(spec, {
    namespace: "com.example.things",
    serviceName: "Things",
  });
  const input = model.shapes["com.example.things#ListThingsRequest"];
  return Object.fromEntries(
    Object.entries<any>(input.members).map(([name, member]) => [
      name,
      STYLE_TRAITS.filter((trait) => trait in member.traits),
    ]),
  );
};

const list = { type: "array", items: { type: "string" } };
const object = { type: "object", properties: { gte: { type: "string" } } };

describe("OpenAPI query parameter style", () => {
  test("reads style and explode, with the 3.x defaults", () => {
    const parameters = [
      { name: "repeated", in: "query", schema: list },
      { name: "joined", in: "query", explode: false, schema: list },
      { name: "range", in: "query", style: "deepObject", schema: object },
      { name: "window", in: "query", schema: object },
      { name: "pairs", in: "query", explode: false, schema: object },
      { name: "deepList", in: "query", style: "deepObject", schema: list },
      { name: "plain", in: "query", explode: false, schema: { type: "string" } },
    ];
    expect(
      styles({
        openapi: "3.1.0",
        info: { title: "Things", version: "1" },
        paths: {
          "/things": {
            get: { operationId: "listThings", parameters, responses: { "200": {} } },
          },
        },
      }),
    ).toEqual({
      repeated: [],
      joined: [COMMA_DELIMITED_TRAIT],
      range: [DEEP_OBJECT_TRAIT],
      window: [QUERY_PARAMS_TRAIT],
      pairs: [],
      deepList: [],
      plain: [],
    });
  });

  test("joins a Swagger 2.0 list only for an explicit collectionFormat csv", () => {
    const item = { type: "array", items: { type: "string" } };
    expect(
      styles({
        swagger: "2.0",
        info: { title: "Things", version: "1" },
        paths: {
          "/things": {
            get: {
              operationId: "listThings",
              parameters: [
                { name: "csv", in: "query", ...item, collectionFormat: "csv" },
                { name: "multi", in: "query", ...item, collectionFormat: "multi" },
                { name: "unmarked", in: "query", ...item },
              ],
              responses: { "200": { description: "ok" } },
            },
          },
        },
      }),
    ).toEqual({ csv: [COMMA_DELIMITED_TRAIT], multi: [], unmarked: [] });
  });
});
