# @distilled.cloud/motherduck

Effect-native MotherDuck SDK, in two modules:

- the **REST admin API** (service accounts, access tokens, Duckling sizes, Dive embed sessions), generated from [MotherDuck's OpenAPI spec](https://api.motherduck.com/docs/specs) and exported on the package root;
- the **remote MCP server's tools** (SQL, Dives, Flights, Guides and their grants), exported from `@distilled.cloud/motherduck/mcp`. MotherDuck has no REST API for these. The operations are generated from the server's `tools/list`, which declares each tool's input and no result schema. A result's type is read from the "Output schema" on the tool's [documentation page](https://motherduck.com/docs/sql-reference/mcp/), mirrored with the tool list; patches add what live responses show beyond it, and the results of the seven tools the docs leave out. Every member is optional.

## Installation

```bash
npm install @distilled.cloud/motherduck effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as MotherDuck from "@distilled.cloud/motherduck";
import * as Mcp from "@distilled.cloud/motherduck/mcp";

const program = Effect.gen(function* () {
  // REST: a service account and a token for it.
  const account = yield* MotherDuck.createServiceAccount({ username: "reporting" });
  const token = yield* MotherDuck.createToken({
    username: account.username,
    name: "reporting",
    token_type: "read_write",
  });

  // MCP: run SQL, and keep a note about the data for agents.
  const result = yield* Mcp.query({
    database: "my_db",
    sql: "select 42 as answer",
  });
  yield* Mcp.createGuide({
    title: "Revenue",
    content: "# Revenue\n\nNet of refunds, in USD.",
    topic: "finance",
  });

  return { tokenId: token.id, rows: result.rows };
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

Each tool is one operation, named after the tool in camelCase: `save_dive` is `Mcp.saveDive`, `read_dive` is `Mcp.readDive`, `query_rw` is `Mcp.queryRw`. `McpProtocol` sends a call as a JSON-RPC `tools/call` to `<origin>/mcp` and reads the tool's structured result back. The server is stateless, so there is no session to open.

| Kind | Operations |
| --- | --- |
| SQL and catalog | `query`, `queryRw`, `listDatabases`, `listShares`, `listTables`, `listViews`, `listColumns`, `listMacros`, `searchCatalog`, `getConnectionInfo`, `getShortLivedToken`, `getQueryGuide`, `askDocsQuestion` |
| Dives | `deleteDive`, `diveQuery`, `editDiveContent`, `getDiveGuide`, `listDives`, `logDiveViewerEvent`, `mintDiveStateReference`, `readDive`, `saveDive`, `shareDiveData`, `updateDive`, `viewDive` |
| Flights | `cancelFlightRun`, `createFlight`, `deleteFlight`, `editFlightSource`, `getFlight`, `getFlightGuide`, `getFlightLogs`, `getFlightRun`, `getFlightVizGuide`, `listFlightRuns`, `listFlightVersions`, `listFlights`, `runFlight`, `updateFlight`, `viewFlightRun` |
| Guides | `createGuide`, `deleteGuide`, `editGuideContent`, `getGuide`, `listGuides`, `setGuideAccess`, `updateGuide`, `updateGuideMetadata` |
| Access | `grantAccess`, `revokeAccess` |

### Typed errors

A failed tool has no status of its own, so each failure is typed by its message (`patches/mcp/`). A missing object, a name that is taken and a SQL failure are separate tags:

```ts
const dive = yield* Mcp.readDive({ id }).pipe(
  Effect.catchTag("DiveNotFound", () => Effect.succeed(undefined)),
);

const rows = yield* Mcp.queryRw({ database: "my_db", sql }).pipe(
  Effect.catchTag("QueryFailed", (e) => Effect.fail(new MigrationFailed({ reason: e.message }))),
);
```

`DiveNotFound`, `FlightNotFound` and `GuideNotFound` also cover an object the caller may not see or change: MotherDuck reports both the same way. An argument the server rejects before running the tool (a malformed UUID, a missing field) is `BadRequest`.

### SQL limits

MotherDuck [documents](https://motherduck.com/docs/sql-reference/mcp/core/query) that `query` and `queryRw` return at most 2,048 rows and 50,000 characters, truncating beyond that, and stop a query after 55 seconds (`QueryTimedOut`).

## Pagination

`listUsers` follows `next_page_token`:

```ts
const users = yield* Stream.runCollect(MotherDuck.listUsers.items({ is_service_account: true }));
```

The MCP list tools take `limit` / `offset` and are not paginated operations.

## Spec source

The REST module is generated from the spec mirrored at `specs/spec-mirror-motherduck`. The MCP module is generated from the server's `tools/list` (`mcp-tools.json`) and, for results, MotherDuck's tool reference (`mcp-docs.md`), both mirrored beside it. Corrections to either are RFC 6902 patches in `patches/motherduck/` and `patches/mcp/`. From the repository root, `pnpm generate motherduck` converts, generates and formats both.
