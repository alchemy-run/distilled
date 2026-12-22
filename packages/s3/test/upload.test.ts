import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { Credentials } from "../src/credentials.ts";
import * as Region from "../src/region.ts";
import { upload } from "../src/upload.ts";

const uploadOf = async (Body: Stream.Stream<Uint8Array, Error>) => {
  const methods: string[] = [];
  const s3 = HttpClient.make((request) =>
    Effect.sync(() => {
      methods.push(request.method);
      return HttpClientResponse.fromWeb(request, new Response(null, { headers: { etag: '"e"' } }));
    }),
  );
  const result = await Effect.runPromise(
    upload({ Bucket: "bucket", Key: "key", Body }).pipe(
      Effect.provideService(HttpClient.HttpClient, s3),
      Effect.provideService(
        Credentials,
        Effect.succeed({
          accessKeyId: Redacted.make("AKIAIOSFODNN7EXAMPLE"),
          secretAccessKey: Redacted.make("secret"),
          sessionToken: undefined,
          region: "us-east-1",
        }),
      ),
      Effect.provide(Region.of("us-east-1")),
      Effect.result,
    ),
  );
  return { result, methods };
};

const partial = Stream.make(new Uint8Array(1024));

test.each([
  { name: "at once", Body: Stream.fail(new Error("the source broke")) },
  {
    name: "before the first part is full",
    Body: Stream.concat(partial, Stream.fail(new Error("the source broke"))),
  },
])("a stream that fails $name sends no PutObject", async ({ Body }) => {
  const { result, methods } = await uploadOf(Body);
  expect(result).toMatchObject({
    _tag: "Failure",
    failure: { _tag: "InvalidInput", message: expect.stringContaining("the source broke") },
  });
  expect(methods).toEqual([]);
});

test("a stream that ends before the first part is full is one PutObject", async () => {
  const { result, methods } = await uploadOf(partial);
  expect(result).toMatchObject({ _tag: "Success" });
  expect(methods).toEqual(["PUT"]);
});
