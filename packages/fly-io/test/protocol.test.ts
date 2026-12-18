import type { DeclaredErrorClass } from "@distilled.cloud/core/protocol";
import * as Schema from "@distilled.cloud/core/schema-lite-typed";
import { applyErrorMatchers, getErrorMatchers } from "@distilled.cloud/core/trait";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import { Credentials, credentials, spritesCredentials } from "../src/credentials.ts";
import {
  BadRequest,
  FlyIoServiceErrors,
  Forbidden,
  InternalServerError,
  NotFound,
  SpritesNotEnabled,
  Unauthorized,
  UnknownFlyIoError,
} from "../src/errors.ts";
import {
  FlyIoProtocol,
  MachineIdentity,
  SpritesProtocol,
  type FlyIoOpContext,
} from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import {
  MachineStartFromCreatedState,
  MachineWaitTimeout,
  encryptSecretKey,
  startMachine,
  stopMachine,
  waitMachine,
} from "../src/services/machines.ts";
import { execCommand, getSprite, readFile } from "../src/services/sprites.ts";

const recordedMessage =
  "failed_precondition: unable to start machine from current state: 'created'";
const machine = { app_name: "decoder-test", machine_id: "machine-test" };

const respondWith = (status: number, body: string) =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => HttpClientResponse.fromWeb(request, new Response(body, { status }))),
      ),
    ),
    credentials({
      apiKey: Redacted.make("decoder-test"),
      apiBaseUrl: "https://fly.test",
    }),
  );

const decodeError = <A, E>(
  operation: Effect.Effect<A, E, FlyIoOpContext>,
  status: number,
  body: string,
) =>
  Effect.runPromise(
    operation.pipe(Retry.none, Effect.provide(respondWith(status, body)), Effect.flip),
  );

// The suite recorded the message, but not the HTTP status or raw envelope.
const envelopes = [
  { name: "error", body: JSON.stringify({ error: recordedMessage }) },
  { name: "message", body: JSON.stringify({ message: recordedMessage }) },
  {
    name: "errors.detail",
    body: JSON.stringify({ errors: { detail: recordedMessage } }),
  },
  { name: "plain text", body: recordedMessage },
];

describe("Machines start precondition decoding", () => {
  for (const status of [400, 412]) {
    for (const { name, body } of envelopes) {
      test(`decodes the exact recorded message from ${name} at ${status}`, async () => {
        const error = await decodeError(startMachine(machine), status, body);
        expect(error).toBeInstanceOf(MachineStartFromCreatedState);
        expect(error).toMatchObject({ message: recordedMessage });
      });
    }

    test(`does not specialize unrelated ${status} errors`, async () => {
      for (const message of [
        "invalid machine configuration",
        "failed_precondition: unable to start machine from current state: 'destroyed'",
        "failed_precondition: unable to stop machine from current state: 'created'",
      ]) {
        const error = await decodeError(
          startMachine(machine),
          status,
          JSON.stringify({ error: message }),
        );
        expect(error).toBeInstanceOf(status === 400 ? BadRequest : UnknownFlyIoError);
        expect(error).toMatchObject({ message });
      }
    });
  }

  test("only specializes startMachine", async () => {
    const error = await decodeError(
      stopMachine(machine),
      412,
      JSON.stringify({ error: recordedMessage }),
    );
    expect(error).toBeInstanceOf(UnknownFlyIoError);
    expect(error).toMatchObject({ message: recordedMessage });
  });
});

