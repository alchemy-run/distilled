# spec-mirror-acp

A git mirror of ACP's [JSON Schema](https://github.com/agentclientprotocol/agent-client-protocol), reduced to exactly the files the
[`@distilled.cloud/acp`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/v1/schema.json` — `schema/v1/schema.json`
- `specs/v1/meta.json` — `schema/v1/meta.json`
- `specs/v1/schema.unstable.json` — `schema/v1/schema.unstable.json`
- `specs/v1/meta.unstable.json` — `schema/v1/meta.unstable.json`
- `specs/v2/schema.json` — `schema/v2/schema.json`
- `specs/v2/meta.json` — `schema/v2/meta.json`
- `specs/v2/schema.unstable.json` — `schema/v2/schema.unstable.json`
- `specs/v2/meta.unstable.json` — `schema/v2/meta.unstable.json`
- `specs/provenance.json` — the release and every file's SHA-256

Nothing else from `agentclientprotocol/agent-client-protocol` is mirrored, so this repository stays small
enough to use as a git submodule — the upstream repository is never cloned.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-acp.git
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
