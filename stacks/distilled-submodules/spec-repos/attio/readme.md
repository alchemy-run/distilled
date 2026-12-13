# spec-mirror-attio

A git mirror of [Attio](https://attio.com)'s [REST API OpenAPI spec](https://api.attio.com/openapi/api) (documented at [docs.attio.com](https://docs.attio.com/rest-api/endpoint-reference/openapi)). The spec is fetched and committed as a JSON file so the repo serves as a versioned snapshot.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-attio.git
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