describe("Machines wait timeout decoding", () => {
  const recordedWaitMessage =
    "deadline_exceeded: machine failed to reach desired state, started, currently stopped";

  // Statuses are synthetic; the live failure only captured the message.
  for (const status of [408, 412]) {
    test(`decodes the recorded waiter failure at ${status}`, async () => {
      const error = await decodeError(
        waitMachine(machine),
        status,
        JSON.stringify({ error: recordedWaitMessage }),
      );
      expect(error).toBeInstanceOf(MachineWaitTimeout);
      expect(error).toMatchObject({ message: recordedWaitMessage });
    });
  }

  test("decodes the recorded waiter failure from plain text", async () => {
    const error = await decodeError(waitMachine(machine), 412, recordedWaitMessage);
    expect(error).toBeInstanceOf(MachineWaitTimeout);
    expect(error).toMatchObject({ message: recordedWaitMessage });
  });

  test("matches other desired and current machine states", async () => {
    const message =
      "deadline_exceeded: machine failed to reach desired state, stopped, currently stopping";
    const error = await decodeError(waitMachine(machine), 412, JSON.stringify({ error: message }));
    expect(error).toBeInstanceOf(MachineWaitTimeout);
    expect(error).toMatchObject({ message });
  });

  for (const status of [400, 412]) {
    test(`does not specialize unrelated waiter errors at ${status}`, async () => {
      for (const message of [
        "deadline_exceeded: request timed out",
        "failed_precondition: machine failed to reach desired state, started, currently stopped",
        "machine failed to reach desired state, started, currently stopped",
        `other failure: ${recordedWaitMessage}`,
        `${recordedWaitMessage}; invalid configuration`,
      ]) {
        const error = await decodeError(
          waitMachine(machine),
          status,
          JSON.stringify({ error: message }),
        );
        expect(error).toBeInstanceOf(status === 400 ? BadRequest : UnknownFlyIoError);
        expect(error).toMatchObject({ message });
      }
    });
  }

  test("only specializes waitMachine", async () => {
    const error = await decodeError(
      startMachine(machine),
      412,
      JSON.stringify({ error: recordedWaitMessage }),
    );
    expect(error).toBeInstanceOf(UnknownFlyIoError);
    expect(error).toMatchObject({ message: recordedWaitMessage });
  });
});

describe("Sprites success decoding", () => {
  test("a 200 response whose body is JSON null returns null", async () => {
    const result = await Effect.runPromise(
      getSprite({ name: "decoder-test" }).pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.succeed(
              HttpClient.HttpClient,
              HttpClient.make((request) =>
                Effect.sync(() =>
                  HttpClientResponse.fromWeb(request, new Response("null", { status: 200 })),
                ),
              ),
            ),
            spritesCredentials({ token: Redacted.make("decoder-test") }),
          ),
        ),
      ),
    );
    expect(result).toBeNull();
  });
});

