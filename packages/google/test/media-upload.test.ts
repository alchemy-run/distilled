import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientError from "effect/http/HttpClientError";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { fromAccessToken } from "../src/credential-providers/from-access-token.ts";
import { CHUNK_SIZE } from "../src/media-upload.ts";
import * as Retry from "../src/retry.ts";
import { insertVideos } from "../src/services/youtube_v3.ts";

const uploadOf = async (
  media: Stream.Stream<Uint8Array, Error> | Uint8Array,
  acknowledge?: (put: number) => number,
) => {
  const ranges: string[] = [];
  const google = HttpClient.make((request, url) =>
    Effect.sync(() => {
      const range = request.headers["content-range"];
      const respond = (response: Response) => HttpClientResponse.fromWeb(request, response);
      if (range === undefined) {
        return respond(new Response(null, { headers: { location: `${url.origin}/session` } }));
      }
      ranges.push(range);
      if (acknowledge !== undefined) {
        return respond(
          new Response(null, {
            status: 308,
            headers: { range: `bytes=0-${acknowledge(ranges.length) - 1}` },
          }),
        );
      }
      const received = /^bytes (0-\d+)\/\*$/.exec(range)?.[1];
      return respond(
        received === undefined
          ? Response.json({ id: "video" })
          : new Response(null, { status: 308, headers: { range: `bytes=${received}` } }),
      );
    }),
  );
  const result = await Effect.runPromise(
    insertVideos({ part: ["snippet"], snippet: { title: "Launch" }, media }).pipe(
      Retry.none,
      Effect.provide(fromAccessToken({ accessToken: Redacted.make("test-token") })),
      Effect.provideService(HttpClient.HttpClient, google),
      Effect.result,
    ),
  );
  return { result, ranges };
};

const sourceError = new Error("the source broke");

test.each([
  { name: "at once", sent: 0, expected: [] },
  { name: "in the first chunk", sent: 1024, expected: [] },
  {
    name: "after the first chunk",
    sent: 2 * CHUNK_SIZE + 1024,
    expected: [`bytes 0-${CHUNK_SIZE - 1}/*`],
  },
])("a stream that fails $name fails the upload and does not finish it", async (options) => {
  const { result, ranges } = await uploadOf(
    Stream.concat(Stream.make(new Uint8Array(options.sent)), Stream.fail(sourceError)),
  );
  const error = result._tag === "Failure" ? result.failure : undefined;
  expect(HttpClientError.isHttpClientError(error) && error.reason.cause).toBe(sourceError);
  expect(ranges).toEqual(options.expected);
});

test("an empty stream uploads an empty file", async () => {
  const { result, ranges } = await uploadOf(Stream.empty);
  expect(result).toMatchObject({ _tag: "Success", success: { id: "video" } });
  expect(ranges).toEqual(["bytes */0"]);
});

test.each([
  { name: "more bytes than it was sent", size: 1024, acknowledge: () => 1025, puts: 1 },
  {
    name: "one byte for each chunk",
    size: CHUNK_SIZE + 1024,
    acknowledge: (put: number) => put,
    puts: 6,
  },
])("a session that acknowledges $name fails the upload", async (options) => {
  const { result, ranges } = await uploadOf(new Uint8Array(options.size), options.acknowledge);
  expect(result).toMatchObject({ _tag: "Failure", failure: { _tag: "SdkError" } });
  expect(ranges).toHaveLength(options.puts);
});
