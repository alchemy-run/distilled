# spec-mirror-mastodon

A git mirror of the [Mastodon API reference](https://docs.joinmastodon.org/methods/).
Mastodon publishes no OpenAPI document or other machine-readable description, so the mirror
saves the Markdown source of the reference from
[mastodon/documentation](https://github.com/mastodon/documentation): one page per group of
API methods and one per entity, for the [`@distilled.cloud/mastodon`](https://github.com/alchemy-run/distilled)
generator to read.

- `specs/_manifest.json` — every method and entity page, sorted
- `specs/methods/<group>.md` — one file per group of methods (`statuses.md`, `admin/accounts.md`)
- `specs/entities/<Entity>.md` — one file per entity (`Status.md`)

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-mastodon.git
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
