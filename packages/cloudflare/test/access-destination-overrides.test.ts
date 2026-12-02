import { buildRequest, mapKeys } from "@distilled.cloud/core/protocol-http";
import * as Effect from "effect/Effect";
import { describe, expect, test } from "vitest";
import {
  createAccessApplicationForAccount,
  getAccessApplicationForAccount,
} from "../src/services/zero_trust.ts";

describe("Access destination overrides", () => {
  test("the create request sends path_pattern", () => {
    const request = Effect.runSync(
      buildRequest({
        input: {
          accountId: "account",
          type: "self_hosted",
          name: "app",
          destinations: [
            {
              type: "public",
              uri: "app.example.com",
              overrides: [{ behavior: "public", pathPattern: "/health" }],
            },
          ],
        },
        inputAst: createAccessApplicationForAccount.input.ast,
        baseUrl: "https://api.cloudflare.com/client/v4",
      }),
    );
    if (request.body._tag !== "Uint8Array") throw new Error(request.body._tag);
    const body = JSON.parse(new TextDecoder().decode(request.body.body));
    expect(body.destinations).toEqual([
      {
        type: "public",
        uri: "app.example.com",
        overrides: [{ behavior: "public", path_pattern: "/health" }],
      },
    ]);
  });

  test("a read keeps pathPattern", () => {
    const app = mapKeys(
      getAccessApplicationForAccount.output.ast,
      {
        type: "self_hosted",
        destinations: [
          {
            type: "public",
            uri: "app.example.com",
            overrides: [{ behavior: "public", path_pattern: "/health" }],
          },
        ],
      },
      "decode",
    );
    expect(app).toMatchObject({
      destinations: [
        {
          type: "public",
          uri: "app.example.com",
          overrides: [{ behavior: "public", pathPattern: "/health" }],
        },
      ],
    });
  });
});
