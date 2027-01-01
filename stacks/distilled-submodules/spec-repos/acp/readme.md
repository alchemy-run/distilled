# spec-mirror-acp

A git mirror of the [Agent Client Protocol](https://github.com/agentclientprotocol/agent-client-protocol) schema, reduced to exactly the files the
[`@distilled.cloud/acp`](https://github.com/alchemy-run/distilled) generator reads, from the latest `schema-v1.*` release:

- `specs/schema.json` — `schema/v1/schema.json`
- `specs/meta.json` — `schema/v1/meta.json`
- `specs/release.json` — the release tag both came from

and the same three files from the latest `schema-v2.*` release (`schema/v2/`) → `specs/v2/`.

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
