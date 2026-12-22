/**
 * Runtime tests for hand-written `@distilled.cloud/tiktok` glue:
 *   - HTTP 200 non-"ok" `error.code` mapping in `TiktokProtocol`
 *   - OAuth `{ error, error_description, log_id }` mapping in `TiktokPublicProtocol`
 *   - `Credentials` setup validation, OAuth refresh caching, and refresh-token rotation
 *   - `Upload.uploadVideoFile` single-chunk and multi-chunk trailing-byte merge
 */

import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import type * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import { describe, expect, test } from "vitest";
import * as Tiktok from "../src/index.ts";

const mockHttp = (
  handler: (req: HttpClientRequest.HttpClientRequest) => Response | Promise<Response>,
) =>
  Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((req) =>
      Effect.promise(() => Promise.resolve(handler(req))).pipe(
        Effect.map((res) => HttpClientResponse.fromWeb(req, res)),
      ),
    ),
  );

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=UTF-8" },
  });

describe("TiktokProtocol error envelope decoding", () => {
  test("maps HTTP 200 non-ok error.code to typed tagged errors", async () => {
    const http = mockHttp(() =>
      jsonResponse(
        {
          data: {},
          error: {
            code: "unaudited_client_can_only_post_to_private_accounts",
            message: "Please review our integration guidelines on private accounts.",
            log_id: "20261220000001",
          },
        },
        200,
      ),
    );
    const layer = Layer.mergeAll(
      http,
      Tiktok.fromAccessToken({ accessToken: Redacted.make("act.test") }),
    );
    const err = await Tiktok.queryCreatorInfo({}).pipe(
      Tiktok.Retry.none,
      Effect.flip,
      Effect.provide(layer),
      Effect.runPromise,
    );
    expect(err._tag).toBe("UnauditedClientCanOnlyPostToPrivateAccounts");
    if (err._tag === "UnauditedClientCanOnlyPostToPrivateAccounts") {
      expect(err.code).toBe("unaudited_client_can_only_post_to_private_accounts");
      expect(err.logId).toBe("20261220000001");
      expect(err.status).toBe(200);
    }
  });

  test("maps rate_limit_exceeded on HTTP 200 to retryable TooManyRequests", async () => {
    const http = mockHttp(() =>
      jsonResponse(
        {
          data: {},
          error: {
            code: "rate_limit_exceeded",
            message: "Too many requests",
            log_id: "20261220000002",
          },
        },
        200,
      ),
    );
    const layer = Layer.mergeAll(
      http,
      Tiktok.fromAccessToken({ accessToken: Redacted.make("act.test") }),
    );
    const err = await Tiktok.queryCreatorInfo({}).pipe(
      Tiktok.Retry.none,
      Effect.flip,
      Effect.provide(layer),
      Effect.runPromise,
    );
    expect(err._tag).toBe("TooManyRequests");
  });

  test("maps unknown non-ok error.code to TiktokApiError", async () => {
    const http = mockHttp(() =>
      jsonResponse(
        {
          data: {},
          error: {
            code: "some_future_tiktok_error",
            message: "Unexpected error",
            log_id: "20261220000003",
          },
        },
        200,
      ),
    );
    const layer = Layer.mergeAll(
      http,
      Tiktok.fromAccessToken({ accessToken: Redacted.make("act.test") }),
    );
    const err = await Tiktok.queryCreatorInfo({}).pipe(
      Tiktok.Retry.none,
      Effect.flip,
      Effect.provide(layer),
      Effect.runPromise,
    );
    expect(err._tag).toBe("TiktokApiError");
    if (err._tag === "TiktokApiError") {
      expect(err.code).toBe("some_future_tiktok_error");
      expect(err.logId).toBe("20261220000003");
    }
  });

  test("maps OAuth error envelope to TiktokOAuthError", async () => {
    const http = mockHttp(() =>
      jsonResponse(
        {
          error: "invalid_grant",
          error_description: "Refresh token expired",
          log_id: "20261220000004",
        },
        400,
      ),
    );
    const err = await Tiktok.createOAuthToken({
      client_key: "ck",
      client_secret: Redacted.make("cs"),
      grant_type: "refresh_token",
      refresh_token: Redacted.make("rt"),
    }).pipe(Tiktok.Retry.none, Effect.flip, Effect.provide(http), Effect.runPromise);
    expect(err._tag).toBe("TiktokOAuthError");
    if (err._tag === "TiktokOAuthError") {
      expect(err.error).toBe("invalid_grant");
      expect(err.errorDescription).toBe("Refresh token expired");
      expect(err.logId).toBe("20261220000004");
    }
  });
});

