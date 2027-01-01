# spec-mirror-x

A git mirror of the [X API v2](https://docs.x.com/x-api)
[OpenAPI spec](https://api.x.com/2/openapi.json), the
[X Ads API documentation](https://docs.x.com/x-ads-api) and the
[X Money OpenAPI spec](https://api.money.x.com/docs), reduced to exactly the
files the [`@distilled.cloud/x`](https://github.com/alchemy-run/distilled)
generator reads:

- `specs/openapi.json` — `https://api.x.com/2/openapi.json`
- `specs/ads/` — the Markdown version of every X Ads API v12 page served by
  Mintlify (listed in [`llms.txt`](https://docs.x.com/x-ads-api/llms.txt)).
  X publishes no OpenAPI document for the Ads API.
  - `specs/ads/_manifest.json` — every page, sorted
  - `specs/ads/llms.txt` — X's index of the pages
  - `specs/ads/<area>/reference.md` — the endpoint reference pages
  - `specs/ads/<guide>.md` — the analytics, measurement, and fundamentals guides
- `specs/money/openapi.yaml` — `https://api.money.x.com/docs/openapi.yaml`

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-x.git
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
