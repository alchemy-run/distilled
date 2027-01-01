# spec-mirror-rex

A git mirror of the control API description of [Rex](https://www.superlogical.com/rex/docs/what-is-rex). Rex publishes no schema file: each server describes its own API. The mirror downloads the latest stable release, starts its server in a temporary directory, and commits what `/api/help`, `/llms.txt` and `block_creator.list` answer. `provenance.json` names the release and its API revision.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-rex.git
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
