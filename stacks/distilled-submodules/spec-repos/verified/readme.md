# spec-mirror-verified

A git mirror of [Verified](https://www.verified.io/)'s API descriptions ([docs](https://docs.verified.eu/)), reduced to exactly the files the
[`@distilled.cloud/verified`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/esign.json` — the eSign API (Swagger 2.0), exported from the Stoplight project behind https://docs.verified.eu/docs/api-documentation:
  https://stoplight.io/api/v1/projects/verified/api-documentation/nodes/reference/openapi.json?fromExportButton=true&snapshotType=http_service
- `specs/aml.json` — the AML API v3 (OpenAPI 3.0): https://app.verified.eu/api/aml/v1/openapi.json

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-verified.git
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
