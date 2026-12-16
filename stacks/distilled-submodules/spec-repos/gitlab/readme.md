# spec-mirror-gitlab

A git mirror of the GitLab REST API [OpenAPI spec](https://docs.gitlab.com/api/openapi/), reduced to exactly the file the
[`@distilled.cloud/gitlab`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/openapi_v3.yaml` — `doc/api/openapi/openapi_v3.yaml` in [gitlab-org/gitlab](https://gitlab.com/gitlab-org/gitlab)

Nothing else from `gitlab-org/gitlab` is mirrored, so this repository stays small
enough to use as a git submodule — the upstream repository is never cloned.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-gitlab.git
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