describe("SpritesProtocol error decoding and headers", () => {
  const decodeSpritesError = (
    status: number,
    body: string,
    headers: Record<string, string> = { "content-type": "application/json; charset=utf-8" },
    extraErrors: ReadonlyArray<new (props: any) => any> = [],
  ) =>
    Effect.runPromise(
      SpritesProtocol.decode({
        response: HttpClientResponse.fromWeb(
          HttpClientRequest.get("https://api.sprites.dev/v1/sprites/demo"),
          new Response(body, { status, headers }),
        ),
        outputAst: getSprite.output.ast,
        errors: [
          ...extraErrors,
          SpritesNotEnabled,
          ...FlyIoServiceErrors,
        ] as ReadonlyArray<DeclaredErrorClass>,
        config: { input: getSprite.input, output: getSprite.output },
      }).pipe(
        Effect.provide(spritesCredentials({ token: Redacted.make("decoder-test") })),
        Effect.flip,
      ),
    );

  test("decodes all 5 Sprites JSON error shapes and preserves body and headers", async () => {
    const reqHeaders = {
      "content-type": "application/json; charset=utf-8",
      "x-request-id": "req-sprites-001",
    };

    const shape1 = await decodeSpritesError(
      404,
      JSON.stringify({ error: "sprite not found", code: "not_found" }),
      reqHeaders,
    );
    expect(shape1).toBeInstanceOf(NotFound);
    expect(shape1).toMatchObject({
      message: "sprite not found",
      body: { error: "sprite not found", code: "not_found" },
      headers: expect.objectContaining({ "x-request-id": "req-sprites-001" }),
    });

    const shape2 = await decodeSpritesError(
      401,
      JSON.stringify({ error: "authentication failed" }),
      reqHeaders,
    );
    expect(shape2).toBeInstanceOf(Unauthorized);
    expect(shape2).toMatchObject({
      message: "authentication failed",
      body: { error: "authentication failed" },
      headers: expect.objectContaining({ "x-request-id": "req-sprites-001" }),
    });

    const shape3 = await decodeSpritesError(
      400,
      JSON.stringify({ errors: ["invalid sprite name format"] }),
      reqHeaders,
    );
    expect(shape3).toBeInstanceOf(BadRequest);
    expect(shape3).toMatchObject({
      message: "invalid sprite name format",
      body: { errors: ["invalid sprite name format"] },
      headers: expect.objectContaining({ "x-request-id": "req-sprites-001" }),
    });

    const shape4 = await decodeSpritesError(
      400,
      JSON.stringify({ errors: { detail: "Bad Request" } }),
      reqHeaders,
    );
    expect(shape4).toBeInstanceOf(BadRequest);
    expect(shape4).toMatchObject({
      message: "Bad Request",
      body: { errors: { detail: "Bad Request" } },
      headers: expect.objectContaining({ "x-request-id": "req-sprites-001" }),
    });

    const shape5Body = {
      error: {
        code: "not_provider_sprite",
        message: "This operation requires a provider-backed sprite.",
        details: {},
        request_id: "req-nested",
      },
    };
    const shape5 = await decodeSpritesError(400, JSON.stringify(shape5Body), reqHeaders);
    expect(shape5).toBeInstanceOf(BadRequest);
    expect(shape5).toMatchObject({
      message: "This operation requires a provider-backed sprite.",
      body: shape5Body,
      headers: expect.objectContaining({ "x-request-id": "req-sprites-001" }),
    });
  });

  test("decodes text/plain and keeps raw text/html out of error message", async () => {
    const plain = await decodeSpritesError(400, "cmd field is required\n", {
      "content-type": "text/plain; charset=utf-8",
      "x-request-id": "req-plain",
    });
    expect(plain).toBeInstanceOf(BadRequest);
    expect(plain).toMatchObject({
      message: "cmd field is required",
      body: "cmd field is required\n",
      headers: expect.objectContaining({ "x-request-id": "req-plain" }),
    });

    const htmlBody = "<!DOCTYPE html>\n<html><body><h1>400 Bad Request</h1></body></html>";
    const html = await decodeSpritesError(400, htmlBody, {
      "content-type": "text/html; charset=utf-8",
      "x-request-id": "req-html",
    });
    expect(html).toBeInstanceOf(BadRequest);
    expect(html).toMatchObject({
      message: "HTTP 400",
      body: htmlBody,
      headers: expect.objectContaining({ "x-request-id": "req-html" }),
    });
  });

  test("preserves body and headers on 5xx (including 501) and UnknownFlyIoError with string code", async () => {
    const srv = await decodeSpritesError(501, JSON.stringify({ error: "not implemented" }), {
      "content-type": "application/json",
      "fly-request-id": "fly-req-501",
    });
    expect(srv).toBeInstanceOf(InternalServerError);
    expect(srv).toMatchObject({
      message: "not implemented",
      body: { error: "not implemented" },
      headers: expect.objectContaining({ "fly-request-id": "fly-req-501" }),
    });

    const unknown = await decodeSpritesError(
      418,
      JSON.stringify({ error: "short and stout", code: "i_am_a_teapot" }),
      { "content-type": "application/json", "x-request-id": "req-418" },
    );
    expect(unknown).toBeInstanceOf(UnknownFlyIoError);
    expect(unknown).toMatchObject({
      status: 418,
      code: "i_am_a_teapot",
      message: "short and stout",
      body: { error: "short and stout", code: "i_am_a_teapot" },
      headers: expect.objectContaining({ "x-request-id": "req-418" }),
    });
  });

  test("matches typed errors by string code and nested body pointer", async () => {
    class SpriteCodeNotFound extends applyErrorMatchers(
      Schema.TaggedError<SpriteCodeNotFound>()("SpriteCodeNotFound", {
        message: Schema.String,
        code: Schema.optional(Schema.String),
        body: Schema.optional(Schema.Unknown),
        headers: Schema.optional(Schema.Record(Schema.String, Schema.String)),
      }),
      [{ status: 404, code: "not_found" as unknown as number }],
    ) {}

    class NotProviderSprite extends applyErrorMatchers(
      Schema.TaggedError<NotProviderSprite>()("NotProviderSprite", {
        message: Schema.String,
        code: Schema.optional(Schema.String),
        request_id: Schema.optional(Schema.String),
        body: Schema.optional(Schema.Unknown),
        headers: Schema.optional(Schema.Record(Schema.String, Schema.String)),
      }),
      [{ status: 400, body: { "/error/code": "not_provider_sprite" } }],
    ) {}

    const byCode = await decodeSpritesError(
      404,
      JSON.stringify({ error: "sprite not found", code: "not_found" }),
      { "content-type": "application/json", "x-request-id": "req-code" },
      [SpriteCodeNotFound],
    );
    expect(byCode).toBeInstanceOf(SpriteCodeNotFound);
    expect(byCode).toMatchObject({
      message: "sprite not found",
      code: "not_found",
      headers: expect.objectContaining({ "x-request-id": "req-code" }),
    });

    const byNested = await decodeSpritesError(
      400,
      JSON.stringify({
        error: {
          code: "not_provider_sprite",
          message: "This operation requires a provider-backed sprite.",
          details: {},
          request_id: "req-nested-42",
        },
      }),
      { "content-type": "application/json", "x-request-id": "req-nested-hdr" },
      [NotProviderSprite],
    );
    expect(byNested).toBeInstanceOf(NotProviderSprite);
    expect(byNested).toMatchObject({
      message: "This operation requires a provider-backed sprite.",
      code: "not_provider_sprite",
      request_id: "req-nested-42",
      headers: expect.objectContaining({ "x-request-id": "req-nested-hdr" }),
    });
  });

  test("attaches SpritesNotEnabled matchers via class extends and preserves response fields", async () => {
    expect(getErrorMatchers(SpritesNotEnabled)).toEqual([
      { status: 401, message: { matches: "[Ss]prites not enabled" } },
    ]);

    const err = await decodeSpritesError(
      401,
      JSON.stringify({ error: "Sprites not enabled for organization" }),
      { "content-type": "application/json", "x-request-id": "req-sne" },
    );
    expect(err).toBeInstanceOf(SpritesNotEnabled);
    expect(err).toMatchObject({
      message: "Sprites not enabled for organization",
      body: { error: "Sprites not enabled for organization" },
      headers: expect.objectContaining({ "x-request-id": "req-sne" }),
    });
  });

  test("preserves Forbidden response fields", async () => {
    const err = await decodeSpritesError(403, JSON.stringify({ error: "token not permitted" }), {
      "content-type": "application/json",
      "x-request-id": "req-403",
    });
    expect(err).toBeInstanceOf(Forbidden);
    expect(err).toMatchObject({
      message: "token not permitted",
      body: { error: "token not permitted" },
      headers: expect.objectContaining({ "x-request-id": "req-403" }),
    });
  });
});

