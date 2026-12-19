import { inspect } from "node:util";
import * as ResponseValidation from "@distilled.cloud/core/response-validation";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import { describe, expect, test } from "vitest";
import { type Credentials, credentials } from "../src/credentials.ts";
import {
  GatewayTimeout,
  InternalServerError,
  NotFound,
  ServiceUnavailable,
  SlackError,
  SlackHttpError,
  SlackParseError,
  SlackRateLimited,
  Unauthorized,
} from "../src/errors.ts";
import type { SlackOpContext } from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import { bulkArchive, getFile } from "../src/services/admin.ts";
import {
  AppApprovalRequestEligible,
  CliUpdateRequired,
  createManifest,
  exchangeAuthTicket,
  generateAuthTicket,
  installDeveloperApp,
  InvalidManifest,
} from "../src/services/apps.ts";
import { ChannelNotFound, postMessage } from "../src/services/chat.ts";
import { createSandbox } from "../src/services/developer.ts";
import { addRemote } from "../src/services/files.ts";
import { migrationExchange } from "../src/services/migration.ts";
import { v2Exchange } from "../src/services/oauth.ts";

interface Reply {
  readonly status?: number;
  readonly body?: string | Uint8Array<ArrayBuffer>;
  readonly headers?: Record<string, string>;
}

const bot = credentials({ token: Redacted.make("xoxb-test") });

const SECRET = "sentinel-secret-7f3a";

/** A fake HttpClient that records each request (as a web Request) and answers with `reply`. */
const fakeHttp = (reply: Reply) => {
  const requests: Array<Request> = [];
  const layer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => {
        requests.push(Result.getOrThrow(HttpClientRequest.toWebResult(request)));
        return HttpClientResponse.fromWeb(
          request,
          new Response(reply.body ?? "", {
            status: reply.status ?? 200,
            headers: reply.headers,
          }),
        );
      }),
    ),
  );
  return { requests, layer };
};

const run = <A, E>(
  operation: Effect.Effect<A, E, SlackOpContext>,
  reply: Reply,
  creds: Layer.Layer<Credentials> = bot,
) => {
  const http = fakeHttp(reply);
  const promise = Effect.runPromise(
    operation.pipe(Retry.none, Effect.provide(Layer.mergeAll(http.layer, creds))),
  );
  return { requests: http.requests, promise };
};

const succeed = <A, E>(operation: Effect.Effect<A, E, SlackOpContext>, reply: Reply) =>
  run(operation, reply).promise;

const failWith = <A, E>(operation: Effect.Effect<A, E, SlackOpContext>, reply: Reply) =>
  run(Effect.flip(operation), reply).promise;

const ok = (payload: Record<string, unknown>) => JSON.stringify({ ok: true, ...payload });
const notOk = (error: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ ok: false, error, ...extra });

const posted = { channel: "C1", ts: "1.0" };
const exchanged = {
  app_id: "A1",
  token_type: "bot",
  scope: "chat:write",
  access_token: "xoxe.xoxb-new",
  expires_in: 43200,
  refresh_token: "xoxe-1-refresh",
};

