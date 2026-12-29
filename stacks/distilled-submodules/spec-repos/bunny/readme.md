# spec-mirror-bunny

A git mirror of bunny.net's [OpenAPI documents](https://bunny.net/docs/llms.txt), reduced to exactly the files the
[`@distilled.cloud/bunny`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/core.json` — https://core-api-public-docs.b-cdn.net/docs/v3/public.json
- `specs/scripting.json` — https://core-api-public-docs.b-cdn.net/docs/v3/compute.json
- `specs/containers.json` — https://api-mc.opsbunny.net/docs/public/swagger.json
- `specs/database.json` — https://api.bunny.net/database/docs/private/api.json
- `specs/shield.json` — https://api.bunny.net/shield/docs/v1/swagger.json
- `specs/stream.json` — https://video.bunnycdn.com/openapi/bunnynet-video-api.public.json
- `specs/logging.json` — https://logging.bunnycdn.com/docs/all/swagger.json
- `specs/storage.json` — https://bunny.net/docs/api-reference/storage/openapi.json
- `specs/origin-errors.json` — https://bunny.net/docs/api-reference/origin-errors/openapi.json

The Partner Portal API is not mirrored.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-bunny.git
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
