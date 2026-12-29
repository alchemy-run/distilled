# spec-mirror-agent37

A git mirror of the [Agent37 API documentation](https://www.agent37.com/docs).
Agent37 publishes no OpenAPI document or other machine-readable description of its API, so
the mirror saves the Markdown version of the documentation that Agent37 serves for each page (listed
in [`llms.txt`](https://www.agent37.com/docs/llms.txt)): the reference pages, with the fields, the
example request and the example response of each operation, and the guides they link to, for the
[`@distilled.cloud/agent37`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every page, sorted
- `specs/llms.txt` — Agent37's index of the pages
- `specs/instances/<operation>.md` — one page per instance operation (`instances/create.md`)
- `specs/<page>.md` — the other reference pages and the guides (`webhooks.md`, `instance-sizing.md`)

The pages outside `/docs/agents-api/` are left out.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-agent37.git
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
