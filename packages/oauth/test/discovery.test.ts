import { TelemetryDebug } from "@distilled.cloud/core/telemetry-debug";
import { TelemetryMetrics } from "@distilled.cloud/core/telemetry-metrics";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Tracer from "effect/Tracer";
import { describe, expect, test } from "vitest";
import {
  discover,
  discoverResource,
  protectedResourceUrls,
  validateMetadata,
  validateResourceMetadata,
  wellKnownUrls,
} from "../src/discovery.ts";
import * as Retry from "../src/retry.ts";

describe("RFC 8414 §3.1 well-known URL construction", () => {
  test("issuer with no path", async () => {
    const urls = await Effect.runPromise(wellKnownUrls("https://api.x.com"));
    expect(urls).toEqual([
      "https://api.x.com/.well-known/oauth-authorization-server",
      "https://api.x.com/.well-known/openid-configuration",
    ]);
  });

  test("issuer with path inserts .well-known before path, with OIDC path-append fallback", async () => {
    const urls = await Effect.runPromise(wellKnownUrls("https://auth.example.com/realms/main/"));
    expect(urls).toEqual([
      "https://auth.example.com/.well-known/oauth-authorization-server/realms/main",
      "https://auth.example.com/.well-known/openid-configuration/realms/main",
      "https://auth.example.com/realms/main/.well-known/openid-configuration",
    ]);
  });

  test("rejects query, fragment, or non-http(s) issuer", async () => {
    const withQuery = await Effect.runPromise(
      Effect.flip(wellKnownUrls("https://auth.example.com?foo=1")),
    );
    expect(withQuery._tag).toBe("InvalidInput");

    const nonHttp = await Effect.runPromise(Effect.flip(wellKnownUrls("ftp://auth.example.com")));
    expect(nonHttp._tag).toBe("InvalidInput");
  });
});

describe("RFC 8414 §3.3 metadata validation", () => {
  test("enforces exact issuer match by default and validates endpoint URLs", async () => {
    const mismatch = await Effect.runPromise(
      Effect.flip(
        validateMetadata("https://auth.example.com", {
          issuer: "https://auth.example.com/",
          token_endpoint: "https://auth.example.com/token",
        }),
      ),
    );
    expect(mismatch._tag).toBe("DiscoveryError");

    const relaxed = await Effect.runPromise(
      validateMetadata(
        "https://auth.example.com",
        {
          issuer: "https://auth.example.com/",
          token_endpoint: "https://auth.example.com/token",
        },
        false,
      ),
    );
    expect(relaxed.token_endpoint).toBe("https://auth.example.com/token");

    // Multi-tenant placeholder (e.g. Microsoft Entra `common` -> `{tenantid}`)
    const entra = await Effect.runPromise(
      validateMetadata(
        "https://login.microsoftonline.com/common/v2.0",
        {
          issuer: "https://login.microsoftonline.com/{tenantid}/v2.0",
          token_endpoint: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        },
        false,
      ),
    );
    expect(entra.token_endpoint).toBe("https://login.microsoftonline.com/common/oauth2/v2.0/token");

    // Different origin is always rejected even when strictIssuer is false.
    const crossOrigin = await Effect.runPromise(
      Effect.flip(
        validateMetadata(
          "https://login.microsoftonline.com/common/v2.0",
          {
            issuer: "https://evil.example.com/{tenantid}/v2.0",
            token_endpoint: "https://evil.example.com/token",
          },
          false,
        ),
      ),
    );
    expect(crossOrigin._tag).toBe("DiscoveryError");

    const badEndpoint = await Effect.runPromise(
      Effect.flip(
        validateMetadata("https://auth.example.com", {
          issuer: "https://auth.example.com",
          token_endpoint: "javascript:alert(1)",
        }),
      ),
    );
    expect(badEndpoint._tag).toBe("DiscoveryError");
  });
});

