# spec-mirror-tiktok

A git mirror of the [TikTok Open API v2 documentation](https://developers.tiktok.com/docs/en/get-started).
TikTok publishes no OpenAPI document or other machine-readable description of its Open API v2
(`open.tiktokapis.com`), so the mirror saves the structured documentation pages from
`developers.tiktok.com` for the
[`@distilled.cloud/tiktok`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every mirrored page, sorted by section and slug
- `specs/server-api/<slug>.json` — OAuth 2.0 token/revoke endpoints, error handling, rate limits
- `specs/content-posting/<slug>.json` — Content Posting API v2 reference pages
- `specs/display/<slug>.json` — Display API v2 reference pages and Video Object
- `specs/data-portability/<slug>.json` — Data Portability API v2 reference pages
- `specs/research/<slug>.json` — Research API v2 reference pages
- `specs/commercial-content/<slug>.json` — Commercial Content API v2 reference pages

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-tiktok.git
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
