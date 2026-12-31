# @distilled.cloud/mcp-registry

Effect-native Official MCP Registry SDK, generated from https://registry.modelcontextprotocol.io/openapi.yaml.

## Installation

```bash
npm install @distilled.cloud/mcp-registry effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as McpRegistry from "@distilled.cloud/mcp-registry";

const program = Effect.gen(function* () {
  const page = yield* McpRegistry.listServers({ limit: 5, version: "latest" });
  const first = page.servers?.[0];
  if (!first) return null;
  return yield* McpRegistry.getServerVersion({
    serverName: first.server.name,
    version: first.server.version,
  });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, McpRegistry.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `MCP_REGISTRY_TOKEN` (optional) — sent as `Authorization: Bearer`. Omit it (or use `McpRegistry.anonymous()`) for public discovery (`listServers`, `getServerVersions`, `getServerVersion`, `getHealth`, `ping`, `getVersion`), validation (`validateServer` without `online: true`), and token exchange (`exchangeGithubOidcToken`, `exchangeGithubToken`, `exchangeDnsToken`, `exchangeHttpToken`, `exchangeOidcToken`). Set it (or pass `McpRegistry.fromToken(Redacted.make(jwt))`) for authenticated write operations (`publishServer`, `editServer`, `updateServerStatus`, `updateServerAllVersionsStatus`), `validateServer({ online: true, ... })` and the registry admin operations (such as `blockNamespace` and `listSweepFindings`).
- `MCP_REGISTRY_API_BASE_URL` (optional) — override the default `https://registry.modelcontextprotocol.io` origin (useful for self-hosted or sub-registries).

### Exchanging a GitHub Actions OIDC token

Authenticated write endpoints expect a short-lived Registry JWT obtained from one of the `/v0.1/auth/*` exchange endpoints:

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as McpRegistry from "@distilled.cloud/mcp-registry";

const publishWithOidc = (githubOidcJwt: Redacted.Redacted<string>) =>
  Effect.gen(function* () {
    const { registry_token } = yield* McpRegistry.exchangeGithubOidcToken({
      oidc_token: githubOidcJwt,
    });
    const token =
      typeof registry_token === "string" ? Redacted.make(registry_token) : registry_token;

    return yield* McpRegistry.publishServer({
      _schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
      name: "io.github.example/my-mcp-server",
      description: "Example MCP server",
      version: "1.0.0",
    }).pipe(Effect.provide(McpRegistry.fromToken(token)));
  });

publishWithOidc(Redacted.make(process.env.GITHUB_OIDC_TOKEN ?? "")).pipe(
  Effect.provide(Layer.mergeAll(FetchHttpClient.layer, McpRegistry.anonymous())),
  Effect.runPromise,
);
```

## Pagination

`listServers` and `getServerVersions` (and legacy `listServersV0` and `getServerVersionsV0`) support cursor pagination via `metadata.nextCursor` using `.pages(...)` and `.items(...)`:

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as McpRegistry from "@distilled.cloud/mcp-registry";

const firstTen = McpRegistry.listServers
  .items({ limit: 5, version: "latest" })
  .pipe(
    Stream.take(10),
    Stream.runCollect,
    Effect.provide(Layer.mergeAll(FetchHttpClient.layer, McpRegistry.CredentialsFromEnv)),
  );
```
