# spec-mirror-n8n

A git mirror of the [n8n Public API](https://docs.n8n.io/api/) OpenAPI
document, reduced to exactly the file the
[`@distilled.cloud/n8n`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/openapi.yml` — `https://n8n-openapi-dfb.pages.dev/v1/openapi.yml`, which n8n's
  "Util: Publish API Schema" workflow publishes on each release and the
  [API reference](https://docs.n8n.io/api/api-reference/) loads

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-n8n.git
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
