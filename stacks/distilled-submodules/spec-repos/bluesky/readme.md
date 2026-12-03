# spec-mirror-bluesky

A git mirror of Bluesky's [Lexicon](https://atproto.com/specs/lexicon) files, the AT Protocol's own
descriptions of every XRPC method, record and object, reduced to exactly the files the
[`@distilled.cloud/bluesky`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/com/**`, `specs/tools/**` — `lexicons/` of [bluesky-social/atproto](https://github.com/bluesky-social/atproto/tree/main/lexicons)
- `specs/app/**`, `specs/chat/**`, `specs/network/**` — `lexicons/` of [bluesky-social/bsky](https://github.com/bluesky-social/bsky/tree/main/lexicons)
- `specs/_manifest.json` — every file and the repository it came from

Nothing else from either repository is mirrored, so this repository stays small enough to use
as a git submodule — the upstream repositories are never cloned.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-bluesky.git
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
