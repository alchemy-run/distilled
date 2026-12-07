import * as API from "@distilled.cloud/core/api";
import * as Category from "@distilled.cloud/core/category";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpRequest from "effect/http/HttpClientRequest";
import * as HttpResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import * as Schedule from "effect/Schedule";
import * as Stream from "effect/Stream";
import { expect, test } from "vitest";
import { fromToken } from "../src/credentials.ts";
import { DepotNotFound } from "../src/errors.ts";
import { policy } from "../src/retry.ts";
import { getDownloadURL } from "../src/services/cache.ts";
import { createSecretVariant } from "../src/services/ci-secrets.ts";
import { listProfiles } from "../src/services/network-policies.ts";
import { getProject, listProjects } from "../src/services/projects.ts";
import { listImages, listRepositories, listTokens } from "../src/services/registry.ts";
import { readFile, runCommand } from "../src/services/sandboxes.ts";

const provideClient = (respond: (request: HttpRequest.HttpClientRequest) => Response) =>
  Effect.provideService(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => HttpResponse.fromWeb(request, respond(request))),
    ),
  );

const credentials = fromToken(Redacted.make("test-token"), "test-org");
const requestBody = (request: HttpRequest.HttpClientRequest) => {
  if (request.body._tag !== "Uint8Array") throw new Error("Missing JSON body");
  return JSON.parse(new TextDecoder().decode(request.body.body));
};

test("Connect encodes empty requests and applies proto3 response defaults", async () => {
  const result = await Effect.runPromise(
    listProfiles({}).pipe(
      Effect.provide(credentials),
      provideClient((request) => {
        expect(request.url).toBe(
          "https://api.depot.dev/depot.network.v1.NetworkPolicyService/ListProfiles",
        );
        expect(request.headers.authorization).toBe("Bearer test-token");
        expect(request.headers["x-depot-org"]).toBe("test-org");
        expect(request.headers["connect-protocol-version"]).toBe("1");
        expect(requestBody(request)).toEqual({});
        return Response.json({});
      }),
    ),
  );
  expect(result.profiles).toEqual([]);
});

test("Connect not_found is a typed failure", async () => {
  const result = await Effect.runPromise(
    getProject({ projectId: "absent" }).pipe(
      Effect.provide(credentials),
      provideClient(() =>
        Response.json({ code: "not_found", message: "no project" }, { status: 404 }),
      ),
      Effect.flip,
    ),
  );
  expect(result).toBeInstanceOf(DepotNotFound);
  expect(Category.isNotFoundError(result)).toBe(true);
});

test("page tokens are forwarded and empty final tokens stop pagination", async () => {
  let calls = 0;
  const items = await Effect.runPromise(
    listProjects.items({}).pipe(
      Stream.runCollect,
      Effect.provide(credentials),
      provideClient((request) => {
        calls++;
        expect(requestBody(request).pageToken).toBe(calls === 1 ? undefined : "page2");
        return Response.json({
          projects: [{ projectId: `project${calls}` }],
          nextPageToken: calls === 1 ? "page2" : "",
        });
      }),
    ),
  );
  expect(items.map((item) => item.projectId)).toEqual(["project1", "project2"]);
});

test("CI secrets unwrap on the wire and responses contain variant metadata", async () => {
  const response = await Effect.runPromise(
    createSecretVariant({
      secretName: "TOKEN",
      variantName: "app",
      value: Redacted.make("secret-placeholder"),
    }).pipe(
      Effect.provide(credentials),
      provideClient((request) => {
        expect(requestBody(request).value).toBe("secret-placeholder");
        return Response.json({
          secret: { id: "s1", name: "TOKEN" },
          variant: { id: "v1", secretId: "s1", name: "app" },
        });
      }),
    ),
  );
  expect(response.secret?.id).toBe("s1");
  expect(response.variant?.id).toBe("v1");
  expect(response.variant).not.toHaveProperty("value");
});

test("registry repositories and images stop when hasMore is false", async () => {
  const cases = [
    {
      list: listRepositories.items({}).pipe(Stream.map((repository) => repository.name)),
      pageItems: (page: number) => ({ repositories: [{ name: `example${page}` }] }),
      expected: ["example1", "example2"],
    },
    {
      list: listImages.items({ repository: "example" }).pipe(Stream.map((image) => image.digest)),
      pageItems: (page: number) => ({ images: [{ digest: `sha256:test${page}` }] }),
      expected: ["sha256:test1", "sha256:test2"],
    },
  ];
  for (const { list, pageItems, expected } of cases) {
    let calls = 0;
    const result = await Effect.runPromise(
      list.pipe(
        Stream.runCollect,
        Effect.provide(credentials),
        provideClient((request) => {
          expect(requestBody(request).page).toBe(++calls);
          expect(calls).toBeLessThanOrEqual(2);
          return Response.json({
            ...pageItems(calls),
            page: calls,
            pageSize: 1,
            hasMore: calls === 1,
          });
        }),
      ),
    );
    expect(result).toEqual(expected);
    expect(calls).toBe(2);
  }
});

