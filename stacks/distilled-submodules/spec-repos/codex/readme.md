# spec-mirror-codex

A git mirror of the [Codex](https://github.com/openai/codex) app-server protocol schema, reduced to exactly the file the
[`@distilled.cloud/codex`](https://github.com/alchemy-run/distilled) generator reads, from the latest stable release:

- `specs/codex_app_server_protocol.schemas.json` — `codex-rs/app-server-protocol/schema/json/codex_app_server_protocol.schemas.json`
- `specs/release.json` — the release tag it came from

Nothing else from `openai/codex` is mirrored, so this repository stays small
enough to use as a git submodule — the upstream repository is never cloned.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-codex.git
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
