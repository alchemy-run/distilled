import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import { expect, test } from "vitest";
import { fromApiKey, validateCredentials } from "../src/credentials.ts";
import { getProjectByProjectId, createProject } from "../src/services/projects.ts";
import { createServiceToken } from "../src/services/service_tokens.ts";

const apiKey = Redacted.make("test");
const id = "00000000-0000-4000-8000-000000000001";
const get = getProjectByProjectId({ project_id: id }).pipe(Effect.asVoid);
const create = createProject({ name: "project" }).pipe(Effect.asVoid);
const token = createServiceToken({ name: "worker", service_account_id: id }).pipe(Effect.asVoid);

for (const [op, status, Message, tag] of [
  [create, 400, "Referenced project does not exist", "BadRequest"],
  [get, 403, "Project does not exist", "Forbidden"],
  [
    get,
    403,
    `Missing read access to project id ${id}, or the project does not exist`,
    "ResourceInaccessible",
  ],
  [get, 404, "Project does not exist", "NotFound"],
  [create, 403, "Feature not available on your current plan", "PaymentRequired"],
  [create, 402, "Upgrade required", "PaymentRequired"],
  [
    token,
    403,
    "Cannot create a service token. Use the Braintrust UI or a service token instead.",
    "ServiceTokenRequiresServiceToken",
  ],
] as const) {
  test(`${status} ${tag}`, async () => {
    const client = HttpClient.make((request) =>
      Effect.succeed(HttpClientResponse.fromWeb(request, Response.json({ Message }, { status }))),
    );
    const error = await Effect.runPromise(
      Effect.flip(op).pipe(
        Effect.provideService(HttpClient.HttpClient, client),
        Effect.provide(fromApiKey({ apiKey })),
      ),
    );
    expect(error._tag).toBe(tag);
  });
}

test("credentials require HTTPS outside loopback and reject blank keys", async () => {
  for (const config of [
    { apiKey, apiBaseUrl: "http://example.org" },
    { apiKey: Redacted.make(" ") },
  ]) {
    expect((await Effect.runPromise(Effect.flip(validateCredentials(config))))._tag).toBe(
      "ConfigError",
    );
  }
  expect(
    (await Effect.runPromise(validateCredentials({ apiKey, apiBaseUrl: "http://localhost:3000/" })))
      .apiBaseUrl,
  ).toBe("http://localhost:3000");
});
