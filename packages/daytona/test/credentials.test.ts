import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import * as Credentials from "../src/credentials.ts";
import * as Sandboxes from "../src/services/sandboxes.ts";
import { failureOf, mockClient, noRetry } from "./helpers.ts";

const resolve = Effect.flatten(Credentials.Credentials);

const config = (overrides: Partial<Credentials.Config> = {}): Credentials.Config => ({
  token: Redacted.make("key"),
  apiBaseUrl: "https://api.daytona.com/",
  toolboxBaseUrl: "https://api.daytona.com/toolbox/",
  ...overrides,
});

describe("check", () => {
  test("trims the base URLs' trailing slash and keeps their path", async () => {
    const checked = await Effect.runPromise(Credentials.check(config({ sandboxId: "s1" })));
    expect(checked.apiBaseUrl).toBe("https://api.daytona.com");
    expect(checked.toolboxBaseUrl).toBe("https://api.daytona.com/toolbox");
    expect(checked.sandboxId).toBe("s1");
  });

  test("accepts a {sandboxId} placeholder in the toolbox path only", async () => {
    const ok = await Effect.runPromiseExit(
      Credentials.check(config({ toolboxBaseUrl: "https://proxy.test/{sandboxId}/toolbox" })),
    );
    expect(failureOf(ok)).toBeUndefined();
    for (const bad of [
      config({ apiBaseUrl: "https://api.test/{sandboxId}" }),
      config({ toolboxBaseUrl: "https://{sandboxId}.proxy.test" }),
    ]) {
      const exit = await Effect.runPromiseExit(Credentials.check(bad));
      expect(failureOf(exit)?._tag).toBe("ConfigError");
    }
  });

  test("refuses an empty token, a bad URL, a bad sandbox id and a bad region", async () => {
    for (const bad of [
      config({ token: Redacted.make("  ") }),
      config({ apiBaseUrl: "ftp://api.test" }),
      config({ apiBaseUrl: "https://api.test?x=1" }),
      config({ apiBaseUrl: "not a url" }),
      config({ sandboxId: "a/b" }),
      config({ sandboxId: "" }),
      config({ sandboxId: "." }),
      config({ sandboxId: ".." }),
      config({ sandboxId: "\ud800" }),
      config({ sandboxId: "a\nb" }),
      config({ region: "eu west" }),
    ]) {
      const exit = await Effect.runPromiseExit(Credentials.check(bad));
      expect(failureOf(exit)?._tag).toBe("ConfigError");
    }
  });
});

describe("resolveToolboxBaseUrl", () => {
  test("appends the sandbox id, encoded", () => {
    expect(Credentials.resolveToolboxBaseUrl("https://api.test/toolbox", "s 1")).toBe(
      "https://api.test/toolbox/s%201",
    );
  });

  test("substitutes either placeholder", () => {
    expect(Credentials.resolveToolboxBaseUrl("https://p.test/{sandboxId}/tb", "s1")).toBe(
      "https://p.test/s1/tb",
    );
    expect(Credentials.resolveToolboxBaseUrl("https://p.test/{sandbox_id}", "s1")).toBe(
      "https://p.test/s1",
    );
  });

  test("always appends the id, as Daytona's SDKs scope a toolbox_proxy_url", () => {
    // A sandbox called `toolbox` under the default toolbox root keeps its id.
    expect(Credentials.resolveToolboxBaseUrl("https://api.daytona.com/toolbox", "toolbox")).toBe(
      "https://api.daytona.com/toolbox/toolbox",
    );
    expect(Credentials.resolveToolboxBaseUrl("https://proxy.test/toolbox/s1", "s1")).toBe(
      "https://proxy.test/toolbox/s1/s1",
    );
  });
});

const fromEnv = (env: Record<string, string>) =>
  Credentials.CredentialsFromEnv.pipe(
    Layer.provide(mockClient(() => Response.json({})).layer),
    Layer.provide(Layer.succeed(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown(env))),
  );