describe("request encoding", () => {
  test("a JSON method POSTs to <base>/<method> with a Bearer token and a JSON body", async () => {
    const blocks = [{ type: "section", text: { type: "mrkdwn", text: "hi" } }];
    const { requests, promise } = run(postMessage({ channel: "C1", text: "hi", blocks }), {
      body: ok(posted),
    });
    await promise;
    expect(requests).toHaveLength(1);
    const request = requests[0]!;
    expect(request.method).toBe("POST");
    expect(request.url).toBe("https://slack.com/api/chat.postMessage");
    expect(request.headers.get("authorization")).toBe("Bearer xoxb-test");
    expect(request.headers.get("content-type")).toContain("application/json");
    // JSON methods keep structured values structured.
    expect(await request.json()).toEqual({ channel: "C1", text: "hi", blocks });
  });

  test("a custom apiBaseUrl replaces the default host", async () => {
    const { requests, promise } = run(
      postMessage({ channel: "C1" }),
      { body: ok(posted) },
      credentials({ token: Redacted.make("xoxb-test"), apiBaseUrl: "https://slack.test/api" }),
    );
    await promise;
    expect(requests[0]!.url).toBe("https://slack.test/api/chat.postMessage");
  });

  test("form methods comma-join ID lists", async () => {
    const { requests, promise } = run(bulkArchive({ channel_ids: ["C1", "C2"] }), {
      body: ok({ bulk_action_id: "B1", not_added: [] }),
    });
    await promise;
    const request = requests[0]!;
    expect(request.headers.get("content-type")).toContain("application/x-www-form-urlencoded");
    const form = new URLSearchParams(await request.text());
    expect([...form.entries()]).toEqual([["channel_ids", "C1,C2"]]);
  });

  test("form methods JSON-encode lists of rich values", async () => {
    const indexable_file_contents = [{ text: "hello" }];
    const { requests, promise } = run(
      addRemote({
        external_id: "X1",
        external_url: "https://x.test",
        title: "T",
        indexable_file_contents,
      }),
      { body: ok({ file: { id: "F1" } }) },
    );
    await promise;
    const form = new URLSearchParams(await requests[0]!.text());
    expect(form.get("external_id")).toBe("X1");
    expect(JSON.parse(form.get("indexable_file_contents")!)).toEqual(indexable_file_contents);
  });

  test("array query args are comma-joined, not repeated", async () => {
    const { requests, promise } = run(migrationExchange({ users: ["U1", "U2"], to_old: true }), {
      body: ok({ team_id: "T1", enterprise_id: "E1", user_id_map: {} }),
    });
    await promise;
    const request = requests[0]!;
    expect(request.method).toBe("GET");
    const url = new URL(request.url);
    expect(url.pathname).toBe("/api/migration.exchange");
    expect(url.searchParams.getAll("users")).toEqual(["U1,U2"]);
    expect(url.searchParams.get("to_old")).toBe("true");
  });

  test("an empty token omits Authorization; Redacted inputs are sent unwrapped", async () => {
    const { requests, promise } = run(
      v2Exchange({ client_id: "cid", client_secret: Redacted.make("shh") }),
      { body: ok(exchanged) },
      credentials({ token: Redacted.make("") }),
    );
    await promise;
    const request = requests[0]!;
    expect(request.headers.get("authorization")).toBeNull();
    const form = new URLSearchParams(await request.text());
    expect(form.get("client_id")).toBe("cid");
    expect(form.get("client_secret")).toBe("shh");
  });
});

describe("ok:true responses", () => {
  test("the payload shares the envelope level and `ok` rides along", async () => {
    const result = await succeed(postMessage({ channel: "C1" }), { body: ok(posted) });
    expect(result).toEqual({ ok: true, channel: "C1", ts: "1.0" });
  });

  test("sensitive output members are wrapped in Redacted", async () => {
    const result = await succeed(
      v2Exchange({ client_id: "cid", client_secret: Redacted.make("s") }),
      {
        body: ok(exchanged),
      },
    );
    expect(Redacted.isRedacted(result.access_token)).toBe(true);
    expect(Redacted.value(result.access_token as Redacted.Redacted<string>)).toBe("xoxe.xoxb-new");
    expect(Redacted.value(result.refresh_token as Redacted.Redacted<string>)).toBe(
      "xoxe-1-refresh",
    );
    expect(result.app_id).toBe("A1");
  });

  test("a non-JSON success body is returned as raw bytes", async () => {
    const bytes = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0xff]);
    const result = await succeed(getFile({ type: "member", date: "2026-01-01" }), { body: bytes });
    expect(result).toBeInstanceOf(Uint8Array);
    expect([...(result as Uint8Array)]).toEqual([...bytes]);
    // A raw document output passes strict validation too.
    const strictResult = await succeed(
      getFile({ type: "member" }).pipe(Effect.provide(ResponseValidation.strict)),
      { body: bytes },
    );
    expect([...(strictResult as Uint8Array)]).toEqual([...bytes]);
  });

  const exchange = v2Exchange({ client_id: "cid", client_secret: Redacted.make("s") });

  test("a body cut off mid-secret fails in both modes without exposing it", async () => {
    for (const mode of [ResponseValidation.lenient, ResponseValidation.strict]) {
      const error = await failWith(exchange.pipe(Effect.provide(mode)), {
        body: `{"ok":true,"access_token":"${SECRET}`,
      });
      expect(error).toBeInstanceOf(SlackParseError);
      expect(error).toMatchObject({ body: "[REDACTED]" });
      expect(inspect(error, { depth: Infinity })).not.toContain(SECRET);
    }
  });

  test("an empty or non-object JSON body for a sensitive output keeps its lenient result", async () => {
    for (const reply of [{ body: "" }, { body: "null" }, { body: "42" }]) {
      const bytes = await succeed(exchange, reply);
      expect(bytes).toBeInstanceOf(Uint8Array);
      expect(new TextDecoder().decode(bytes as unknown as Uint8Array)).toBe(reply.body);
      const error = await failWith(exchange.pipe(Effect.provide(ResponseValidation.strict)), reply);
      expect(error).toBeInstanceOf(SlackParseError);
      expect(error).toMatchObject({ body: "[REDACTED]" });
    }
  });

  test("a strict mismatch with a sensitive output fails without exposing the body", async () => {
    const error = await failWith(exchange.pipe(Effect.provide(ResponseValidation.strict)), {
      body: ok({ access_token: SECRET }),
    });
    expect(error).toBeInstanceOf(SlackParseError);
    expect(error).toMatchObject({ body: "[REDACTED]" });
    expect(inspect(error, { depth: Infinity })).not.toContain(SECRET);
  });
});

