# spec-mirror-surrealdb-cloud

A git mirror of the [OpenAPI document](https://api.surrealdb.com/openapi/public.yaml) SurrealDB publishes for its platform API, the file the
[`@distilled.cloud/surrealdb-cloud`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/public.yaml`

The document is served by `api.surrealdb.com` itself, needs no credentials, and
is mirrored byte for byte. It describes the whole public API; the generator
reads the SurrealDB Cloud part.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-surrealdb-cloud.git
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
