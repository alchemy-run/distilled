import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Stream from "effect/Stream";
import { describe, expect, test } from "vitest";
import { credentials, spritesCredentials } from "../src/credentials.ts";
import {
  BadRequest,
  FlyIoParseError,
  SpritesNotEnabled,
  Unauthorized,
  UnknownFlyIoError,
} from "../src/errors.ts";
import { SPRITES_V2_API_VERSION, type FlyIoOpContext } from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import {
  MachineStartFromCreatedState,
  MachineWaitTimeout,
  startMachine,
  stopMachine,
  waitMachine,
} from "../src/services/machines.ts";
import * as SpritesV2 from "../src/services/sprites-v2.ts";
import { getSprite } from "../src/services/sprites.ts";
import { spritesNdjson } from "../src/traits.ts";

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

describe("Sprites error decoding", () => {
  const failWith = (status: number, body: string, contentType: string) =>
    Effect.runPromise(
      getSprite({ name: "decoder-test" }).pipe(
        Retry.none,
        Effect.provide(
          Layer.mergeAll(
            Layer.succeed(
              HttpClient.HttpClient,
              HttpClient.make((request) =>
                Effect.sync(() =>
                  HttpClientResponse.fromWeb(
                    request,
                    new Response(body, {
                      status,
                      headers: { "content-type": contentType, "x-request-id": "req-1" },
                    }),
                  ),
                ),
              ),
            ),
            spritesCredentials({ token: Redacted.make("decoder-test") }),
          ),
        ),
        Effect.flip,
      ),
    ) as Promise<{
      _tag: string;
      message?: string;
      code?: string;
      body?: unknown;
      headers?: Record<string, string>;
    }>;

  const json = "application/json";
  const cases = [
    {
      status: 400,
      body: { errors: ["invalid sprite name format"] },
      tag: "BadRequest",
      message: "invalid sprite name format",
    },
    {
      status: 422,
      body: { errors: { name: ["is too long", "is invalid"] } },
      tag: "UnprocessableEntity",
      message: "name: is too long, is invalid",
    },
    {
      status: 400,
      body: { error: { code: "not_provider_sprite", message: "not a provider sprite" } },
      tag: "BadRequest",
      message: "not a provider sprite",
    },
    {
      status: 404,
      body: { error: "sprite not found", code: "not_found" },
      tag: "NotFound",
      message: "sprite not found",
    },
    {
      status: 409,
      body: { error: "conflict_code", message: "sprite is busy" },
      tag: "Conflict",
      message: "sprite is busy",
    },
    {
      status: 401,
      body: { error: "Sprites not enabled for this org" },
      tag: "SpritesNotEnabled",
      message: "Sprites not enabled for this org",
    },
  ];

  for (const c of cases) {
    test(`${c.status} ${JSON.stringify(c.body)} → ${c.tag} "${c.message}"`, async () => {
      const error = await failWith(c.status, JSON.stringify(c.body), json);
      expect(error._tag).toBe(c.tag);
      expect(error.message).toBe(c.message);
      expect(error.body).toEqual(c.body);
      expect(error.headers?.["x-request-id"]).toBe("req-1");
    });
  }

  test("a Problem body uses its detail", async () => {
    const body = { title: "Payment Required", detail: "Add a card to continue" };
    const error = await failWith(402, JSON.stringify(body), json);
    expect(error._tag).toBe("UnknownFlyIoError");
    expect(error.message).toBe("Add a card to continue");
    expect(error.body).toEqual(body);
  });

  test("an unknown error keeps the body's string code", async () => {
    const error = await failWith(
      418,
      JSON.stringify({ error: "slow down", code: "rate_limited" }),
      json,
    );
    expect(error._tag).toBe("UnknownFlyIoError");
    expect(error.message).toBe("slow down");
    expect(error.code).toBe("rate_limited");
  });

  test("an HTML error page is the body, not the message", async () => {
    const page = "<html><body>Bad gateway</body></html>";
    const error = await failWith(502, page, "text/html");
    expect(error._tag).toBe("BadGateway");
    expect(error.message).toBe("HTTP 502");
    expect(error.body).toBe(page);
  });

  test("a plain-text error body is the message", async () => {
    const error = await failWith(418, "plain text reason", "text/plain");
    expect(error.message).toBe("plain text reason");
  });
});

const spritesV2 = (
  body: string,
  status = 200,
  headers: Record<string, string> = { "content-type": "application/json" },
  onHeaders?: (headers: Record<string, string>) => void,
) =>
  Layer.mergeAll(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => {
          onHeaders?.(request.headers as Record<string, string>);
          return HttpClientResponse.fromWeb(request, new Response(body, { status, headers }));
        }),
      ),
    ),
    spritesCredentials({ token: Redacted.make("sprites-v2-test-token") }),
  );

