# spec-mirror-telegram

A git mirror of the [Telegram Bot API reference](https://core.telegram.org/bots/api).
Telegram publishes no OpenAPI document or other machine-readable description, so the mirror
saves the Markdown version of the reference that Telegram serves next to each page: one page
per method and one per type, each with its parameter or field table, for the
[`@distilled.cloud/telegram`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every method and type page, sorted
- `specs/api.md` — the index of every method, with the guides
- `specs/types.md` — the index of every type
- `specs/methods/<method>.md` — one file per method (`createforumtopic.md`)
- `specs/types/<type>.md` — one file per type (`chatmembermember.md`)

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-telegram.git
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
