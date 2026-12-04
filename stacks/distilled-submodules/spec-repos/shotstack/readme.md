# spec-mirror-shotstack

A git mirror of Shotstack's bundled [OpenAPI 3.0 spec](https://shotstack.io/docs/api/api.bundled.json), built from [shotstack/oas-api-definition](https://github.com/shotstack/oas-api-definition) and covering the Edit, Serve, and Ingest APIs. The spec is fetched and committed as a JSON file so the repo serves as a versioned snapshot.

The mirror is updated every 24 hours by [`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-shotstack.git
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
