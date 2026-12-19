# spec-mirror-dropbox

A git mirror of the Dropbox API [OpenAPI spec](https://github.com/dropbox/dropbox-api-spec), reduced to exactly the file the
[`@distilled.cloud/dropbox`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/openapi.yaml` — `openapi/openapi.yaml`

Nothing else from `dropbox/dropbox-api-spec` is mirrored, so this repository stays small
enough to use as a git submodule — the upstream repository is never cloned.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-dropbox.git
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
