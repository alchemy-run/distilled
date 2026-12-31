# spec-mirror-gusto

A git mirror of Gusto's OpenAPI documents for API version `2026-06-15`, the version [`@distilled.cloud/gusto`](https://github.com/alchemy-run/distilled) sends:

- `specs/embedded-payroll.json` — https://docs.gusto.com/embedded-payroll/v2026-06-15/openapi/gusto-api.json
- `specs/app-integrations.json` — https://docs.gusto.com/app-integrations/v2026-06-15/openapi/gusto-api.json

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-gusto.git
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
