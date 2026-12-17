# spec-mirror-pinterest

A git mirror of the [Pinterest API v5](https://developers.pinterest.com/docs/api/v5/)
[OpenAPI spec](https://github.com/pinterest/api-description/tree/main/v5), reduced to exactly the file the
[`@distilled.cloud/pinterest`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/openapi.json` — `pinterest/api-description` `v5/openapi.json`

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-pinterest.git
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