describe("ok:false envelopes", () => {
  test("a slug the method documents is its typed error", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      body: notOk("channel_not_found", { needed: "chat:write" }),
    });
    expect(error).toBeInstanceOf(ChannelNotFound);
    expect(error).toMatchObject({ _tag: "ChannelNotFound", needed: "chat:write" });
  });

  test("an unrecognised slug inside HTTP 200 is SlackError carrying the slug", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      body: notOk("some_future_slug"),
    });
    expect(error).toBeInstanceOf(SlackError);
    expect(error).toMatchObject({ code: "some_future_slug" });
    // With no detail to add, the message is the slug, so the error never
    // prints as a bare `SlackError: `.
    expect((error as SlackError).message).toBe("some_future_slug");
  });

  test("missing_scope keeps needed/provided", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      body: notOk("missing_scope", { needed: "chat:write", provided: "channels:read" }),
    });
    expect(error).toBeInstanceOf(SlackError);
    expect(error).toMatchObject({
      code: "missing_scope",
      needed: "chat:write",
      provided: "channels:read",
    });
  });

  test("response_metadata.messages become the message and the messages list", async () => {
    const messages = ["[ERROR] missing required field: channel", "[ERROR] bad text"];
    const error = await failWith(postMessage({ channel: "" }), {
      body: notOk("invalid_arguments", { response_metadata: { messages } }),
    });
    expect(error).toBeInstanceOf(SlackError);
    expect(error).toMatchObject({ code: "invalid_arguments", message: messages[0], messages });
  });

  test("a bare `errors` list is used as detail too", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      body: notOk("some_future_slug", { errors: ["invalid block at index 0"] }),
    });
    expect(error).toMatchObject({
      code: "some_future_slug",
      message: "invalid block at index 0",
      messages: ["invalid block at index 0"],
    });
  });

  test("a slug under a non-2xx status still maps by slug", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      status: 400,
      body: notOk("invalid_arguments"),
    });
    expect(error).toBeInstanceOf(SlackError);
    expect(error).toMatchObject({ code: "invalid_arguments" });
  });

  for (const slug of [
    "not_authed",
    "invalid_auth",
    "account_inactive",
    "token_revoked",
    "token_expired",
  ]) {
    test(`${slug} is Unauthorized`, async () => {
      const error = await failWith(postMessage({ channel: "C1" }), { body: notOk(slug) });
      expect(error).toBeInstanceOf(Unauthorized);
      expect(error).toMatchObject({ message: slug });
    });
  }

  const serverSlugs = [
    ["internal_error", InternalServerError],
    ["fatal_error", InternalServerError],
    ["service_unavailable", ServiceUnavailable],
    ["request_timeout", GatewayTimeout],
  ] as const;
  for (const [slug, ErrorClass] of serverSlugs) {
    test(`${slug} is ${ErrorClass.name}`, async () => {
      const error = await failWith(postMessage({ channel: "C1" }), { body: notOk(slug) });
      expect(error).toBeInstanceOf(ErrorClass);
      expect(error).toMatchObject({ message: slug });
    });
  }
});