describe("SpritesProtocol v1 exec framing", () => {
  const spritesLayer = (bytes: Uint8Array, contentType = "application/octet-stream") =>
    Layer.mergeAll(
      Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make((request) =>
          Effect.sync(() =>
            HttpClientResponse.fromWeb(
              request,
              new Response(new Uint8Array(bytes), {
                status: 200,
                headers: { "content-type": contentType },
              }),
            ),
          ),
        ),
      ),
      spritesCredentials({ token: Redacted.make("decoder-test") }),
    );

  test("parses interleaved multi-frame stdout, stderr, and exit code on POST /exec", async () => {
    // Live capture of `sh -c 'echo out; echo err >&2; exit 7'`:
    // 02 "err\n" 01 "out\n" 03 07
    const payload = new Uint8Array([
      0x02, 0x65, 0x72, 0x72, 0x0a, 0x01, 0x6f, 0x75, 0x74, 0x0a, 0x03, 0x07,
    ]);
    const result = await Effect.runPromise(
      execCommand({ name: "demo", cmd: ["sh", "-c", "echo out; echo err >&2; exit 7"] }).pipe(
        Effect.provide(spritesLayer(payload)),
      ),
    );
    expect(result).toEqual({
      stdout: "out\n",
      stderr: "err\n",
      exit_code: 7,
    });
  });

  test("concatenates multiple interleaved stdout and stderr chunks and split UTF-8", async () => {
    // 01 "hi " + 02 "w1\n" + 01 0xc3 + 01 0xa9 ("é") + 02 "w2\n" + 03 01
    const payload = new Uint8Array([
      0x01, 0x68, 0x69, 0x20, 0x02, 0x77, 0x31, 0x0a, 0x01, 0xc3, 0x01, 0xa9, 0x02, 0x77, 0x32,
      0x0a, 0x03, 0x01,
    ]);
    const result = await Effect.runPromise(
      execCommand({ name: "demo", cmd: ["sh"] }).pipe(Effect.provide(spritesLayer(payload))),
    );
    expect(result).toEqual({
      stdout: "hi é",
      stderr: "w1\nw2\n",
      exit_code: 1,
    });
  });

  test("handles exit-only [0x03, 0x00] exec frame", async () => {
    const result = await Effect.runPromise(
      execCommand({ name: "demo", cmd: ["true"] }).pipe(
        Effect.provide(spritesLayer(new Uint8Array([0x03, 0x00]))),
      ),
    );
    expect(result).toEqual({ stdout: "", stderr: "", exit_code: 0 });
  });

  test("does not hijack non-exec binary responses starting with 0x00..0x03", async () => {
    for (const prefix of [0x00, 0x01, 0x02, 0x03]) {
      // Binary file `<prefix>hello` on GET /v1/sprites/{name}/fs/read
      const payload = new Uint8Array([prefix, 0x68, 0x65, 0x6c, 0x6c, 0x6f]);
      const result = await Effect.runPromise(
        readFile({ name: "demo", path: `/tmp/bin0${prefix}.dat` }).pipe(
          Effect.provide(spritesLayer(payload)),
        ),
      );
      expect(result).not.toEqual({ stdout: "hello", stderr: "", exit_code: 0 });
      expect(result).toBe(`${String.fromCharCode(prefix)}hello`);
    }
  });
});

