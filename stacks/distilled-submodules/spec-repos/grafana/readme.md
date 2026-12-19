# spec-mirror-grafana

A git mirror of [Grafana](https://github.com/grafana/grafana)'s HTTP API description, reduced to the files the
[`@distilled.cloud/grafana`](https://github.com/alchemy-run/distilled) generator reads (`specs/apis/` once its `/apis` modules land).

Every file comes from one Grafana release: whatever `grafana/grafana:latest` serves. Each `/apis` document's `info.version` records it.

- `specs/openapi3.json` — `public/openapi3.json`, as the image serves it (the file at the release's tag)
- `specs/apis/<group>-<version>.json` — the OpenAPI document of every `/apis` group version a default Grafana serves, stable, alpha and beta alike, from `/openapi/v3/apis/<group>/<version>`
- `specs/docs/*.md` — vendor HTTP API markdown under `docs/sources/developer-resources/api-reference/http-api/`, at the release's tag

The `/apis` documents come from a running Grafana because its repository has no
complete set of them: the committed snapshots lack `dashboard.grafana.app/v1`.
Fetching needs Docker.

Nothing else from `grafana/grafana` is mirrored, so this repository stays small
enough to use as a git submodule — the upstream repository is never cloned.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-grafana.git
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
