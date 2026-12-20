# @distilled.cloud/kalshi

Effect-native Kalshi SDK, generated from Kalshi's official OpenAPI documents:
the Trade API v2 (https://docs.kalshi.com/openapi.yaml) and perpetuals
(https://docs.kalshi.com/perps_openapi.yaml).

One module per document, both on `https://external-api.kalshi.com/trade-api/v2`:

| Module   | API                                                                    |
| -------- | ---------------------------------------------------------------------- |
| `trade`  | Event contracts: markets, events, series, orders, portfolio, RFQs      |
| `perps`  | Perpetuals and margin: margin markets, orders, positions, fills, funding |

Operations Kalshi has not launched yet (`x-excluded` in its documents, such
as RFQ batches and event-contract exit triggers) are under
`@distilled.cloud/kalshi/unstable/trade`. The WebSocket API is not covered.

## Installation

```bash
npm install @distilled.cloud/kalshi effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Kalshi from "@distilled.cloud/kalshi";
import * as Perps from "@distilled.cloud/kalshi/perps";

const program = Effect.gen(function* () {
  // Public: every perpetual market, with its best bid and ask.
  const { markets } = yield* Perps.getMarginMarkets({});
  const gold = markets.find((m) => m.ticker === "KXGOLDPERP");
  if (gold?.bid === undefined) return yield* Effect.fail("no gold perp bid");

  // Signed: rest a 1-contract bid at the current best bid.
  const order = yield* Perps.createMarginOrder({
    ticker: gold.ticker,
    client_order_id: crypto.randomUUID(),
    side: "bid",
    count: "1",
    price: gold.bid,
    time_in_force: "good_till_canceled",
    post_only: true,
    self_trade_prevention_type: "taker_at_cross",
  });

  // Signed: the account's positions and balances.
  const { positions } = yield* Perps.getMarginPositions({});
  const balance = yield* Perps.getMarginBalance({});
  return { order, positions, balance };
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Kalshi.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Every operation carries its protocol, so a program provides only an
`HttpClient` and credentials. List operations also have `.pages(input)` and
`.items(input)` streams that follow Kalshi's `cursor`:

```ts
import * as Trade from "@distilled.cloud/kalshi/trade";

const open = Trade.getMarkets.items({ status: "open", limit: 1000 });
```

## Auth

Market data is public. Account and trading calls are signed with an API key:
Kalshi gives each key an RSA (or Ed25519) key pair, and you download the
private key once, when you create the key. Every request then carries
`KALSHI-ACCESS-KEY`, `KALSHI-ACCESS-TIMESTAMP` and `KALSHI-ACCESS-SIGNATURE`
(RSA-PSS with SHA-256, or Ed25519, over `timestamp + METHOD + path`).

`CredentialsFromEnv` reads, once, when the layer is built:

| Variable              | Value                                                                 |
| --------------------- | --------------------------------------------------------------------- |
| `KALSHI_API_KEY_ID`   | The API key ID                                                        |
| `KALSHI_PRIVATE_KEY`  | The private key PEM (PKCS#1 or PKCS#8); escaped `\n` breaks work too   |
| `KALSHI_API_BASE_URL` | Optional; `Kalshi.DEMO_API_BASE_URL` for the demo environment         |

With neither key variable set, only public calls work. One key variable
without the other, a private key that cannot sign, or a base URL that is not
a URL fails the layer with `ConfigError`. From code:

```ts
import { Redacted } from "effect";

Kalshi.fromApiKey({
  keyId: process.env.KALSHI_API_KEY_ID!,
  privateKey: Redacted.make(pem),
  apiBaseUrl: Kalshi.DEMO_API_BASE_URL,
});
Kalshi.publicCredentials(); // public market data only
```

Signing uses WebCrypto, so it runs in Node, Bun, Deno, browsers and
Cloudflare Workers.

## Errors

A failed call fails with core's status classes (`BadRequest`, `NotFound`,
`Unauthorized`, `TooManyRequests`, ...). The message is Kalshi's own, with its
details: `bad request: min/max timestamp must be in seconds, not milliseconds`.