describe("CredentialsFromEnv", () => {
  test("reads DAYTONA_API_KEY and the endpoints, trimmed", async () => {
    const creds = await Effect.runPromise(
      resolve.pipe(
        Effect.provide(
          fromEnv({
            DAYTONA_API_KEY: " key-1 ",
            DAYTONA_V2_API_URL: "https://eu.daytona.test/",
            DAYTONA_SANDBOX_ID: "sbx",
            DAYTONA_REGION: "eu",
          }),
        ),
      ),
    );
    expect(Redacted.value(creds.token)).toBe("key-1");
    expect(creds.apiBaseUrl).toBe("https://eu.daytona.test");
    expect(creds.toolboxBaseUrl).toBe("https://eu.daytona.test/toolbox");
    expect(creds.sandboxId).toBe("sbx");
    expect(creds.region).toBe("eu");
  });

  test("fails with ConfigError for no credential, both, or a JWT without a project", async () => {
    const envs: Array<Record<string, string>> = [
      {},
      { DAYTONA_API_KEY: "   " },
      { DAYTONA_API_KEY: "k", DAYTONA_JWT_TOKEN: "j", DAYTONA_PROJECT_ID: "p" },
      { DAYTONA_JWT_TOKEN: "j" },
      { DAYTONA_API_KEY: "k", DAYTONA_V2_API_URL: "nope" },
    ];
    for (const env of envs) {
      const exit = await Effect.runPromiseExit(resolve.pipe(Effect.provide(fromEnv(env))));
      expect(failureOf(exit)?._tag).toBe("ConfigError");
    }
  });
});

describe("fromJwt", () => {
  const jwtLayer = (http: ReturnType<typeof mockClient>) =>
    Credentials.fromJwt({
      jwtToken: Redacted.make("signed-in"),
      projectId: "proj",
      apiBaseUrl: "https://api.test",
    }).pipe(Layer.provide(http.layer));

  test("concurrent resolutions on a cold cache share one exchange", async () => {
    const http = mockClient(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return Response.json({ access_token: "platform", expires_in: 3600 });
    });
    const resolved = await Effect.runPromise(
      Effect.all(
        Array.from({ length: 20 }, () => resolve),
        { concurrency: "unbounded" },
      ).pipe(Effect.provide(jwtLayer(http))),
    );
    expect(http.sent).toHaveLength(1);
    expect(resolved.every((c) => Redacted.value(c.token) === "platform")).toBe(true);
    const sent = http.sent[0]!;
    expect(sent.url.href).toBe("https://api.test/auth/token");
    expect(sent.headers["authorization"]).toBe("Bearer signed-in");
    const body = sent.request.body;
    expect(body._tag === "Uint8Array" && JSON.parse(new TextDecoder().decode(body.body))).toEqual({
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      subject_token: "signed-in",
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      project_id: "proj",
      audience: "daytona:api",
    });
  });

  test("a refused exchange fails with TokenRequestFailed and is not cached", async () => {
    const http = mockClient(() => Response.json({ code: "UNAUTHORIZED" }, { status: 401 }));
    const exit = await Effect.runPromiseExit(
      Effect.gen(function* () {
        yield* Effect.exit(resolve);
        return yield* resolve;
      }).pipe(Effect.provide(jwtLayer(http))),
    );
    expect(failureOf(exit)).toMatchObject({ _tag: "TokenRequestFailed", status: 401 });
    expect(http.sent).toHaveLength(2);
  });

  test("an answer that is not a token fails with TokenRequestFailed", async () => {
    const http = mockClient(() => Response.json({ token: "x" }));
    const exit = await Effect.runPromiseExit(resolve.pipe(Effect.provide(jwtLayer(http))));
    expect(failureOf(exit)?._tag).toBe("TokenRequestFailed");
  });

  test("an empty projectId fails the layer with ConfigError", async () => {
    const http = mockClient(() => Response.json({}));
    const exit = await Effect.runPromiseExit(
      resolve.pipe(
        Effect.provide(
          Credentials.fromJwt({ jwtToken: Redacted.make("j"), projectId: " " }).pipe(
            Layer.provide(http.layer),
          ),
        ),
      ),
    );
    expect(failureOf(exit)?._tag).toBe("ConfigError");
    expect(http.sent).toHaveLength(0);
  });
});

