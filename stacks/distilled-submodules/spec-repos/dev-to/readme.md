# spec-mirror-dev-to

A git mirror of DEV / Forem's [API v1 OpenAPI spec](https://github.com/forem/forem/blob/main/swagger/v1/api_v1.json) (powering [DEV](https://dev.to) and self-hosted Forem communities). The spec is fetched and committed as a JSON file so the repo serves as a versioned snapshot.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-dev-to.git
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
Its scaffolding is generated -- edit it there, not here.