describe("rate limiting", () => {
  for (const slug of ["rate_limited", "ratelimited"]) {
    test(`the ${slug} slug inside HTTP 200 is SlackRateLimited`, async () => {
      const error = await failWith(postMessage({ channel: "C1" }), {
        body: notOk(slug),
        headers: { "retry-after": "12" },
      });
      expect(error).toBeInstanceOf(SlackRateLimited);
      expect(error).toMatchObject({ code: slug });
      expect(Duration.toSeconds((error as SlackRateLimited).retryAfter!)).toBe(12);
    });
  }

  test("a bare 429 is SlackRateLimited with the default slug and Retry-After", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      status: 429,
      headers: { "retry-after": "30" },
    });
    expect(error).toBeInstanceOf(SlackRateLimited);
    expect(error).toMatchObject({ code: "rate_limited", message: "HTTP 429" });
    expect(Duration.toSeconds((error as SlackRateLimited).retryAfter!)).toBe(30);
  });
});

describe("non-envelope failures", () => {
  test("a mapped status with a text body uses the status class and the text", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      status: 404,
      body: "no such method",
    });
    expect(error).toBeInstanceOf(NotFound);
    expect(error).toMatchObject({ message: "no such method" });
  });

  test("an HTML 503 is ServiceUnavailable", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      status: 503,
      body: "<html>down</html>",
    });
    expect(error).toBeInstanceOf(ServiceUnavailable);
  });

  test("an unmapped 5xx is InternalServerError", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), { status: 520, body: "" });
    expect(error).toBeInstanceOf(InternalServerError);
    expect(error).toMatchObject({ message: "HTTP 520" });
  });

  test("an unmapped 4xx is SlackHttpError with the status and body", async () => {
    const error = await failWith(postMessage({ channel: "C1" }), {
      status: 418,
      body: "teapot",
    });
    expect(error).toBeInstanceOf(SlackHttpError);
    expect(error).toMatchObject({ status: 418, message: "teapot", body: "teapot" });
  });
});

describe("response validation", () => {
  const strict = <A, E>(operation: Effect.Effect<A, E, SlackOpContext>) =>
    operation.pipe(Effect.provide(ResponseValidation.strict));
  const mismatched = ok({ channel: 1, ts: "1.0" });

  test("lenient mode returns a mismatched payload as read", async () => {
    const result = await succeed(postMessage({ channel: "C1" }), { body: mismatched });
    expect(result as unknown).toEqual({ ok: true, channel: 1, ts: "1.0" });
  });

  test("strict mode fails a mismatched payload with SlackParseError", async () => {
    const error = await failWith(strict(postMessage({ channel: "C1" })), { body: mismatched });
    expect(error).toBeInstanceOf(SlackParseError);
  });

  test("strict mode passes a matching payload", async () => {
    const result = await succeed(strict(postMessage({ channel: "C1" })), { body: ok(posted) });
    expect(result).toEqual({ ok: true, ...posted });
  });

  test("a non-JSON body for a struct output: lenient returns bytes, strict fails", async () => {
    const result = await succeed(postMessage({ channel: "C1" }), { body: "not json" });
    expect(new TextDecoder().decode(result as unknown as Uint8Array)).toBe("not json");
    const error = await failWith(strict(postMessage({ channel: "C1" })), { body: "not json" });
    expect(error).toBeInstanceOf(SlackParseError);
  });
});

