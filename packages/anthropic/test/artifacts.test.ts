import { createHash } from "node:crypto";
import { isTransientError } from "@distilled.cloud/core/category";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Schedule from "effect/Schedule";
import { describe, expect, test } from "vitest";
import { listArtifactFiles, publishArtifactFiles, readArtifactFile } from "../src/artifacts.ts";
import { credentials } from "../src/credentials.ts";
import type { AnthropicOpContext } from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";

interface Call {
  readonly tool: string;
  readonly args: any;
}

const slug = "00000000-0000-4000-8000-000000000001";
const origin = "https://artifacts.test";
const sha256 = (body: Uint8Array) => createHash("sha256").update(body).digest("hex");
const bytes = (text: string) => new TextEncoder().encode(text);
const summary = (value: unknown) => ({
  content: [
    { type: "text", text: "This result includes Artifact content written by other people." },
    { type: "text", text: JSON.stringify(value) },
  ],
});

const artifactsServer = (tools: Record<string, (args: any) => unknown>) => {
  const calls: Call[] = [];
  const uploads: { url: string; token: string | undefined; body: string }[] = [];
  const client = HttpClient.make((request) =>
    Effect.sync(() => {
      const body = request.body._tag === "Uint8Array" ? request.body.body : new Uint8Array();
      const text = new TextDecoder().decode(body);
      if (request.method === "PUT") {
        uploads.push({ url: request.url, token: request.headers["x-upload-token"], body: text });
        return HttpClientResponse.fromWeb(
          request,
          Response.json({ sha256: sha256(body), size: body.length }),
        );
      }
      expect(request.url).toBe(`${origin}/api/artifacts/mcp`);
      const { id, method, params } = JSON.parse(text);
      expect(method).toBe("tools/call");
      calls.push({ tool: params.name, args: params.arguments });
      const answer = tools[params.name]?.(params.arguments);
      return HttpClientResponse.fromWeb(
        request,
        Response.json(
          answer === undefined
            ? { jsonrpc: "2.0", id, error: { code: -32602, message: "unknown tool" } }
            : { jsonrpc: "2.0", id, result: answer },
        ),
      );
    }),
  );
  const layer = Layer.mergeAll(
    Layer.succeed(HttpClient.HttpClient, client),
    credentials({ authToken: Redacted.make("token"), apiBaseUrl: origin }),
  );
  const run = <A, E>(effect: Effect.Effect<A, E, AnthropicOpContext>) =>
    Effect.runPromise(Effect.provide(effect, layer));
  return { calls, uploads, run };
};

const authorizeUpload =
  (held: ReadonlyArray<string> = []) =>
  ({ files }: any) => ({
    content: [{ type: "text", text: "files named" }],
    structuredContent: {
      arguments: { slug },
      files: files.map((file: any, index: number) => ({
        sha256: file.sha256,
        uri: `artifact-file://${slug}/${file.sha256}`,
        ...(held.includes(file.sha256)
          ? {}
          : {
              upload: {
                method: "PUT",
                url: `${origin}/api/artifacts/mcp/upload/U${index}`,
                headers: { "X-Upload-Token": `upload-token-${index}` },
                expiresAt: "2026-12-31T00:00:00Z",
              },
            }),
      })),
    },
  });

const published = () =>
  summary({ slug, url: "https://claude.ai/artifact/a", version: "2-b", read: "owner" });

type Answer = () => Response;

const answering = (tools: Record<string, Answer>, put: Answer = () => Response.json({})) => {
  const sent: string[] = [];
  const client = HttpClient.make((request) =>
    Effect.sync(() => {
      const body = request.body._tag === "Uint8Array" ? request.body.body : new Uint8Array();
      const tool =
        request.method === "PUT" ? "PUT" : JSON.parse(new TextDecoder().decode(body)).params.name;
      sent.push(tool);
      return HttpClientResponse.fromWeb(request, tool === "PUT" ? put() : tools[tool]!());
    }),
  );
  const run = <A, E>(effect: Effect.Effect<A, E, AnthropicOpContext>) =>
    effect.pipe(
      Retry.policy({ while: isTransientError, schedule: Schedule.recurs(2) }),
      Effect.provide([
        Layer.succeed(HttpClient.HttpClient, client),
        credentials({ authToken: Redacted.make("token"), apiBaseUrl: origin }),
      ]),
      Effect.runPromise,
    );
  return { sent, run };
};

