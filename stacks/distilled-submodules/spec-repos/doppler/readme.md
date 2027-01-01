# spec-mirror-doppler

A git mirror of Doppler's OpenAPI documents, listed in [docs.doppler.com/.well-known/api-catalog](https://docs.doppler.com/.well-known/api-catalog):

- `specs/core.json` — https://docs.doppler.com/openapi/core.json
- `specs/share.json` — https://docs.doppler.com/openapi/share.json
- `specs/audit-api.json` — https://docs.doppler.com/openapi/audit-api.json

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-doppler.git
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
