# @distilled.cloud/confluence

Effect-native [Confluence Cloud](https://www.atlassian.com/software/confluence) SDK, generated from
Atlassian's [OpenAPI description](https://dac-static.atlassian.com/cloud/confluence/openapi-v2.v3.json)
of the [Confluence Cloud REST API v2](https://developer.atlassian.com/cloud/confluence/rest/v2/intro/).

## Installation

```bash
npm install @distilled.cloud/confluence effect
```

## Quick start

Keep a status line at the top of a documentation page: find the space by key, find the page by
title, then write a new version of its body.

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Confluence from "@distilled.cloud/confluence";

const program = Effect.gen(function* () {
  const spaces = yield* Confluence.getSpaces({ keys: ["DOCS"] });
  const space = spaces.results?.[0];
  if (space?.id === undefined) return yield* Effect.fail(new Error("no DOCS space"));

  // `.items` follows the `_links.next` cursor across pages.
  const [found] = yield* Confluence.getPagesInSpace
    .items({ id: Number(space.id), title: "Release notes" })
    .pipe(Stream.take(1), Stream.runCollect);
  if (found?.id === undefined) return yield* Effect.fail(new Error("no Release notes page"));

  const page = yield* Confluence.getPage({ id: Number(found.id), body_format: "storage" });
  const status = `<p>Checked by the release agent on ${new Date().toISOString()}</p>`;

  return yield* Confluence.updatePage({
    id: Number(found.id),
    status: "current",
    title: page.title ?? "Release notes",
    body: { representation: "storage", value: status + (page.body?.storage?.value ?? "") },
    version: { number: (page.version?.number ?? 0) + 1, message: "status line" },
  });
});

const Live = Confluence.CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

program.pipe(Effect.provide(Live), Effect.runPromise).then((page) => console.log(page.version));
```

## Auth

Confluence Cloud takes the same three kinds of Atlassian credential as `@distilled.cloud/jira`, and
calls go to one of two base URLs. The SDK adds `/wiki/api/v2` to the base URL.

- An **API token** is sent as HTTP Basic with your Atlassian account email as the username
  ([docs](https://developer.atlassian.com/cloud/confluence/basic-auth-for-rest-apis/)). Set
  `CONFLUENCE_EMAIL` and `CONFLUENCE_API_TOKEN`, or use
  `Confluence.fromApiToken({ email, apiToken: Redacted.make(token), baseUrl: "https://acme.atlassian.net" })`.
- An **OAuth 2.0 (3LO) access token** is sent as `Authorization: Bearer <token>`
  ([docs](https://developer.atlassian.com/cloud/confluence/oauth-2-3lo-apps/)). Set
  `CONFLUENCE_ACCESS_TOKEN`, or use
  `Confluence.fromAccessToken({ accessToken: Redacted.make(token), cloudId })`.
- An **OAuth 2.0 (3LO) refresh token** (your app asked for the `offline_access` scope) is exchanged
  at `https://auth.atlassian.com/oauth/token` on first use and again before each access token
  expires. Set `CONFLUENCE_CLIENT_ID`, `CONFLUENCE_CLIENT_SECRET` and `CONFLUENCE_REFRESH_TOKEN`, or
  use `Confluence.fromRefreshToken({ clientId, clientSecret, refreshToken, cloudId, onRefresh })`.
  Atlassian rotates refresh tokens: each exchange returns a new one and disables the old one, so
  store the one `onRefresh` gives you. `CredentialsFromEnv` keeps it in memory only.

The base URL is the site URL (`CONFLUENCE_BASE_URL`, `baseUrl: "https://acme.atlassian.net"`) for an
unscoped API token, or the API gateway `https://api.atlassian.com/ex/confluence/<cloudId>`
(`CONFLUENCE_CLOUD_ID`, `cloudId`) for OAuth tokens and scoped API tokens. Find a site's cloud ID
with `GET https://api.atlassian.com/oauth/token/accessible-resources` and the access token, or at
`https://<site>.atlassian.net/_edge/tenant_info`.

`CredentialsFromEnv` uses `CONFLUENCE_ACCESS_TOKEN` first, then `CONFLUENCE_EMAIL` +
`CONFLUENCE_API_TOKEN`, then the refresh token. Every layer checks its configuration when it is
built and fails with `ConfigError`; a refresh token exchange that fails at run time fails the call
with `TokenRequestFailed`.

## Coverage

Every operation in the v2 spec that is not marked deprecated (259): spaces, space properties,
permissions and roles, pages, blog posts, comments (footer and inline), labels, attachments,
content properties, versions, likes, tasks, custom content, whiteboards, databases, Smart Links,
folders, the content tree (children, ancestors, descendants), classification levels, data
policies, users and Forge app properties.

CQL search and the other routes that only the Confluence REST API v1 has are in a different spec
and are not in this package.

Atlassian marks 19 of these operations experimental (`x-experimental: true`), for example
the database entry, data policy, Forge app property and space permission transition operations. They import from
`unstable/confluence`; the package root exports the other 240:

```ts
import * as ConfluenceUnstable from "@distilled.cloud/confluence/unstable/confluence";

const policy = yield* ConfluenceUnstable.getDataPolicyMetadata({});
```

## Pagination

List operations are plain calls (one page) and also expose streams that walk the pages as you
consume them. 81 lists page by `cursor`: 80 return the next cursor inside the `_links.next` URL, and
`listSpacePermissionCombinations` returns it as `cursor`.

```ts
const pages = Confluence.getPages.items({ limit: 250 }).pipe(Stream.runCollect);
```

## Errors

Each operation's declared statuses are typed errors (`BadRequest`, `NotFound`, `Conflict`, and the
shared `Unauthorized`, `Forbidden` ...). `code` on an unknown error is the first entry's `code`
from Confluence's `{ errors: [{ status, code, title, detail }] }` body, and `message` joins each
entry's `title` and `detail`. Throttling (429) and 5xx responses are retried by the default policy;
`Confluence.Retry.none` turns retries off.