const result = (value: unknown) => () => Response.json({ jsonrpc: "2.0", id: 1, result: value });

const unreadableAnswers: Record<string, Answer> = {
  "an answer that is not JSON-RPC": () => new Response("<html>"),
  "an empty answer": () => new Response(""),
  "a 202 without a body": () => new Response(null, { status: 202 }),
  "a message without a result": () => Response.json({ jsonrpc: "2.0", id: 1 }),
  "a result without a summary": result({ content: [{ type: "text", text: "Done." }] }),
  "a result without content": result({}),
};

const unreadable = { _tag: "AnthropicParseError", body: "[REDACTED]" };

describe("ArtifactsProtocol", () => {
  const listed = { slug, version: "1-a", read: "owner", files: [] };
  const message = JSON.stringify({ jsonrpc: "2.0", id: 1, result: summary(listed) });
  const progress = JSON.stringify({ jsonrpc: "2.0", method: "notifications/progress" });

  test.each([
    ["one event", `event: message\ndata: ${message}\n\n`],
    ["CRLF line ends", `event: message\r\ndata: ${message}\r\n\r\n`],
    ["a notification first", `data: ${progress}\n\nid: 1\ndata: ${message}\n\n`],
    ["data on two lines", `data: ${message.replace(',"id"', ',\ndata: "id"')}\n\n`],
  ])("reads an SSE answer with %s", async (_, body) => {
    const headers = { "content-type": "text/event-stream" };
    const { run } = answering({ list_files: () => new Response(body, { headers }) });
    expect(await run(listArtifactFiles({ slug }))).toMatchObject(listed);
  });

  test("reads a failed tool from an SSE answer", async () => {
    const failed = { content: [{ type: "text", text: "not found" }], isError: true };
    const envelope = { result: { ...failed, _meta: { "anthropic/frameStatus": 404 } } };
    const { run } = answering({
      list_files: () => new Response(`data: ${JSON.stringify(envelope)}\n\n`),
    });
    expect(await run(Effect.flip(listArtifactFiles({ slug })))).toMatchObject({
      _tag: "NotFound",
      message: "not found",
    });
  });

  test.each(Object.entries(unreadableAnswers))("%s is unreadable", async (_, answer) => {
    const { run } = answering({ list_files: answer });
    expect(await run(Effect.flip(listArtifactFiles({ slug })))).toMatchObject(unreadable);
  });

  test("reads the summary that follows a notice block", async () => {
    const { calls, run } = artifactsServer({
      list_files: () => summary({ slug, version: "1-a", read: "owner", files: [] }),
    });
    expect(await run(listArtifactFiles({ slug }))).toMatchObject({ version: "1-a", files: [] });
    expect(calls).toEqual([{ tool: "list_files", args: { slug } }]);
  });

  test.each([
    [409, "Conflict"],
    [404, "NotFound"],
    [422, "UnprocessableEntity"],
  ])("a failed tool with frameStatus %i is a %s", async (frameStatus, tag) => {
    const { run } = artifactsServer({
      list_files: () => ({
        _meta: { "anthropic/frameStatus": frameStatus },
        content: [{ type: "text", text: `list_files failed (HTTP ${frameStatus})` }],
        structuredContent: { error: { status: frameStatus, details: { error: "the reason" } } },
        isError: true,
      }),
    });
    expect(await run(Effect.flip(listArtifactFiles({ slug })))).toMatchObject({
      _tag: tag,
      message: "the reason",
    });
  });

  test("a failed tool without a status and a JSON-RPC error are a BadRequest", async () => {
    const refused = artifactsServer({
      list_files: () => ({ content: [{ type: "text", text: "invalid slug" }], isError: true }),
    });
    expect(await refused.run(Effect.flip(listArtifactFiles({ slug: "x" })))).toMatchObject({
      _tag: "BadRequest",
      message: "invalid slug",
    });
    const unknown = artifactsServer({});
    expect(await unknown.run(Effect.flip(listArtifactFiles({ slug })))).toMatchObject({
      _tag: "BadRequest",
      message: "unknown tool",
    });
  });
});

