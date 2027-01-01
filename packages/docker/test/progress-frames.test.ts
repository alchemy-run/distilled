import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema";
import * as T from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { fromApiKey } from "../src/credentials.ts";
import { type DockerProgressError, DockerServiceErrors } from "../src/errors.ts";
import { progressFrames } from "../src/progress-frames.ts";
import { DockerProtocol } from "../src/protocol.ts";

const progress = API.makeStreaming(() => ({
  input: S.Struct({}).pipe(T.Http({ method: "POST", uri: "/progress" })),
  output: S.Struct({ items: S.Array(S.Struct({ status: S.optional(S.String) })) }),
  errors: [],
  serviceErrors: DockerServiceErrors,
  protocol: DockerProtocol,
  framing: progressFrames,
}));

const run = (body: string | null, status = 200) => {
  const seen: unknown[] = [];
  return Effect.runPromise(
    progress({}).pipe(
      Stream.runForEach((event) => Effect.sync(() => seen.push(event))),
      Effect.match({
        onFailure: (error: unknown) => ({ seen, error }),
        onSuccess: () => ({ seen, error: undefined }),
      }),
      Effect.provide(
        Layer.mergeAll(
          Layer.succeed(
            HttpClient.HttpClient,
            HttpClient.make((request) =>
              Effect.sync(() =>
                HttpClientResponse.fromWeb(request, new Response(body, { status })),
              ),
            ),
          ),
          fromApiKey({ apiBaseUrl: "http://localhost" }),
        ),
      ),
    ),
  );
};

describe("progressFrames", () => {
  test.each([
    ['{"error":"no space","errorDetail":{"code":1,"message":"no space"}}', 1],
    ['{"error":"no space"}', undefined],
    ['{"errorDetail":{"message":"no space"}}', undefined],
  ])("fails on %s after the lines before it", async (line, code) => {
    const { seen, error } = await run(`{"status":"Pulling"}\n${line}\n`);
    expect(seen).toEqual([{ status: "Pulling" }]);
    expect(error).toMatchObject({
      _tag: "DockerProgressError",
      status: 200,
      message: "no space",
    });
    expect((error as DockerProgressError).code).toBe(code);
  });

  test("an empty error is progress", async () => {
    expect(await run('{"status":"Done","error":""}\n')).toMatchObject({
      seen: [{ status: "Done" }],
      error: undefined,
    });
  });

  test("a 204 is an empty stream", async () => {
    expect(await run(null, 204)).toEqual({ seen: [], error: undefined });
  });

  test("a failed status keeps its own error", async () => {
    const { error } = await run('{"message":"slow down"}', 429);
    expect(error).toMatchObject({ _tag: "TooManyRequests" });
  });
});
