import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import * as Result from "effect/Result";
import { describe, expect, test } from "vitest";
import { credentials, storageCredentials } from "../src/credentials.ts";
import type { BunnyOpContext, BunnyStorageOpContext } from "../src/protocol.ts";
import * as Retry from "../src/retry.ts";
import { listNodesPlain } from "../src/services/containers.ts";
import { getAccessLists, getShieldZoneConfiguration } from "../src/services/shield.ts";
import { listFiles } from "../src/services/storage.ts";

/** Run `operation` against a fake HttpClient that answers `status` and `body`. */
const run = <A, E>(
  operation: Effect.Effect<A, E, BunnyOpContext | BunnyStorageOpContext>,
  status: number,
  body: unknown,
) => {
  const requests: Array<Request> = [];
  const http = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => {
        requests.push(Result.getOrThrow(HttpClientRequest.toWebResult(request)));
        return HttpClientResponse.fromWeb(
          request,
          new Response(JSON.stringify(body), {
            status,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    ),
  );
  const layers = Layer.mergeAll(
    http,
    credentials({ apiKey: Redacted.make("account-key") }),
    storageCredentials({ password: Redacted.make("zone-password") }),
  );
  const result = Effect.runPromise(
    Effect.result(operation).pipe(Retry.none, Effect.provide(layers)),
  );
  return { requests, result };
};

const failureOf = async <A, E>(result: Promise<Result.Result<A, E>>) =>
  Result.getOrThrow(Result.flip(await result)) as { _tag: string; message: string; code?: string };

const failed = (errorKey: string) => ({
  statusCode: 202,
  success: false,
  message: "Shield Zone not found or Unauthorized access.",
  errorKey,
});

describe("shield", () => {
  const read = getShieldZoneConfiguration({ shieldZoneId: 1 });

  test("a 202 that reports a failure fails with the operation's class for its errorKey", async () => {
    const error = await failureOf(
      run(read, 202, {
        data: null,
        error: failed("not_found_or_unauthorised_access.shieldzone"),
      }).result,
    );
    expect(error._tag).toBe("ShieldZoneNotFound");
    expect(error.message).toBe("Shield Zone not found or Unauthorized access.");
  });

  test("a failure no class names is UnknownBunnyError, with the errorKey as its code", async () => {
    const error = await failureOf(
      run(read, 202, { data: null, error: failed("something.new") }).result,
    );
    expect(error._tag).toBe("UnknownBunnyError");
    expect(error.code).toBe("something.new");
  });

  test("a 2xx with a null error is the payload", async () => {
    const body = { data: { shieldZoneId: 1 }, error: null };
    expect(Result.getOrThrow(await run(read, 200, body).result)).toEqual(body);
  });

  test("a 4xx failure's message is read from the nested error", async () => {
    const error = await failureOf(
      run(getAccessLists({ shieldZoneId: 1 }), 404, {
        error: { ...failed("invalid_shield_zone_id.access_lists"), statusCode: 404 },
      }).result,
    );
    expect(error._tag).toBe("ShieldZoneNotFound");
    expect(error.message).toBe("Shield Zone not found or Unauthorized access.");
  });
});

test("containers asks for JSON", async () => {
  const { requests, result } = run(listNodesPlain({}), 200, ["192.0.2.1"]);
  expect(Result.getOrThrow(await result)).toEqual(["192.0.2.1"]);
  expect(requests[0]!.headers.get("accept")).toBe("application/json");
  expect(requests[0]!.headers.get("accesskey")).toBe("account-key");
});

describe("storage", () => {
  test("the layer's region picks the host, and the main region is the bare host", async () => {
    const { requests, result } = run(listFiles({ storageZoneName: "zone" }), 200, []);
    await result;
    expect(new URL(requests[0]!.url).host).toBe("storage.bunnycdn.com");
    expect(requests[0]!.headers.get("accesskey")).toBe("zone-password");
  });

  test("a call's region wins over the layer's and is not sent", async () => {
    const { requests, result } = run(
      listFiles({ storageZoneName: "zone", path: "a/b", region: "NY" }),
      200,
      [],
    );
    await result;
    expect(requests[0]!.url).toBe("https://ny.storage.bunnycdn.com/zone/a/b/");
  });

  test("a region that is not a host label is refused", async () => {
    const error = await failureOf(
      run(listFiles({ storageZoneName: "zone", region: "evil.example/" }), 200, []).result,
    );
    expect(error._tag).toBe("InvalidInput");
  });
});
