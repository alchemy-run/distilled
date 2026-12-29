# spec-mirror-cloudflare

A mirror of Cloudflare's [OpenAPI description](https://github.com/cloudflare/api-schemas) and its
[API documentation](https://developers.cloudflare.com/api/), for the
[`@distilled.cloud/cloudflare`](https://github.com/alchemy-run/distilled) generator:

- `specs/openapi.json` — Cloudflare's official OpenAPI description, which the generator reads
- `specs/api/**/index.md` — the Markdown twin of every page in the API docs' page index, kept for comparison
- `specs/_manifest.json` — every page URL, the ones missing upstream and the ones only present here

Each docs page has a Markdown twin at `<page>/index.md`, and the docs publish
their page index as a tree of `llms.txt` files: `/api/llms.txt` lists the
top-level sections, and each section's `llms.txt` lists its pages and
subsections. The fetch script walks that tree.

Until December 2026 the docs lived under `/api/resources/…/subresources/…` in
another Markdown format. Those pages now 404; their last copies stay under
`specs/api/resources/`. Pages that fail to download, or that the index no
longer lists, are reported and any previously fetched copy is kept: a page
disappearing from the docs is not evidence that its API is gone.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-cloudflare.git
```

## Updating specs

From `.meta/`:

```sh
pnpm install
pnpm run fetch-specs
```

`--concurrency N` changes how many pages are fetched at once (default 12) and
`--limit N` fetches only the first N pages, for a smoke test.

---

This repository is managed by the `distilled-submodules` Alchemy stack in
[alchemy-run/distilled](https://github.com/alchemy-run/distilled) (`stacks/distilled-submodules`).
Its scaffolding is generated — edit it there, not here.
