# Shopify Admin GraphQL patches

`scripts/convert.ts` reads the mirrored Shopify Admin GraphQL introspection
schema (`2026-10`), maps custom string scalars, and applies the RFC 6902 patch
files in this directory in filename order.

## Error contracts (`00-errors.json`)

Top-level GraphQL `errors` entries are global because Shopify can return
`THROTTLED`, `ACCESS_DENIED`, `MAX_COST_EXCEEDED`, `SHOP_INACTIVE`,
`INTERNAL_SERVER_ERROR`, or graphql-ruby validation codes (`undefinedField`,
`missingRequiredArguments`, `argumentLiteralsIncompatible`,
`argumentNotAccepted`, `INVALID_VARIABLE`) on any root field (frequently with
HTTP `200`).

- `ShopifyThrottled` (`THROTTLED`) is marked `retryable: true` with category
  `throttling`. The transport attaches top-level `extensions.cost` onto each
  raw error's `extensions` (without clobbering existing `extensions.cost`, such
  as `MAX_COST_EXCEEDED`'s numeric cost), normalizes code-less `"Throttled"`
  messages to `THROTTLED`, and computes a refill `retry-after` hint when
  Shopify omits the header.
- Mutations are never automatically retried by `@distilled.cloud/core/graphql`,
  and `graphql-transport.ts` passes `oneShot: true` to `Send.send` so HTTP
  307/308 redirects never replay a mutation POST.
- Mutation `userErrors` arrive inside HTTP `200` `data.<mutation>.userErrors`
  rather than top-level `errors`; use `unwrapUserErrors` / `ShopifyUserError`
  (`src/user-errors.ts`) to handle them explicitly.

## Idempotent directives (`20-idempotent-directives.json`)

Declares Shopify's required `@idempotent(key: String!)` directive on the 16
Admin GraphQL mutations that mandate an idempotency key starting in `2026-07`
(`inventoryActivate`, `inventoryAdjustQuantities`, `inventoryMoveQuantities`,
`inventorySetOnHandQuantities`, `inventorySetQuantities`,
`inventoryShipmentAddItems`, `inventoryShipmentCreate`,
`inventoryShipmentCreateInTransit`, `inventoryShipmentReceive`,
`inventoryTransferCreate`, `inventoryTransferCreateAsReadyToShip`,
`inventoryTransferDuplicate`, `inventoryTransferSetItems`, `locationActivate`,
`locationDeactivate`, `refundCreate`). Callers supply stable keys via
`$directives: { idempotent: { key } }`, bound as GraphQL variables.

## Sensitive fields (`90-sensitive-fields.json`)

Marks returned access tokens (`DelegateAccessToken.accessToken`,
`StorefrontAccessToken.accessToken`), gift card redemption codes
(`GiftCardCreatePayload.giftCardCode`, `GiftCardCreateInput.code`,
`ExchangeLineItemInput.giftCardCodes`), and single-use account activation URLs
(`CustomerGenerateAccountActivationUrlPayload.accountActivationUrl`) as
`sensitive: true` (`Redacted.Redacted<string>`), and unmarks `appByKey(apiKey)`,
which takes a public client ID.