describe("withSandbox", () => {
  const outer = Credentials.fromApiKey({ apiKey: Redacted.make("outer") });

  test("scopes the outer credentials to the sandbox, its toolbox URL and token", async () => {
    const creds = await Effect.runPromise(
      resolve.pipe(
        Effect.provide(
          Credentials.withSandbox({
            sandboxId: "s1",
            toolboxProxyUrl: "https://proxy.test/toolbox/",
            sandboxToken: Redacted.make("sandbox"),
          }).pipe(Layer.provide(outer)),
        ),
      ),
    );
    expect(creds.sandboxId).toBe("s1");
    expect(creds.toolboxBaseUrl).toBe("https://proxy.test/toolbox");
    expect(Redacted.value(creds.token)).toBe("sandbox");
    expect(creds.isSandboxToken).toBe(true);
    expect(creds.apiBaseUrl).toBe("https://api.daytona.com");
  });

  test("keeps the outer token without a sandbox token", async () => {
    const creds = await Effect.runPromise(
      resolve.pipe(
        Effect.provide(Credentials.withSandbox({ sandboxId: "s1" }).pipe(Layer.provide(outer))),
      ),
    );
    expect(Redacted.value(creds.token)).toBe("outer");
    expect(creds.isSandboxToken).toBeUndefined();
    expect(creds.toolboxBaseUrl).toBe("https://api.daytona.com/toolbox");
  });

  test("an invalid scope fails the layer with ConfigError", async () => {
    for (const scope of [
      { sandboxId: "a/b" },
      { sandboxId: ".." },
      { sandboxId: "\ud800" },
      { sandboxId: "s1", toolboxProxyUrl: "proxy" },
      { sandboxId: "s1", sandboxToken: Redacted.make("") },
    ]) {
      const exit = await Effect.runPromiseExit(
        resolve.pipe(Effect.provide(Credentials.withSandbox(scope).pipe(Layer.provide(outer)))),
      );
      expect(failureOf(exit)?._tag).toBe("ConfigError");
    }
  });
});

describe("x-daytona-region", () => {
  const created = {
    id: "sbx-eu",
    name: "s",
    status: "pending",
    toolbox_proxy_url: "https://proxy.test/toolbox",
  };

  const run = (input: Sandboxes.CreateSandboxRequest, region: string | undefined) => {
    const http = mockClient(() => Response.json(created, { status: 202 }));
    return Effect.runPromise(
      Sandboxes.createSandbox(input).pipe(
        Effect.provide(
          Layer.mergeAll(
            http.layer,
            noRetry,
            Layer.orDie(
              Credentials.fromApiKey({
                apiKey: Redacted.make("k"),
                apiBaseUrl: "https://api.test",
                ...(region !== undefined ? { region } : {}),
              }),
            ),
          ),
        ),
      ),
    ).then(() => http.sent[0]!.headers["x-daytona-region"]);
  };

  test("the credentials' region applies when the call sets none", async () => {
    expect(await run({}, "eu")).toBe("eu");
  });

  test("the call's region wins over the credentials'", async () => {
    expect(await run({ region: "us" }, "eu")).toBe("us");
  });

  test("no region anywhere sends no header", async () => {
    expect(await run({}, undefined)).toBeUndefined();
  });

  test("the call's region_id wins over the credentials' region", async () => {
    expect(await run({ region_id: "eu" }, "us")).toBe("eu");
    expect(await run({ region_id: " eu " }, undefined)).toBe("eu");
    // The header member still wins over region_id.
    expect(await run({ region_id: "eu", region: "us" }, undefined)).toBe("us");
  });

  test("a region_id that is blank or local, or a local region, sends no header", async () => {
    expect(await run({ region_id: "local" }, "us")).toBeUndefined();
    expect(await run({ region_id: "  " }, "us")).toBeUndefined();
    expect(await run({}, "LOCAL")).toBeUndefined();
  });
});