// Methods Slack serves but does not document, modeled by hand from the Slack
// CLI's source (manual-specs/).
describe("undocumented methods", () => {
  const anonymous = credentials({ token: Redacted.make("") });
  const cli = "slack-cli/v4.16.0 (os: darwin)";

  test("the login ticket call sends the caller's User-Agent and no token", async () => {
    const { requests, promise } = run(
      generateAuthTicket({ userAgent: cli, slack_cli_version: "v4.16.0" }),
      { body: ok({ ticket: "T1" }) },
      anonymous,
    );
    expect(await promise).toEqual({ ok: true, ticket: "T1" });
    const request = requests[0]!;
    expect(request.url).toBe("https://slack.com/api/apps.hosted.generateAuthTicket");
    expect(request.headers.get("user-agent")).toBe(cli);
    expect(request.headers.has("authorization")).toBe(false);
    expect(await request.text()).toBe("slack_cli_version=v4.16.0");
  });

  test("an outdated CLI version is CliUpdateRequired", async () => {
    const error = await failWith(
      generateAuthTicket({ userAgent: "slack-cli/v0.0.1 (os: linux)" }),
      {
        body: notOk("cli_update_required"),
      },
    );
    expect(error).toBeInstanceOf(CliUpdateRequired);
  });

  test("an unapproved ticket answers is_ready: false, an approved one redacts its tokens", async () => {
    const exchange = exchangeAuthTicket({ userAgent: cli, ticket: "T1", challenge: "abc123" });
    expect(await succeed(exchange, { body: ok({ is_ready: false }) })).toEqual({
      ok: true,
      is_ready: false,
    });
    const done = await succeed(exchange, {
      body: ok({ is_ready: true, token: SECRET, refresh_token: SECRET, team_id: "T1", exp: 1 }),
    });
    expect(Redacted.isRedacted(done.token)).toBe(true);
    expect(Redacted.isRedacted(done.refresh_token)).toBe(true);
    expect(inspect(done, { depth: 5 })).not.toContain(SECRET);
  });

  test("a developer install posts JSON and redacts the tokens it returns", async () => {
    const { requests, promise } = run(
      installDeveloperApp({ app_id: "A1", bot_scopes: ["chat:write", "channels:read"] }),
      { body: ok({ app_id: "A1", api_access_tokens: { bot: SECRET, app_level: SECRET } }) },
    );
    const installed = await promise;
    expect(requests[0]!.url).toBe("https://slack.com/api/apps.developerInstall");
    expect(await requests[0]!.json()).toEqual({
      app_id: "A1",
      bot_scopes: ["chat:write", "channels:read"],
    });
    expect(Redacted.isRedacted(installed.api_access_tokens?.bot)).toBe(true);
    expect(Redacted.isRedacted(installed.api_access_tokens?.app_level)).toBe(true);
    expect(inspect(installed, { depth: 5 })).not.toContain(SECRET);
  });

  test("a rejected manifest says what is wrong and where", async () => {
    const error = await failWith(createManifest({ manifest: "{}" }), {
      body: notOk("invalid_manifest", {
        errors: [
          {
            code: "requires_a_bot_scope",
            message: "Bot user requires bot scope",
            pointer: "/features/bot_user",
          },
        ],
      }),
    });
    expect(error).toBeInstanceOf(InvalidManifest);
    expect((error as InvalidManifest).message).toBe(
      "Bot user requires bot scope (/features/bot_user)",
    );
  });

  test("an install that needs an admin's approval is AppApprovalRequestEligible", async () => {
    const error = await failWith(installDeveloperApp({ app_id: "A1" }), {
      body: notOk("app_approval_request_eligible", { team_id: "E1" }),
    });
    expect(error).toBeInstanceOf(AppApprovalRequestEligible);
  });

  test("creating a sandbox form-posts to enterprise.signup.createDevOrg", async () => {
    const { requests, promise } = run(
      createSandbox({ org_name: "alchemy-test", is_password_free: true }),
      {
        body: ok({
          team_id: "E2",
          user_id: "U2",
          url: "https://alchemy-test.enterprise.slack.com",
        }),
      },
    );
    expect((await promise).team_id).toBe("E2");
    expect(requests[0]!.url).toBe("https://slack.com/api/enterprise.signup.createDevOrg");
    expect(await requests[0]!.text()).toBe("org_name=alchemy-test&is_password_free=true");
  });
});
