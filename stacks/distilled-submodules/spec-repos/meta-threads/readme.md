# spec-mirror-meta-threads

A git mirror of the [Threads API documentation](https://developers.facebook.com/documentation/threads).
Meta publishes no OpenAPI document or other machine-readable description of the Threads API, so
the mirror saves the Markdown version of the documentation that Meta serves for each page (listed
in [`llms.txt`](https://developers.facebook.com/documentation/threads/llms.txt)): the reference
pages, one section and parameter table per endpoint, and the guides, with the fields and the
example responses of each endpoint, for the
[`@distilled.cloud/meta-threads`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every page, sorted
- `specs/llms.txt` — Meta's index of the pages
- `specs/reference/<page>.md` — the endpoint reference (`reference/publishing.md`)
- `specs/<guide>.md` — the guides (`posts.md`, `retrieve-and-discover-posts/retrieve-posts.md`)

The changelog and the Threads MCP server pages are left out.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-meta-threads.git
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
