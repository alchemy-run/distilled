# spec-mirror-executor

A git mirror of [Executor](https://executor.sh)'s OpenAPI description. Executor publishes no standalone spec artefact: each instance serves `/openapi.json`. The mirror starts the self-hosted image at its floating `beta` tag (the newest 2.0 beta), fetches that document, and commits it as a JSON file so the repo serves as a versioned snapshot.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-executor.git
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
