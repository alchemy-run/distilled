import * as API from "@distilled.cloud/core/api";
import { strict } from "@distilled.cloud/core/response-validation";
import * as S from "@distilled.cloud/core/schema";
import * as T from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { fromApiKey } from "../src/credentials.ts";
import { DockerProgressError, DockerServiceErrors } from "../src/errors.ts";
import { progressFrames } from "../src/progress-frames.ts";
import { DockerProtocol } from "../src/protocol.ts";

// Exercise the shared protocol and framing, not a generated operation.
const progress = API.makeStreaming(() => ({
  input: S.Struct({}).pipe(T.Http({ method: "POST", uri: "/progress" })),
  output: S.Struct({
    items: S.Array(S.Struct({ status: S.optional(S.String), aux: S.optional(S.Unknown) })),
  }),
  errors: [],
  serviceErrors: DockerServiceErrors,
  protocol: DockerProtocol,
  framing: progressFrames,
}));

const respond = (body: string, status = 200) =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => HttpClientResponse.fromWeb(request, new Response(body, { status }))),
      ),
    ),
    fromApiKey({ apiBaseUrl: "https://docker.test" }),
    strict,
  );

describe("Docker progress framing", () => {
  test("decodes records independently, including empty records and open aux values", async () => {
    const items = await Effect.runPromise(
      progress({}).pipe(
        Stream.runCollect,
        Effect.provide(respond('{"status":"Pulling"}\n\n{}\n{"aux":{"ID":"fixture"}}\n')),
      ),
    );
    expect(items).toEqual([{ status: "Pulling" }, {}, { aux: { ID: "fixture" } }]);
  });

  test.each([
    {
      frame: '{"errorDetail":{"code":429,"message":"sensitive detail"}}',
      code: 429,
      detail: "sensitive detail",
    },
    {
      frame: '{"errorDetail":{"code":1,"message":"sensitive detail"}}',
      code: 1,
      detail: "sensitive detail",
    },
    { frame: '{"error":"sensitive detail"}', code: undefined, detail: "sensitive detail" },
    { frame: '{"errorDetail":{}}', code: undefined, detail: undefined },
  ])(
    "fails on a terminal progress error without discarding preceding records",
    async ({ frame, code, detail }) => {
      const seen: unknown[] = [];
      const failure = await Effect.runPromise(
        progress({}).pipe(
          Stream.runForEach((event) =>
            Effect.sync(() => {
              seen.push(event);
            }),
          ),
          Effect.provide(respond(`{"status":"Pulling"}\n${frame}\n{"status":"ignored"}\n`)),
          Effect.flip,
        ),
      );
      expect(seen).toEqual([{ status: "Pulling" }]);
      expect(failure).toBeInstanceOf(DockerProgressError);
      expect(failure).toMatchObject({
        _tag: "DockerProgressError",
        status: 200,
        message: "Docker progress stream failed",
      });
      if (failure instanceof DockerProgressError) {
        expect(failure.code).toBe(code);
        expect(failure.detail === undefined ? undefined : Redacted.value(failure.detail)).toBe(
          detail,
        );
        expect(JSON.stringify(failure)).not.toContain("sensitive detail");
      }
    },
  );

  test.each(['{"status":"sensitive detail"', '{"status":{"sensitive":"detail"}}'])(
    "withholds malformed or schema-invalid records",
    async (frame) => {
      const failure = await Effect.runPromise(
        progress({}).pipe(Stream.runDrain, Effect.provide(respond(frame)), Effect.flip),
      );
      expect(failure).toMatchObject({ _tag: "DockerParseError", body: "[REDACTED]" });
      expect(JSON.stringify(failure)).not.toContain("sensitive detail");
    },
  );

  test("keeps the actual HTTP failure distinct from a progress code", async () => {
    const failure = await Effect.runPromise(
      progress({}).pipe(
        Stream.runDrain,
        Effect.provide(respond('{"message":"Too many requests"}', 429)),
        Effect.flip,
      ),
    );
    expect(failure._tag).toBe("TooManyRequests");
  });
});
