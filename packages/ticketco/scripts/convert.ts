#!/usr/bin/env -S node --conditions=bun
/**
 * convert -- turn TicketCo's OpenAPI 3.0 documents into Smithy 2.0 JSON models.
 *
 * Input:  specs/spec-mirror-ticketco/specs/<component>_<version>.json  (spec submodule)
 * Output: .generated-specs/<component>_<version>.json  (one model per document)
 *
 * TicketCo publishes one OpenAPI document per component on its Swagger UI
 * page (https://ticketco.events/docs/api/index.html): Events V1 and V2,
 * Reservations, Tickets V1 and V2, Inventory V1 and V2, and so on. Each
 * document becomes one service module, imported from its own subpath
 * (`@distilled.cloud/ticketco/events_v2`). `scripts/generate.ts` compiles the
 * models into src/services.
 *
 * Operations the documents mark `deprecated` (most of the legacy
 * `/jsonapi/v1/...` routes in Core and Public, each moved to another
 * component) are skipped. No operation has an `operationId`;
 * `scripts/operation-names.ts` names the ones the route alone names badly.
 */

import * as path from "node:path";
import { runOpenApiConvert } from "@distilled.cloud/dev/codegen/openapi-cli";
import { operationNames } from "./operation-names.ts";

/**
 * Files under specs/spec-mirror-ticketco/specs/, one per component the
 * Swagger UI page lists. Must match the files fetch-specs.ts writes.
 */
const SPEC_FILES = [
  "arenas_v2.json",
  "authentications_v1.json",
  "authorizations_v1.json",
  "bookings_v1.json",
  "brandings_v1.json",
  "configurations_v1.json",
  "core_v1.json",
  "discounts_v1.json",
  "distributions_v1.json",
  "eligibility_v1.json",
  "events_v1.json",
  "events_v2.json",
  "gift_cards_v1.json",
  "inventory_v1.json",
  "inventory_v2.json",
  "loyalty_v1.json",
  "offers_v1.json",
  "public_v1.json",
  "reservations_v1.json",
  "search_v1.json",
  "season_passes_v1.json",
  "sms_v1.json",
  "subscriptions_v1.json",
  "subscriptions_v2.json",
  "tickets_v1.json",
  "tickets_v2.json",
  "token_v1.json",
  "users_v1.json",
  "validators_v1.json",
] as const;

/** `gift_cards_v1` → `GiftCardsV1`. */
const toPascal = (slug: string): string =>
  slug
    .split("_")
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("");

await runOpenApiConvert({
  root: path.resolve(import.meta.dirname, ".."),
  specs: SPEC_FILES.map((file) => {
    const slug = file.replace(/\.json$/, "");
    return {
      name: slug,
      specPath: `specs/spec-mirror-ticketco/specs/${file}`,
      options: {
        namespace: `com.ticketco.${slug}`,
        serviceName: toPascal(slug),
      },
    };
  }),
  options: {
    namespace: "com.ticketco.api",
    serviceName: "TicketCo",
    operationNames,
  },
});
