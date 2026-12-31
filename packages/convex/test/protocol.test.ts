import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Redacted from "effect/Redacted";
import { expect, test } from "vitest";
import { Credentials, fromDeployment } from "../src/credentials.ts";
import * as Deployment from "../src/services/deployment.ts";
import * as Admin from "../src/unstable-services/admin.ts";
import * as Cli from "../src/unstable-services/cli.ts";

test("route public, management and deployment requests without forwarding credentials across APIs", async () => {
  const requests: Array<[string, string | undefined]> = [];
  const client = HttpClient.make((request) => {
    requests.push([new URL(request.url).host, request.headers.authorization]);
    return Effect.succeed(HttpClientResponse.fromWeb(request, Response.json({})));
  });
  const telemetry = Cli.reportSelfHostedEvent({ eventName: "test" });
  await Effect.runPromise(
    Effect.gen(function* () {
      yield* telemetry;
      yield* Effect.gen(function* () {
        yield* Cli.checkAuthorization({});
        yield* telemetry;
        yield* Cli.exchangeVercelToken({ authorization: Redacted.make("Bearer resource") });
        yield* Cli.getOpenIdConfiguration({});
        yield* Cli.getLocalBackendVersion({ convexClient: "test" });
      }).pipe(
        Effect.provideService(
          Credentials,
          Effect.succeed({
            apiBaseUrl: "https://management.test/v1",
            token: Redacted.make("team"),
          }),
        ),
      );
      yield* Effect.gen(function* () {
        yield* Admin.getIndexes({});
        yield* Admin.getInstanceName({});
      }).pipe(
        Effect.provide(
          fromDeployment({ url: "https://deployment.test", token: Redacted.make("key") }),
        ),
      );
    }).pipe(Effect.provideService(HttpClient.HttpClient, client)),
  );
  expect(requests).toEqual([
    ["api.convex.dev", undefined],
    ["management.test", "Bearer team"],
    ["management.test", undefined],
    ["management.test", "Bearer resource"],
    ["auth.convex.dev", undefined],
    ["version.convex.dev", undefined],
    ["deployment.test", "Convex key"],
    ["deployment.test", undefined],
  ]);
});

test("both deployment APIs preserve the server's diagnostic and response body", async () => {
  const body = { code: "InvalidAuthConfig", message: "Invalid JWKS URL in the auth config." };
  const client = HttpClient.make((request) =>
    Effect.succeed(HttpClientResponse.fromWeb(request, Response.json(body, { status: 400 }))),
  );
  const changes = [{ name: "ISSUER", value: null }];
  const errors = await Effect.runPromise(
    Effect.gen(function* () {
      const versioned = yield* Effect.flip(Deployment.patchEnvironmentVariables({ changes }));
      const admin = yield* Effect.flip(Admin.updateEnvironmentVariables({ changes }));
      return [versioned, admin];
    }).pipe(
      Effect.provideService(HttpClient.HttpClient, client),
      Effect.provide(
        fromDeployment({ url: "https://deployment.test", token: Redacted.make("key") }),
      ),
    ),
  );
  for (const error of errors) {
    expect(error).toMatchObject({ _tag: "BadRequest", message: body.message, body });
  }
});
