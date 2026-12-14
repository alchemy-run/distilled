# spec-mirror-kalshi

A git mirror of Kalshi's REST [OpenAPI documents](https://docs.kalshi.com), reduced to exactly the files the
[`@distilled.cloud/kalshi`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/openapi.yaml` — https://docs.kalshi.com/openapi.yaml (Trade API v2)
- `specs/perps_openapi.yaml` — https://docs.kalshi.com/perps_openapi.yaml (perpetuals / margin)

The AsyncAPI (WebSocket) document is not mirrored.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-kalshi.git
```

## Updating specs

From `.meta/`:

```sh
pnpm install
pnpm run fetch-specs
```

---

This repository is managed by the `distilled-submodules` Alchemy stack in
[alchemy-run/distilled](https://github.com/alchemy-run/distilled) (`stacks/distilled-submodules`).
Its scaffolding is generated — edit it there, not here.
