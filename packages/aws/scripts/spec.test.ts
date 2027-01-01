import { generateService } from "@distilled.cloud/dev/codegen/generator";
import { expect, test } from "vitest";
import { awsSpec } from "./spec.ts";

const sensitive = { "smithy.api#sensitive": {} };
const string = { target: "smithy.api#String" };
const id = (name: string) => ({ target: `test#${name}` });

test("@sensitive on a container marks the strings it holds", () => {
  const model = {
    smithy: "2.0",
    shapes: {
      "test#Service": {
        type: "service",
        version: "2026-01-01",
        operations: [id("Get")],
        traits: {
          "aws.api#service": { sdkId: "Test" },
          "aws.auth#sigv4": { name: "test" },
          "aws.protocols#awsJson1_1": {},
        },
      },
      "test#Get": { type: "operation", input: id("GetInput"), output: id("GetOutput") },
      "test#GetInput": { type: "structure", members: {} },
      "test#GetOutput": {
        type: "structure",
        members: {
          Keys: id("Keys"),
          Codes: id("Codes"),
          Env: id("Env"),
          Choice: id("Choice"),
          Plain: id("Plain"),
        },
      },
      "test#Keys": {
        type: "structure",
        traits: sensitive,
        members: {
          Secret: {
            ...string,
            traits: { "smithy.api#required": {}, "smithy.api#clientOptional": {} },
          },
          Backup: id("Names"),
          Uses: { target: "smithy.api#Integer" },
        },
      },
      "test#Codes": { type: "list", traits: sensitive, member: string },
      "test#Env": { type: "map", traits: sensitive, key: string, value: string },
      "test#Choice": { type: "union", traits: sensitive, members: { Text: string } },
      "test#Names": { type: "list", member: string },
      "test#Plain": { type: "structure", members: { Name: string, Names: id("Names") } },
    },
  };
  const code = generateService(model, awsSpec(model as never)).code.replace(/\s+/g, " ");

  expect(code).toMatch(/interface Keys \{ Secret\?: redacted\.Redacted<string>/);
  expect(code).toContain("Backup?: Array<redacted.Redacted<string>>");
  expect(code).toContain("Backup: S.optional(S.Array(SensitiveString))");
  expect(code).toContain("Uses?: number");
  expect(code).toContain("Keys & { Secret: redacted.Redacted<string> }");
  expect(code).toContain("type Codes = redacted.Redacted<string>[]");
  expect(code).toContain("S.Array(SensitiveString)");
  expect(code).toContain("type Env = { [key: string]: redacted.Redacted<string> | undefined }");
  expect(code).toContain("S.Record(S.String, SensitiveString.pipe(S.optional))");
  expect(code).toContain("Text: redacted.Redacted<string>");
  expect(code).toContain("S.Struct({ Text: SensitiveString })");
  expect(code).toMatch(/interface Plain \{ Name\?: string \| undefined; Names\?: string\[\]/);
});
