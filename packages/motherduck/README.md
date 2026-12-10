# @distilled.cloud/motherduck

Effect-native MotherDuck SDK, in two modules:

- the **REST admin API** (service accounts, access tokens, Duckling sizes, Dive embed sessions), generated from [MotherDuck's OpenAPI spec](https://api.motherduck.com/docs/specs) and exported on the package root;
- the **remote MCP server's tools** (SQL, Dives, Flights, Guides and their grants), exported as `Mcp` and as `@distilled.cloud/motherduck/mcp`. MotherDuck has no REST API for these; the server publishes each tool's input schema, and the result types are written from observed results.

## Installation

```bash
npm install @distilled.cloud/motherduck effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as MotherDuck from "@distilled.cloud/motherduck";

const program = Effect.gen(function* () {
  // REST: a service account and a token for it.
  const account = yield* MotherDuck.createServiceAccount({ username: "reporting" });
  const token = yield* MotherDuck.createToken({
    username: account.username,
    name: "reporting",
    token_type: "read_write",
  });

  // MCP: run SQL, and keep a note about the data for agents.
  const result = yield* MotherDuck.Mcp.query({
    database: "my_db",
    sql: "select 42 as answer",
  });
  const { guide } = yield* MotherDuck.Mcp.createGuide({
    title: "Revenue",
    content: "# Revenue\n\nNet of refunds, in USD.",
    topic: "finance",
  });

  return { tokenId: token.id, rows: result.rows, guideId: guide.id };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, MotherDuck.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

`token.token` is `Redacted`: read it with `Redacted.value` where it is used.

## Auth

`MOTHERDUCK_TOKEN` as `Authorization: Bearer`, for both modules. Optional `MOTHERDUCK_API_URL` (default `https://api.motherduck.com`). `CredentialsFromEnv` reads them once, when the layer is built; `fromApiKey({ token, apiUrl? })` takes a `Redacted` token directly.

Create a token under Settings → Access Tokens. Managing service accounts and their tokens needs an organization Admin's token. A service account's own token works too, for both modules: over MCP it sees and owns its own Dives, Flights, Guides and databases, not the organization's.

```ts
const asServiceAccount = Layer.mergeAll(
  FetchHttpClient.layer,
  MotherDuck.fromApiKey({ token: serviceAccountToken }),
);
```

## The MCP module

Each tool is one operation, named verbNoun: `save_dive` is `Mcp.createDive`, `read_dive` is `Mcp.readDive`, `query_rw` is `Mcp.queryRw`. `McpProtocol` sends a call as a JSON-RPC `tools/call` to `<origin>/mcp` and reads the tool's structured result back. The server is stateless, so there is no session to open.

| Kind    | Operations                                                                                                                                                             |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SQL     | `query`, `queryRw`, `listDatabases`, `listShares`, `getConnectionInfo`                                                                                                 |
| Dives   | `createDive`, `readDive`, `updateDive`, `editDiveContent`, `listDives`, `deleteDive`, `shareDiveData`                                                                  |
| Flights | `createFlight`, `getFlight`, `updateFlight`, `listFlights`, `deleteFlight`, `listFlightVersions`, `runFlight`, `listFlightRuns`, `getFlightRun`, `cancelFlightRun`, `getFlightLogs` |
| Guides  | `createGuide`, `getGuide`, `updateGuide`, `updateGuideMetadata`, `setGuideAccess`, `listGuides`, `deleteGuide`                                                         |
| Access  | `grantAccess`, `revokeAccess`                                                                                                                                          |

### Typed errors

A failed tool has no status of its own, so each failure is typed by its message (`patches/mcp/`). A missing object, a name that is taken and a SQL failure are separate tags:

```ts
const dive = yield* MotherDuck.Mcp.readDive({ id }).pipe(
  Effect.catchTag("DiveNotFound", () => Effect.succeed(undefined)),
);

const rows = yield* MotherDuck.Mcp.queryRw({ database: "my_db", sql }).pipe(
  Effect.catchTag("QueryFailed", (e) => Effect.fail(new MigrationFailed({ reason: e.message }))),
);
```

`DiveNotFound`, `FlightNotFound` and `GuideNotFound` also cover an object the caller may not see or change: MotherDuck reports both the same way. An argument the server rejects before running the tool (a malformed UUID, a missing field) is `BadRequest`.

### Reading a whole source

`readDive`, `getFlight` and `getGuide` return at most 100,000 characters of a source. The read window (`dive.content_read`, `flight.version_info.source_read`, `content_read`) says whether there is more:

```ts
const readAll = (id: string) =>
  Effect.gen(function* () {
    let content = "";
    let offset: number | undefined = 0;
    while (offset !== undefined) {
      const { dive } = yield* MotherDuck.Mcp.readDive({ id, content_offset: offset });
      content += dive.content;
      offset = dive.content_read?.truncated ? dive.content_read.next_content_offset : undefined;
    }
    return content;
  });
```

### SQL limits

`query` and `queryRw` return at most 2,000 rows and 50 KB of rows (`truncated: true` with a `warning` when rows were dropped), and stop a query after 55 seconds (`QueryTimedOut`). `queryRw` runs several `;`-separated statements in order and returns the last one's rows. BIGINT, HUGEINT and DECIMAL values arrive as strings.

## Pagination

`listUsers` follows `next_page_token`:

```ts
const users = yield* Stream.runCollect(MotherDuck.listUsers.items({ is_service_account: true }));
```

The MCP list tools take `limit` / `offset` and are not paginated operations.

## Spec source

The REST module is generated from the spec mirrored at `specs/spec-mirror-motherduck`. The MCP module is generated from `manual-specs/mcp.openapi.json`, a model transcribed from the server's `tools/list`. Corrections to either are RFC 6902 patches in `patches/motherduck/` and `patches/mcp/`. From the repository root, `pnpm generate motherduck` converts, generates and formats both.