test("registry tokens stop at totalCount from a non-default page", async () => {
  let calls = 0;
  const tokens = await Effect.runPromise(
    listTokens.items({ page: 2, pageSize: 1 }).pipe(
      Stream.runCollect,
      Effect.provide(credentials),
      provideClient((request) => {
        expect(++calls).toBe(1);
        expect(requestBody(request)).toEqual({ page: 2, pageSize: 1 });
        return Response.json({ tokens: [{ id: "token2" }], page: 2, pageSize: 1, totalCount: 2 });
      }),
    ),
  );
  expect(tokens).toHaveLength(1);
  expect(calls).toBe(1);
});

test("signed cache download URLs are redacted after decoding", async () => {
  const signedUrl = "https://cache.example/cache?signature=test";
  const { url } = await Effect.runPromise(
    getDownloadURL({ entryType: "turbo", key: "cache-key" }).pipe(
      Effect.provide(credentials),
      provideClient(() => Response.json({ url: signedUrl })),
    ),
  );
  expect(typeof url === "string" ? undefined : Redacted.value(url)).toBe(signedUrl);
});

const envelope = (flags: number, message: unknown) => {
  const body = new TextEncoder().encode(JSON.stringify(message));
  const bytes = new Uint8Array(5 + body.length);
  bytes[0] = flags;
  new DataView(bytes.buffer).setUint32(1, body.length);
  bytes.set(body, 5);
  return bytes;
};

const streamResponse = (chunks: ReadonlyArray<Uint8Array>) =>
  new Response(
    new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      },
    }),
    { headers: { "content-type": "application/connect+json" } },
  );

const file = { sandbox: { id: "sandbox" }, path: "/tmp/example.txt" };

test("server streams frame the request and decode messages across transport chunks", async () => {
  const first = envelope(0, { data: "Y2Fmw6k=" });
  const second = envelope(0, { data: "Cg==", eof: true });
  const encoded = await Effect.runPromise(
    API.encodeRequest(readFile, file).pipe(
      Effect.provide(credentials),
      provideClient(() => {
        throw new Error("Encoding made a request");
      }),
    ),
  );
  const result = await Effect.runPromise(
    readFile.stream(file).pipe(
      Stream.runCollect,
      Effect.provide(credentials),
      provideClient((request) => {
        expect(request.headers["content-type"]).toBe("application/connect+json");
        if (request.body._tag !== "Uint8Array") throw new Error("Missing framed body");
        expect(request.body.body).toEqual(envelope(0, file));
        expect(request.body).toEqual(encoded.body);
        expect(encoded.headers["content-type"]).toBe(request.headers["content-type"]);
        expect(encoded.headers["content-length"]).toBe(request.headers["content-length"]);
        return streamResponse([
          first.subarray(0, 3),
          first.subarray(3, 10),
          first.subarray(10),
          second,
          envelope(2, {}),
        ]);
      }),
    ),
  );
  expect(result).toHaveLength(2);
  expect(result[0]?.data).toBe("Y2Fmw6k=");
  expect(result[1]?.eof).toBe(true);
});

test("a plain call to a streaming operation collects all frames", async () => {
  const result = await Effect.runPromise(
    readFile(file).pipe(
      Effect.provide(credentials),
      provideClient(() => streamResponse([envelope(0, { data: "Cg==" }), envelope(2, {})])),
    ),
  );
  expect(result.items.map((chunk) => chunk.data)).toEqual(["Cg=="]);
});

test("collecting a command stream does not retry the command after a transient error", async () => {
  let requests = 0;
  const result = await Effect.runPromise(
    runCommand({ sandbox: { id: "sandbox" }, cmd: "printf", args: ["hello"] }).pipe(
      Effect.provide(credentials),
      policy({ while: () => true, schedule: Schedule.recurs(1) }),
      provideClient(() => {
        requests++;
        return streamResponse([
          envelope(0, { started: {} }),
          envelope(2, { error: { code: "unavailable" } }),
        ]);
      }),
      Effect.flip,
    ),
  );
  expect(result._tag).toBe("ServiceUnavailable");
  expect(requests).toBe(1);
});

test("a valid frame is emitted before a malformed frame in the same transport chunk", async () => {
  const good = envelope(0, { data: "Cg==" });
  const bad = envelope(255, {});
  const chunk = new Uint8Array(good.length + bad.length);
  chunk.set(good);
  chunk.set(bad, good.length);
  const received: string[] = [];
  const result = await Effect.runPromise(
    readFile.stream(file).pipe(
      Stream.tap((frame) =>
        Effect.sync(() => {
          received.push(frame.data);
        }),
      ),
      Stream.runDrain,
      Effect.provide(credentials),
      provideClient(() => streamResponse([chunk])),
      Effect.flip,
    ),
  );
  expect(received).toEqual(["Cg=="]);
  expect(result._tag).toBe("DepotParseError");
});

test("server-stream terminators preserve typed Connect errors", async () => {
  const result = await Effect.runPromise(
    readFile.stream(file).pipe(
      Stream.runCollect,
      Effect.provide(credentials),
      provideClient(() =>
        streamResponse([envelope(2, { error: { code: "not_found", message: "file missing" } })]),
      ),
      Effect.flip,
    ),
  );
  expect(result._tag).toBe("DepotNotFound");
});

test("a truncated server stream fails even when a message was received", async () => {
  const result = await Effect.runPromise(
    readFile.stream(file).pipe(
      Stream.runCollect,
      Effect.provide(credentials),
      provideClient(() => streamResponse([envelope(0, { data: "Cg==" })])),
      Effect.flip,
    ),
  );
  expect(result._tag).toBe("DepotParseError");
});