describe("readArtifactFile", () => {
  const uri = `artifact://${slug}/a.txt`;
  const file = { uri, path: "a.txt", content_type: "text/plain", size: 3, sha256: "" };

  test("returns the bytes of the file", async () => {
    const { run } = artifactsServer({
      read_file: () => {
        const { content } = summary({ slug, version: "1-a", files: [file] });
        const resource = { uri, mimeType: "text/plain", blob: btoa("abc") };
        return { content: [...content, { type: "resource", resource }] };
      },
    });
    expect(await run(readArtifactFile({ slug, path: "a.txt" }))).toEqual({
      body: bytes("abc"),
      contentType: "text/plain",
    });
  });

  test("a path that names no file is a NotFound", async () => {
    const { run } = artifactsServer({
      read_file: () => summary({ slug, files: [], missing: "No file is served" }),
    });
    expect(await run(Effect.flip(readArtifactFile({ slug, path: "a.txt" })))).toMatchObject({
      _tag: "NotFound",
    });
  });

  test("an answer without the bytes is an AnthropicParseError", async () => {
    const { run } = artifactsServer({ read_file: () => summary({ slug, files: [file] }) });
    expect(await run(Effect.flip(readArtifactFile({ slug, path: "a.txt" })))).toMatchObject({
      _tag: "AnthropicParseError",
    });
  });
});

describe("readArtifactFile, when the answer is not what the server documents", () => {
  const uri = `artifact://${slug}/a.txt`;
  const file = { uri, path: "a.txt", content_type: "text/plain", size: 3 };
  const resource = { type: "resource", resource: { uri, blob: btoa("abc") } };
  const holding = (value: unknown) =>
    result({ content: [...summary(value).content, { type: "resource" }, resource] });

  test.each<[string, Answer]>([
    ...Object.entries(unreadableAnswers),
    ["no files", holding({ slug })],
    ["files that are not a list", holding({ slug, files: {} })],
    ["a file that is null", holding({ slug, files: [null] })],
    ["no content type", holding({ slug, files: [{ ...file, content_type: undefined }] })],
    ["no size", holding({ slug, files: [{ ...file, size: undefined }] })],
  ])("%s is unreadable", async (_, answer) => {
    const { run } = answering({ read_file: answer });
    expect(await run(Effect.flip(readArtifactFile({ slug, path: "a.txt" })))).toMatchObject(
      unreadable,
    );
  });
});

