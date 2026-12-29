# spec-mirror-viber

A git mirror of the [Viber API reference](https://developers.viber.com/docs/). Viber publishes
no OpenAPI document or other machine-readable description, so the mirror transcribes the
reference pages, block by block (headings, paragraphs, tables and the JSON samples of each
request, response and callback), for the [`@distilled.cloud/viber`](https://github.com/alchemy-run/distilled)
generator to read.

- `specs/_manifest.json` — every page, with its file
- `specs/api/rest-bot-api.json` — the [REST Bot API](https://developers.viber.com/docs/api/rest-bot-api/)
- `specs/tools/channels-post-api.json` — the [Channels Post API](https://developers.viber.com/docs/tools/channels-post-api/)

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-viber.git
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