describe("SpritesV2Protocol", () => {
  test("injects Sprites-Api-Version and Accept: application/json on listSprites", async () => {
    let seen: Record<string, string> = {};
    const result = await Effect.runPromise(
      SpritesV2.listSprites({}).pipe(
        Effect.provide(
          spritesV2('{"has_more":false,"sprites":[]}', 200, undefined, (h) => {
            seen = h;
          }),
        ),
      ),
    );
    expect(seen.authorization).toBe("Bearer sprites-v2-test-token");
    expect(seen["sprites-api-version"]).toBe(SPRITES_V2_API_VERSION);
    expect(seen.accept).toBe("application/json");
    expect(result.sprites).toEqual([]);
  });

  test("streams NDJSON, fails on HTTP 200 ErrorEvent, and reports invalid NDJSON", async () => {
    const grant = SpritesV2.createServiceGrant({
      service_name: "http",
      source: { labels_all: ["caller"] },
      target: { labels_all: ["callee"] },
    });
    const run = (body: string, onHeaders?: (h: Record<string, string>) => void) =>
      grant.pipe(
        Stream.runCollect,
        Effect.provide(spritesV2(body, 200, { "content-type": "application/x-ndjson" }, onHeaders)),
      );

    let seen: Record<string, string> = {};
    const ok =
      '{"type":"service_grant","id":"grant-1","service_name":"http","scope":"org","source":{"labels_all":["caller"]},"target":{"labels_all":["callee"]},"created_at":1,"updated_at":1}\n';
    const frames = await Effect.runPromise(
      run(ok, (h) => {
        seen = h;
      }),
    );
    expect(seen["sprites-api-version"]).toBe(SPRITES_V2_API_VERSION);
    expect(seen.accept).toBe("application/x-ndjson");
    expect(frames).toHaveLength(1);
    expect(frames[0]).toMatchObject({ type: "service_grant", id: "grant-1" });

    const errLine =
      '{"type":"error","error":{"code":"invalid_selector_label","message":"Invalid selector label."}}\n';
    const streamErr = await Effect.runPromise(run(errLine).pipe(Effect.flip));
    expect(streamErr).toBeInstanceOf(UnknownFlyIoError);
    expect(streamErr).toMatchObject({
      status: 200,
      code: "invalid_selector_label",
      message: "Invalid selector label.",
    });

    const parseErr = await Effect.runPromise(run("not-json\n").pipe(Effect.flip));
    expect(parseErr).toBeInstanceOf(FlyIoParseError);
  });

  test("decodes v2 error envelopes, numeric codes, NotProviderSprite, and 401 SpritesNotEnabled", async () => {
    const hdrs = { "content-type": "application/json", "x-request-id": "req-v2" };
    const fail = (
      op: Effect.Effect<unknown, unknown, SpritesV2.SpritesOpContext>,
      status: number,
      body: unknown,
    ) =>
      Effect.runPromise(
        op.pipe(
          Retry.none,
          Effect.provide(spritesV2(JSON.stringify(body), status, hdrs)),
          Effect.flip,
        ),
      );

    const list = SpritesV2.listSprites({});
    const create = SpritesV2.createSprite({ name: "bad" });

    const detail = await fail(list, 401, { errors: { detail: "Not authorized" } });
    expect(detail).toBeInstanceOf(Unauthorized);
    expect(detail).toMatchObject({ message: "Not authorized" });

    const fields = await fail(create, 400, {
      errors: { detail: "Invalid", name: ["must be lowercase"] },
    });
    expect(fields).toBeInstanceOf(BadRequest);
    expect(fields).toMatchObject({ message: "Invalid; name: must be lowercase" });

    const legacy = await fail(SpritesV2.listAutomations({ name: "legacy" }), 400, {
      error: { code: "not_provider_sprite", message: "not on compute provider" },
    });
    expect(legacy).toBeInstanceOf(SpritesV2.NotProviderSprite);
    expect(legacy).toMatchObject({ message: "not on compute provider" });

    const nested = await fail(create, 418, { error: { code: 4001, message: "nested" } });
    expect(nested).toBeInstanceOf(UnknownFlyIoError);
    expect(nested).toMatchObject({ status: 418, code: "4001", message: "nested" });

    const top = await fail(create, 418, { error: "top", code: 4002 });
    expect(top).toBeInstanceOf(UnknownFlyIoError);
    expect(top).toMatchObject({ status: 418, code: "4002", message: "top" });

    const body = { error: "sprites not enabled for this organization" };
    const disabled = await fail(list, 401, body);
    expect(disabled).toBeInstanceOf(SpritesNotEnabled);
    expect(disabled).toMatchObject({
      message: body.error,
      body,
      headers: { "x-request-id": "req-v2" },
    });
    const non401 = await fail(list, 400, body);
    expect(non401).toBeInstanceOf(BadRequest);
    expect(non401).not.toBeInstanceOf(SpritesNotEnabled);
  });

  test("spritesNdjson.collect handles non-NDJSON, valid lines, and invalid or error frames", () => {
    expect(spritesNdjson.collect('{"ok":true}\n', "application/json")).toBeUndefined();
    expect(spritesNdjson.collect('{"ok":true}\n', undefined)).toBeUndefined();
    expect(
      spritesNdjson.collect('\n{"a":1}\r\n  \n{"a":2}\n', "application/x-ndjson; charset=utf-8"),
    ).toEqual({ json: { items: [{ a: 1 }, { a: 2 }] }, nonJson: false });
    expect(spritesNdjson.collect("not-json\n", "application/x-ndjson")).toEqual({
      json: undefined,
      nonJson: true,
    });
    expect(
      spritesNdjson.collect(
        '{"a":1}\n{"type":"error","error":{"code":"boom","message":"failed"}}\n',
        "application/x-ndjson",
      ),
    ).toEqual({ json: undefined, nonJson: true });
  });
});