describe("FlyIoProtocol MachineIdentity", () => {
  const decodeJsonBody = (request: HttpClientRequest.HttpClientRequest): unknown => {
    if (request.body._tag !== "Uint8Array") {
      throw new Error(`Expected Uint8Array request body, got ${request.body._tag}`);
    }
    return JSON.parse(new TextDecoder().decode(request.body.body));
  };

  test("encodes without Credentials when MachineIdentity is provided", async () => {
    const request = await Effect.runPromise(
      FlyIoProtocol.encode({
        input: {
          app_name: "demo-app",
          secret_name: "box_key",
          plaintext: Redacted.make("aGVsbG8="),
        },
        inputAst: encryptSecretKey.input.ast,
        config: { input: encryptSecretKey.input, output: encryptSecretKey.output },
      }).pipe(
        Effect.provide(Layer.succeed(MachineIdentity, true)),
      ) as unknown as Effect.Effect<HttpClientRequest.HttpClientRequest>,
    );
    expect(request.url).toBe("http://localhost/v1/apps/demo-app/secretkeys/box_key/encrypt");
    expect(request.headers["authorization"]).toBeUndefined();
    expect(request.headers["connection"]).toBe("close");
    expect(decodeJsonBody(request)).toEqual({ plaintext: "aGVsbG8=" });
  });

  test("does not evaluate Credentials when MachineIdentity is provided", async () => {
    let resolved = false;
    const poisonedCredentials = Layer.succeed(
      Credentials,
      Effect.sync(() => {
        resolved = true;
        return {
          apiKey: Redacted.make("should-not-be-used"),
          apiBaseUrl: "https://api.machines.dev",
        };
      }),
    );

    const request = await Effect.runPromise(
      FlyIoProtocol.encode({
        input: {
          app_name: "demo-app",
          secret_name: "box_key",
          plaintext: Redacted.make("aGVsbG8="),
        },
        inputAst: encryptSecretKey.input.ast,
        config: { input: encryptSecretKey.input, output: encryptSecretKey.output },
      }).pipe(
        Effect.provide(Layer.mergeAll(Layer.succeed(MachineIdentity, true), poisonedCredentials)),
      ),
    );
    expect(resolved).toBe(false);
    expect(request.url).toBe("http://localhost/v1/apps/demo-app/secretkeys/box_key/encrypt");
    expect(request.headers["authorization"]).toBeUndefined();
    expect(request.headers["connection"]).toBe("close");
    expect(decodeJsonBody(request)).toEqual({ plaintext: "aGVsbG8=" });
  });

  test("resolves Credentials and sends Bearer header without MachineIdentity", async () => {
    const request = await Effect.runPromise(
      FlyIoProtocol.encode({
        input: {
          app_name: "demo-app",
          secret_name: "box_key",
          plaintext: Redacted.make("aGVsbG8="),
        },
        inputAst: encryptSecretKey.input.ast,
        config: { input: encryptSecretKey.input, output: encryptSecretKey.output },
      }).pipe(
        Effect.provide(
          credentials({
            apiKey: Redacted.make("fly-secret-token"),
            apiBaseUrl: "https://fly.test",
          }),
        ),
      ),
    );
    expect(request.url).toBe("https://fly.test/v1/apps/demo-app/secretkeys/box_key/encrypt");
    expect(request.headers["authorization"]).toBe("Bearer fly-secret-token");
    expect(request.headers["connection"]).toBeUndefined();
    expect(decodeJsonBody(request)).toEqual({ plaintext: "aGVsbG8=" });
  });
});