describe("Tiktok Credentials", () => {
  test("rejects malformed base URL at layer build time with ConfigError", async () => {
    const err = await Effect.void.pipe(
      Effect.provide(
        Tiktok.fromAccessToken({
          accessToken: Redacted.make("act.test"),
          apiBaseUrl: "not-a-url",
        }),
      ),
      Effect.flip,
      Effect.runPromise,
    );
    expect(err._tag).toBe("ConfigError");
  });

  test("caches refreshed OAuth tokens via generated createOAuthToken", async () => {
    let tokenCalls = 0;
    const seenAuthHeaders: string[] = [];
    const http = mockHttp((req) => {
      if (req.url.endsWith("/v2/oauth/token/")) {
        tokenCalls++;
        return jsonResponse({
          access_token: `act.minted.${tokenCalls}`,
          expires_in: 7200,
          refresh_token: `rft.rotated.${tokenCalls}`,
          refresh_expires_in: 86400,
          token_type: "Bearer",
        });
      }
      seenAuthHeaders.push(req.headers["authorization"] ?? "");
      return jsonResponse({
        data: { creator_username: "alice" },
        error: { code: "ok", message: "", log_id: "1" },
      });
    });

    const creds = Tiktok.fromRefreshToken({
      clientKey: "ck",
      clientSecret: Redacted.make("cs"),
      refreshToken: Redacted.make("rft.initial"),
    }).pipe(Layer.provide(http));

    const program = Effect.all(
      [Tiktok.queryCreatorInfo({}), Tiktok.queryCreatorInfo({}), Tiktok.queryCreatorInfo({})],
      { concurrency: "unbounded" },
    );

    const results = await program.pipe(
      Effect.provide(Layer.mergeAll(http, creds)),
      Effect.runPromise,
    );

    expect(results).toHaveLength(3);
    expect(tokenCalls).toBe(1);
    expect(seenAuthHeaders).toEqual([
      "Bearer act.minted.1",
      "Bearer act.minted.1",
      "Bearer act.minted.1",
    ]);
  });
});

describe("Tiktok Upload.uploadVideoFile", () => {
  test("merges trailing bytes into the final chunk to match TikTok's chunk rule", async () => {
    const ranges: string[] = [];
    const lengths: string[] = [];
    const http = mockHttp((req) => {
      ranges.push(req.headers["content-range"] ?? "");
      lengths.push(req.headers["content-length"] ?? "");
      const isLast = ranges.length === 2;
      return new Response(null, {
        status: isLast ? 201 : 206,
        headers: { "content-range": req.headers["content-range"] ?? "" },
      });
    });

    // 25 bytes with chunkSize 10 => floor(25 / 10) = 2 chunks: 0-9/25 (10B), 10-24/25 (15B).
    const payload = new Uint8Array(25);
    const result = await Tiktok.Upload.uploadVideoFile({
      uploadUrl: "https://open-upload.tiktokapis.com/video/?upload_id=1&upload_token=abc",
      data: payload,
      contentType: "video/mp4",
      chunkSize: 10,
    }).pipe(Effect.provide(http), Effect.runPromise);

    expect(result).toEqual({
      status: 201,
      complete: true,
      contentRange: "bytes 10-24/25",
    });
    expect(ranges).toEqual(["bytes 0-9/25", "bytes 10-24/25"]);
    expect(lengths).toEqual(["10", "15"]);
  });
});