describe("discover() with fallback, retries, and telemetry", () => {
  test("falls back from 404 oauth-authorization-server to openid-configuration with probe spans in normal mode", async () => {
    const requested: string[] = [];
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const span = new Tracer.NativeSpan(options);
        spans.push(span);
        return span;
      },
    });
    const http = Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => {
          requested.push(request.url);
          if (request.url.endsWith("/.well-known/oauth-authorization-server")) {
            return HttpClientResponse.fromWeb(request, new Response("Not Found", { status: 404 }));
          }
          return HttpClientResponse.fromWeb(
            request,
            new Response(
              JSON.stringify({
                issuer: "https://idp.example.com",
                token_endpoint: "https://idp.example.com/oauth/token",
              }),
              { headers: { "content-type": "application/json" } },
            ),
          );
        }),
      ),
    );

    const metadata = await Effect.runPromise(
      discover({ issuer: "https://idp.example.com" }).pipe(
        Retry.none,
        Effect.provide(Layer.mergeAll(http, TelemetryMetrics.layer)),
        Effect.provideService(Tracer.Tracer, tracer),
      ),
    );

    expect(requested).toEqual([
      "https://idp.example.com/.well-known/oauth-authorization-server",
      "https://idp.example.com/.well-known/openid-configuration",
    ]);
    expect(metadata.token_endpoint).toBe("https://idp.example.com/oauth/token");
    // Default mode: outer CLIENT span + normal-mode probe child spans (no TelemetryDebug required).
    expect(spans.map((s) => s.name)).toEqual([
      "OAuth.Discover",
      "OAuth.Discover.Probe",
      "OAuth.Discover.Probe",
    ]);
    expect(spans[0]!.attributes.get("rpc.method")).toBe("OAuth/Discover");
    expect(spans[0]!.attributes.get("oauth.issuer")).toBe("https://idp.example.com");
    expect(Option.getOrUndefined(spans[1]!.parent)).toBe(spans[0]);
    expect(spans[1]!.attributes.get("url.template")).toBe(
      "/.well-known/oauth-authorization-server",
    );
    expect(spans[1]!.attributes.get("http.response.status_code")).toBe(404);
    expect(Option.getOrUndefined(spans[2]!.parent)).toBe(spans[0]);
    expect(spans[2]!.attributes.get("url.template")).toBe("/.well-known/openid-configuration");
    expect(spans[2]!.attributes.get("http.response.status_code")).toBe(200);

    const snapshot = await Effect.runPromise(Metric.snapshot);
    const hasDiscoverMetric = snapshot.some(
      (m) =>
        m.id === "rpc.client.call.duration" && m.attributes?.["rpc.method"] === "OAuth/Discover",
    );
    expect(hasDiscoverMetric).toBe(true);
  });

  test("TelemetryDebug.layer adds Attempt spans around probes under the parent span", async () => {
    const spans: Tracer.NativeSpan[] = [];
    const tracer = Tracer.make({
      span(options) {
        const span = new Tracer.NativeSpan(options);
        spans.push(span);
        return span;
      },
    });
    const http = Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() =>
          request.url.endsWith("/.well-known/oauth-authorization-server")
            ? HttpClientResponse.fromWeb(request, new Response("<html>404</html>", { status: 200 }))
            : HttpClientResponse.fromWeb(
                request,
                new Response(
                  JSON.stringify({
                    issuer: "https://debug.example.com",
                    token_endpoint: "https://debug.example.com/token",
                  }),
                  { headers: { "content-type": "application/json" } },
                ),
              ),
        ),
      ),
    );

    await Effect.runPromise(
      discover({ issuer: "https://debug.example.com" }).pipe(
        Retry.none,
        Effect.provide(Layer.mergeAll(http, TelemetryDebug.layer)),
        Effect.provideService(Tracer.Tracer, tracer),
      ),
    );

    const names = spans.map((s) => s.name);
    expect(names).toContain("OAuth.Discover");
    expect(names).toContain("Attempt");
    expect(names.filter((n) => n === "OAuth.Discover.Probe")).toHaveLength(2);
  });

  test("fails with DiscoveryError listing every candidate tried when none succeed", async () => {
    const http = Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() =>
          HttpClientResponse.fromWeb(request, new Response("Not Found", { status: 404 })),
        ),
      ),
    );
    const error = await Effect.runPromise(
      Effect.flip(
        discover({ issuer: "https://missing.example.com" }).pipe(Retry.none, Effect.provide(http)),
      ),
    );
    expect(error._tag).toBe("DiscoveryError");
    if (error._tag === "DiscoveryError") {
      expect(error.tried).toEqual([
        "https://missing.example.com/.well-known/oauth-authorization-server",
        "https://missing.example.com/.well-known/openid-configuration",
      ]);
    }
  });
});

describe("RFC 9728 Protected Resource Metadata discovery", () => {
  test("protectedResourceUrls inserts .well-known before path with root fallback", async () => {
    expect(await Effect.runPromise(protectedResourceUrls("https://api.example.com"))).toEqual([
      "https://api.example.com/.well-known/oauth-protected-resource",
    ]);
    expect(await Effect.runPromise(protectedResourceUrls("https://api.example.com/v2/"))).toEqual([
      "https://api.example.com/.well-known/oauth-protected-resource/v2",
      "https://api.example.com/.well-known/oauth-protected-resource",
    ]);
  });

  test("discoverResource validates resource identity and rejects mismatched MCP metadata", async () => {
    const mismatch = await Effect.runPromise(
      Effect.flip(
        validateResourceMetadata("https://api.example.com", {
          resource: "https://api.example.com/mcp",
          authorization_servers: ["https://mcp-auth.example.com"],
        }),
      ),
    );
    expect(mismatch._tag).toBe("DiscoveryError");

    const http = Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() =>
          request.url.endsWith("/oauth-protected-resource/v2")
            ? HttpClientResponse.fromWeb(request, new Response("Not Found", { status: 404 }))
            : HttpClientResponse.fromWeb(
                request,
                new Response(
                  JSON.stringify({
                    resource: "https://api.example.com/v2",
                    authorization_servers: ["https://auth.example.com"],
                    scopes_supported: ["read", "write"],
                  }),
                  { headers: { "content-type": "application/json" } },
                ),
              ),
        ),
      ),
    );

    const prm = await Effect.runPromise(
      discoverResource({ resource: "https://api.example.com/v2" }).pipe(
        Retry.none,
        Effect.provide(http),
      ),
    );
    expect(prm.authorization_servers).toEqual(["https://auth.example.com"]);
    expect(prm.scopes_supported).toEqual(["read", "write"]);
  });
});
