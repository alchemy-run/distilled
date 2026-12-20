# spec-mirror-x-ads

A git mirror of the [X Ads API documentation](https://docs.x.com/x-ads-api).
X publishes no OpenAPI document or other machine-readable description of the
X Ads API v12 (`ads-api.x.com/12`), so the mirror saves the Markdown version of
every documentation page served by Mintlify (listed in
[`llms.txt`](https://docs.x.com/x-ads-api/llms.txt)) for the
[`@distilled.cloud/x-ads`](https://github.com/alchemy-run/distilled) generator
to read.

- `specs/_manifest.json` — every page, sorted
- `specs/llms.txt` — X's index of the pages
- `specs/<area>/reference.md` — the endpoint reference pages
- `specs/<guide>.md` — the analytics, measurement, and fundamentals guides

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-x-ads.git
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
