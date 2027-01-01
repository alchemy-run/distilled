# spec-mirror-openrouter

A git mirror of the [OpenAPI document](https://openrouter.ai/openapi.json) [OpenRouter](https://openrouter.ai) serves for its API, the file the
[`@distilled.cloud/openrouter`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/openapi.json`

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-openrouter.git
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