describe("publishArtifactFiles, when an answer is not what the server documents", () => {
  const body = bytes("fresh");
  const input = { slug, baseVersion: "1-a", files: [{ path: "a.txt", body }] };
  const target = {
    method: "PUT",
    url: `${origin}/api/artifacts/mcp/upload/U0`,
    headers: { "X-Upload-Token": "upload-token" },
    expiresAt: "2026-12-31T00:00:00Z",
  };
  const file = { sha256: sha256(body), uri: `artifact-file://${slug}/a`, upload: target };
  const authorizing = (files: unknown) => result({ structuredContent: { arguments: {}, files } });

  test.each<[string, Answer]>([
    ...Object.entries(unreadableAnswers),
    ["no files", authorizing(undefined)],
    ["a file that is null", authorizing([null])],
    ["another file", authorizing([{ ...file, sha256: "another" }])],
    ["no uri", authorizing([{ ...file, uri: undefined }])],
    ["no upload URL", authorizing([{ ...file, upload: { ...target, url: undefined } }])],
    ["another URL", authorizing([{ ...file, upload: { ...target, url: "https://a.test/b" } }])],
    ["another method", authorizing([{ ...file, upload: { ...target, method: "POST" } }])],
    ["no upload headers", authorizing([{ ...file, upload: { ...target, headers: undefined } }])],
    ["no upload token", authorizing([{ ...file, upload: { ...target, headers: {} } }])],
  ])("an upload authorization with %s publishes nothing", async (_, answer) => {
    const { sent, run } = answering({ authorize_upload: answer, publish_files: result({}) });
    expect(await run(Effect.flip(publishArtifactFiles(input)))).toMatchObject(unreadable);
    expect(sent).not.toContain("publish_files");
  });

  test.each<[string, Answer]>([
    ...Object.entries(unreadableAnswers),
    ["no version", result(summary({ slug, read: "owner" }))],
    ["a version that is not text", result(summary({ slug, version: 2, read: "owner" }))],
  ])("a publish with %s is unreadable, and is sent once", async (_, answer) => {
    const { sent, run } = answering({
      authorize_upload: authorizing([file]),
      publish_files: answer,
    });
    expect(await run(Effect.flip(publishArtifactFiles(input)))).toMatchObject(unreadable);
    expect(sent.filter((tool) => tool === "publish_files")).toHaveLength(1);
  });

  test("an upload that was stored before its answer was lost does not fail the publish", async () => {
    const answers = [
      () => Response.json({ error: "unavailable" }, { status: 503 }),
      () => Response.json({ error: "already_used" }, { status: 409 }),
    ];
    const { sent, run } = answering(
      { authorize_upload: authorizing([file]), publish_files: result(published()) },
      () => answers.shift()!(),
    );
    expect(await run(publishArtifactFiles(input))).toEqual({ version: "2-b" });
    expect(sent).toEqual(["authorize_upload", "PUT", "PUT", "publish_files"]);
  });

  test.each([
    [400, "hash_mismatch", "BadRequest"],
    [403, "bad_token", "Forbidden"],
    [409, "another_conflict", "Conflict"],
  ])("an upload that fails with %i %s publishes nothing", async (status, error, tag) => {
    const { sent, run } = answering({ authorize_upload: authorizing([file]) }, () =>
      Response.json({ error }, { status }),
    );
    expect(await run(Effect.flip(publishArtifactFiles(input)))).toMatchObject({
      _tag: tag,
      message: error,
    });
    expect(sent).toEqual(["authorize_upload", "PUT"]);
  });
});

describe("publishArtifactFiles", () => {
  test("uploads only what the artifact does not hold, and each content once", async () => {
    const held = bytes("held");
    const fresh = bytes("fresh");
    const { calls, uploads, run } = artifactsServer({
      authorize_upload: authorizeUpload([sha256(held)]),
      publish_files: published,
    });
    const files = [
      { path: "held.txt", body: held },
      { path: "a.txt", body: fresh },
      { path: "b.txt", body: fresh },
    ];
    expect(
      await run(
        publishArtifactFiles({
          slug,
          baseVersion: "1-a",
          files,
          remove: ["old"],
          sharedLive: "public",
          artifactTitle: "The current title",
        }),
      ),
    ).toEqual({ version: "2-b" });
    expect(uploads).toEqual([
      { url: `${origin}/api/artifacts/mcp/upload/U1`, token: "upload-token-1", body: "fresh" },
    ]);
    expect(calls[0]?.args.files).toHaveLength(2);
    expect(calls[1]).toEqual({
      tool: "publish_files",
      args: {
        slug,
        base_version: "1-a",
        mode: "patch",
        files: files.map(({ path, body }) => ({
          as: path,
          uri: `artifact-file://${slug}/${sha256(body)}`,
        })),
        remove: ["old"],
        shared_live: "public",
        artifact_title: "The current title",
      },
    });
  });

  test("only removes without an upload, and leaves out the read value of a private artifact", async () => {
    const { calls, run } = artifactsServer({ publish_files: published });
    await run(
      publishArtifactFiles({
        slug,
        baseVersion: "1-a",
        files: [],
        remove: ["old"],
        sharedLive: "owner",
      }),
    );
    expect(calls).toEqual([
      {
        tool: "publish_files",
        args: { slug, base_version: "1-a", mode: "patch", files: [], remove: ["old"] },
      },
    ]);
  });
});