const sandboxesLayer = (http: ReturnType<typeof mockClient>) =>
  Layer.mergeAll(
    http.layer,
    noRetry,
    Layer.orDie(
      Credentials.fromApiKey({ apiKey: Redacted.make("k"), apiBaseUrl: "https://api.test" }),
    ),
  );

describe("text/plain logs", () => {
  test("the logs are the body verbatim, even when it reads as JSON", async () => {
    for (const body of ["123", "true", "{}", "null", "", "line 1\nline 2\n"]) {
      const http = mockClient(
        () => new Response(body, { status: 200, headers: { "content-type": "text/plain" } }),
      );
      const [logs, consoleLogs] = await Effect.runPromise(
        Effect.all([
          Sandboxes.getSandboxLogs({ sandbox_id: "s1" }),
          Sandboxes.getSandboxConsoleLogs({ sandbox_id: "s1" }),
        ]).pipe(Effect.provide(sandboxesLayer(http))),
      );
      expect(logs).toBe(body);
      expect(consoleLogs).toBe(body);
    }
  });

  test("a failed logs read still fails with its typed error", async () => {
    const http = mockClient(() =>
      Response.json({ code: "SANDBOX_NOT_FOUND", message: "no such sandbox" }, { status: 404 }),
    );
    const exit = await Effect.runPromiseExit(
      Sandboxes.getSandboxLogs({ sandbox_id: "s1" }).pipe(Effect.provide(sandboxesLayer(http))),
    );
    expect(failureOf(exit)).toMatchObject({ message: "no such sandbox" });
  });
});

describe("ETag", () => {
  const policy = {
    applied: null,
    applied_revision: null,
    applied_start_id: null,
    desired: null,
    desired_revision: 1,
    status: "applied",
    error: null,
  };
  const secrets = {
    applied_revision: 1,
    bindings: [],
    capture_status: "ready",
    capture_unresolved_count: 0,
    desired_revision: 1,
    error: null,
    secrets: [],
    status: "applied",
  };

  test("the network policy and secrets reads carry the ETag the next update needs", async () => {
    const http = mockClient(({ url }) =>
      Response.json(url.pathname.endsWith("/network-policy") ? policy : secrets, {
        headers: { ETag: '"rev-7"' },
      }),
    );
    const [readPolicy, readSecrets] = await Effect.runPromise(
      Effect.all([
        Sandboxes.getSandboxNetworkPolicy({ sandbox_id: "s1" }),
        Sandboxes.getSandboxSecrets({ sandbox_id: "s1" }),
      ]).pipe(Effect.provide(sandboxesLayer(http))),
    );
    expect(readPolicy.eTag).toBe('"rev-7"');
    expect(readSecrets.eTag).toBe('"rev-7"');
  });

  test("an update sends If-Match and reads the new ETag", async () => {
    const http = mockClient(() =>
      Response.json(
        { ...secrets, desired_revision: 2 },
        { status: 202, headers: { ETag: '"rev-8"' } },
      ),
    );
    const updated = await Effect.runPromise(
      Sandboxes.setSandboxSecrets({ sandbox_id: "s1", ifMatch: '"rev-7"', secrets: [] }).pipe(
        Effect.provide(sandboxesLayer(http)),
      ),
    );
    expect(http.sent[0]?.headers["if-match"]).toBe('"rev-7"');
    expect(updated.eTag).toBe('"rev-8"');
    // The header member is not sent in the body.
    const body = http.sent[0]!.request.body;
    expect(body._tag === "Uint8Array" && JSON.parse(new TextDecoder().decode(body.body))).toEqual({
      secrets: [],
    });
  });
});
