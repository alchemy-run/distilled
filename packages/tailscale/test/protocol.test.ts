import * as ResponseValidation from "@distilled.cloud/core/response-validation";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { fromApiKey } from "../src/credentials.ts";
import type { TailscaleOpContext } from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import { deleteKey, getKey, getSplitDns, setDeviceTags } from "../src/services/tailscale.ts";

interface Reply {
  readonly status?: number;
  readonly body?: string;
  readonly headers?: Record<string, string>;
}

const creds = fromApiKey({ apiKey: Redacted.make("tskey-test") });

const fakeHttp = (reply: Reply) =>
  Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.succeed(
        HttpClientResponse.fromWeb(
          request,
          new Response(reply.body ?? "", {
            status: reply.status ?? 200,
            headers: reply.headers,
          }),
        ),
      ),
    ),
  );

const run = <A, E>(
  operation: Effect.Effect<A, E, TailscaleOpContext>,
  reply: Reply,
  validation: Layer.Layer<never> = ResponseValidation.strict,
) =>
  Effect.runPromise(
    operation.pipe(
      Retry.none,
      Effect.provide(validation),
      Effect.provide(Layer.mergeAll(fakeHttp(reply), creds)),
    ),
  );

describe("TailscaleProtocol empty-object HTTP 200 null bodies", () => {
  test("decodes HTTP 200 null as {} on empty-object endpoints under strict validation", async () => {
    const deleted = await run(deleteKey({ tailnet: "-", keyId: "k123" }), {
      status: 200,
      body: "null",
      headers: { "content-type": "application/json" },
    });
    expect(deleted).toEqual({});

    const tagged = await run(setDeviceTags({ deviceId: "d123", tags: ["tag:app"] }), {
      status: 200,
      body: "  null\n",
      headers: { "content-type": "application/json" },
    });
    expect(tagged).toEqual({});
  });

  test("decodes HTTP 200 null as {} on empty-object endpoints under lenient validation", async () => {
    const result = await run(
      deleteKey({ tailnet: "-", keyId: "k123" }),
      { status: 200, body: "null" },
      ResponseValidation.lenient,
    );
    expect(result).toEqual({});
  });

  test("still decodes HTTP 200 {} and empty bodies on empty-object endpoints under strict validation", async () => {
    expect(
      await run(deleteKey({ tailnet: "-", keyId: "k123" }), { status: 200, body: "{}" }),
    ).toEqual({});
    expect(
      await run(deleteKey({ tailnet: "-", keyId: "k123" }), { status: 200, body: "" }),
    ).toEqual({});
  });

  test("still decodes non-2xx errors on empty-object endpoints even when body is null", async () => {
    const error = await run(Effect.flip(deleteKey({ tailnet: "-", keyId: "k123" })), {
      status: 404,
      body: "null",
    });
    expect(error._tag).toBe("NotFound");
  });

  test("still fails strict validation on HTTP 200 null for non-empty object endpoints", async () => {
    const error = await run(Effect.flip(getKey({ tailnet: "-", keyId: "k123" })), {
      status: 200,
      body: "null",
      headers: { "content-type": "application/json" },
    });
    expect(error._tag).toBe("TailscaleParseError");
  });

  test("still fails strict validation on HTTP 200 null for raw-root record endpoints", async () => {
    const error = await run(Effect.flip(getSplitDns({ tailnet: "-" })), {
      status: 200,
      body: "null",
      headers: { "content-type": "application/json" },
    });
    expect(error._tag).toBe("TailscaleParseError");
  });
});
