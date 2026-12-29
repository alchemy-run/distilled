# spec-mirror-seqera

A git mirror of the Seqera Platform API [OpenAPI spec](https://cloud.seqera.io/openapi/seqera-api-latest.yml), the file the
[`@distilled.cloud/seqera`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/seqera-api-latest.yml`

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-seqera.git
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
