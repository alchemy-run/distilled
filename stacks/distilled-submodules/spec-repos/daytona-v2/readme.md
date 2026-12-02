# spec-mirror-daytona-v2

A git mirror of Daytona's v2 API contract, published in
[`daytona/clients`](https://github.com/daytona/clients/tree/main/contract)
under `contract/` (each OpenAPI document names that repository in its
`x-provenance`). Daytona's official SDKs are generated from the same files.

- [`contract/api-openapi.json`](https://github.com/daytona/clients/blob/main/contract/api-openapi.json)
  → `specs/api-openapi.json` — the v2 API (OpenAPI 3.1), with its error
  codes in `x-daytona-error-codes`
- [`contract/toolbox-openapi.json`](https://github.com/daytona/clients/blob/main/contract/toolbox-openapi.json)
  → `specs/toolbox-openapi.json` — the in-sandbox toolbox API (OpenAPI 3.1)
- [`contract/proxy-errors.json`](https://github.com/daytona/clients/blob/main/contract/proxy-errors.json)
  → `specs/proxy-errors.json` — the error codes the sandbox proxy answers
- [`contract/router-errors.json`](https://github.com/daytona/clients/blob/main/contract/router-errors.json)
  → `specs/router-errors.json` — the error codes the regional router answers
- [`contract/sandbox-events-protocol.json`](https://github.com/daytona/clients/blob/main/contract/sandbox-events-protocol.json)
  → `specs/sandbox-events-protocol.json` — the sandbox state events
  WebSocket protocol

The files are fetched and committed as deterministic JSON so the repo serves
as a versioned snapshot. Nothing else from `daytona/clients` is mirrored.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-daytona-v2.git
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
