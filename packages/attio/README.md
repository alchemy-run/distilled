# @distilled.cloud/attio

Effect-native [Attio](https://attio.com) CRM SDK, generated from Attio's
official OpenAPI 3.1 specification
([`https://api.attio.com/openapi/api`](https://api.attio.com/openapi/api),
documented at [docs.attio.com](https://docs.attio.com/rest-api/endpoint-reference/openapi)).

Every operation of the spec is exported from the package root (`108`
operations): objects, attributes, select options and statuses, records,
activities and activity records, lists and list entries, views, notes, tasks,
threads and comments, meetings, call recordings and transcripts, files,
emails, sequences, the workspace blocklist, workspace members, webhooks, SQL
queries and `getSelf` (the token's own identity).

## Installation

```bash
npm install @distilled.cloud/attio effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Attio from "@distilled.cloud/attio";

const program = Effect.gen(function* () {
  const { data } = yield* Attio.createRecord({
    object: "companies",
    data: { values: { domains: ["acme.com"] } },
  });
  return yield* Attio.getRecord({ object: "companies", record_id: data.id.record_id });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Attio.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Attio pairs a `PATCH` that appends multiselect values with a `PUT` that
overwrites them on the same route: `updateRecord` appends and
`replaceRecord` overwrites (the same for `updateActivityRecord` /
`replaceActivityRecord`, `updateListEntry` / `replaceListEntry` and
`updateMeeting` / `replaceMeeting`).

## Auth

- `ATTIO_API_KEY` (required) -- a workspace API key or an OAuth access
  token, sent as `Authorization: Bearer`. Or build the layer yourself with
  `Attio.fromApiKey({ apiKey: Redacted.make(key) })`.
- `ATTIO_API_BASE_URL` (optional) -- API origin, default
  `https://api.attio.com`.

## Notes

- List operations take `limit` / `offset` (in the query, or in the body for
  the `POST .../query` operations); the SDK does not page through them for
  you yet.
- `downloadFile` answers with a `302` redirect to a signed URL; the spec
  gives the response no body. Use `getFile` for a file's metadata.
