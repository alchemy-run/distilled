# @distilled.cloud/ticketco

Effect-native [TicketCo](https://ticketco.events) SDK, generated from the
OpenAPI 3.0 documents of TicketCo's
[API reference](https://ticketco.events/docs/api/index.html). The reference
is one Swagger UI page that switches between one document per component;
the spec mirror saves every document the page lists.

Each component is its own module, imported from its own subpath (183
operations in 29 modules): `arenas_v2`, `authentications_v1`,
`authorizations_v1`, `bookings_v1`, `brandings_v1`, `configurations_v1`,
`core_v1`, `discounts_v1`, `distributions_v1`, `eligibility_v1`,
`events_v1`, `events_v2`, `gift_cards_v1`, `inventory_v1`, `inventory_v2`,
`loyalty_v1`, `offers_v1`, `public_v1`, `reservations_v1`, `search_v1`,
`season_passes_v1`, `sms_v1`, `subscriptions_v1`, `subscriptions_v2`,
`tickets_v1`, `tickets_v2`, `token_v1`, `users_v1` and `validators_v1`.

## Installation

```bash
npm install @distilled.cloud/ticketco effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as TicketCo from "@distilled.cloud/ticketco";
import * as EventsV2 from "@distilled.cloud/ticketco/events_v2";

const account_id = "<account uuid>";

const program = Effect.gen(function* () {
  const { data: events } = yield* EventsV2.listEvents({ account_id });
  const first = events[0];
  if (first === undefined) return undefined;
  const { data: event } = yield* EventsV2.getEvent({ account_id, event_id: first.id });
  return {
    title: event.attributes.title,
    remaining: event.attributes.remaining_tickets,
    url: event.links.event_url,
  };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, TicketCo.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Responses are TicketCo's JSON:API-style documents, `{ data, meta, links }`.

## Auth

Most operations need both of the security schemes the documents declare:

- `TICKETCO_API_KEY` (required): the API key, sent as `X-API-KEY`.
- `TICKETCO_ACCESS_TOKEN` (optional): a user's access token, sent as
  `Authorization: Bearer <token>` when set. A few operations take the API
  key alone (`users_v1`, `validators_v1`, `authentications_v1`).
- `TICKETCO_API_BASE_URL` (optional): API origin, default
  `https://api.ticketco.events`. Staging is `https://api.staging.ticketco.events`.

Or build the layer yourself with
`TicketCo.fromApiKey({ apiKey: Redacted.make(key), accessToken: Redacted.make(token) })`.

An access token comes from `authenticateUser`, which needs the API key only.
The spec asks for the password base64-encoded and says the token never
expires:

```ts
import * as Redacted from "effect/Redacted";
import * as AuthenticationsV1 from "@distilled.cloud/ticketco/authentications_v1";

const { data } = yield* AuthenticationsV1.authenticateUser({
  data: {
    type: "authentication",
    attributes: { username: "user@example.com", password: Redacted.make(btoa(password)) },
  },
});
const accessToken = data?.attributes.access_token; // Redacted<string>
```

## Errors

A failure is a JSON:API error document,
`{ "errors": [{ "status", "code", "title", "detail" }] }`. The first error's
`code` (`RESERVATION_1036`, `PROFILE_1001`, ...) and `detail` are the
error's `code` and `message`. Each operation's documented statuses (400,
404, 409, 422, ...) are typed classes; anything else is core's status class
or `UnknownTicketCoError`.

## Notes

- Operations the documents mark `deprecated` are not generated. They are
  the legacy `/jsonapi/v1/...` and `/api/v1/...` routes, each moved to
  another component (`/jsonapi/v1/authentication` is
  `authentications_v1.authenticateUser`).
- No operation in the documents has an `operationId`. Each operation is
  named after its `summary` (`scripts/operation-names.ts`).
- Lists take `page` and `per_page` and answer `links.next`, but the `meta`
  block differs between components (`total`, `total_count`, or
  `page`/`total_pages`), so no list is paginated by the SDK yet.
