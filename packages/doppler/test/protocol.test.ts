import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Ref from "effect/Ref";
import { describe, expect, test } from "vitest";
import { authOidc, check, Credentials, fromApiKey, listProjects, Retry } from "../src/index.ts";

describe("Doppler protocol", () => {
  test("a custom layer checks configuration once and shares it across requests", async () => {
    const requests: Request[] = [];
    const reads = await Effect.runPromise(
      Effect.gen(function* () {
        const count = yield* Ref.make(0);
        const custom = Layer.effect(
          Credentials,
          Ref.update(count, (n) => n + 1).pipe(
            Effect.andThen(
              check({
                apiKey: Redacted.make("fixture"),
                apiBaseUrl: "https://doppler.invalid/custom/",
              }),
            ),
            Effect.map(Effect.succeed),
          ),
        );
        yield* Effect.gen(function* () {
          yield* listProjects({});
          yield* listProjects({});
        }).pipe(
          Retry.none,
          Effect.provide(custom),
          Effect.provide(FetchHttpClient.layer),
          Effect.provideService(FetchHttpClient.Fetch, (input, init) => {
            requests.push(new Request(input, init));
            return Promise.resolve(Response.json({ projects: [] }));
          }),
        );
        return yield* Ref.get(count);
      }),
    );
    expect(reads).toBe(1);
    expect(requests.map((request) => request.url)).toEqual([
      "https://doppler.invalid/custom/v3/projects",
      "https://doppler.invalid/custom/v3/projects",
    ]);
    expect(
      requests.every((request) => request.headers.get("authorization") === "Bearer fixture"),
    ).toBe(true);
  });

  test("uses the checked endpoint and decodes an authenticated error", async () => {
    const requests: Request[] = [];
    const error = await Effect.runPromise(
      listProjects({}).pipe(
        Retry.none,
        Effect.provide(
          fromApiKey({
            apiKey: Redacted.make("fixture"),
            apiBaseUrl: "https://doppler.invalid/prefix/",
          }),
        ),
        Effect.provide(FetchHttpClient.layer),
        Effect.provideService(FetchHttpClient.Fetch, (input, init) => {
          requests.push(new Request(input, init));
          return Promise.resolve(
            Response.json({ messages: ["fixture rejected"] }, { status: 401 }),
          );
        }),
        Effect.flip,
      ),
    );
    expect(requests).toHaveLength(1);
    expect(requests[0]!.url).toBe("https://doppler.invalid/prefix/v3/projects");
    expect(requests[0]!.headers.get("authorization")).toBe("Bearer fixture");
    expect(error).toMatchObject({ _tag: "Unauthorized", message: "fixture rejected" });
  });

  test.each([
    [{ messages: ["fixture identity rejected"] }, "fixture identity rejected"],
    [{ messages: [null, 7, "fixture identity rejected"] }, "fixture identity rejected"],
    [{ message: 7, messages: [null, "fixture fallback"] }, "fixture fallback"],
    [{ message: "fixture message", messages: ["fixture fallback"] }, "fixture message"],
    [{ messages: { message: "fixture" } }, "HTTP 401"],
    [null, "HTTP 401"],
  ])(
    "decodes anonymous authentication errors without resolving bearer credentials (%j)",
    async (body, message) => {
      const requests: Request[] = [];
      const error = await Effect.runPromise(
        authOidc({ identity: "fixture", token: Redacted.make("fixture") }).pipe(
          Retry.none,
          Effect.provide(FetchHttpClient.layer),
          Effect.provideService(FetchHttpClient.Fetch, (input, init) => {
            requests.push(new Request(input, init));
            return Promise.resolve(Response.json(body, { status: 401 }));
          }),
          Effect.flip,
        ),
      );
      expect(requests).toHaveLength(1);
      expect(requests[0]!.url).toBe("https://api.doppler.com/v3/auth/oidc");
      expect(requests[0]!.headers.has("authorization")).toBe(false);
      expect(error).toMatchObject({ _tag: "Unauthorized", message });
    },
  );

  test("fails an invalid configuration before sending a request", async () => {
    let requests = 0;
    const error = await Effect.runPromise(
      listProjects({}).pipe(
        Retry.none,
        Effect.provide(
          fromApiKey({ apiKey: Redacted.make("fixture"), apiBaseUrl: "https:fixture" }),
        ),
        Effect.provide(FetchHttpClient.layer),
        Effect.provideService(FetchHttpClient.Fetch, () => {
          requests++;
          return Promise.resolve(Response.json({ projects: [] }));
        }),
        Effect.flip,
      ),
    );
    expect(requests).toBe(0);
    expect(error).toMatchObject({ _tag: "ConfigError" });
  });
});
