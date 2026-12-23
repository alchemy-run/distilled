# spec-mirror-verified-inc

A git mirror of the [Verified Inc API reference](https://docs.verified.inc/reference/api.md)
(verified.inc: 1-Click Signup, 1-Click Verify and 1-Click Health).
Verified Inc publishes no OpenAPI document or other machine-readable description, so the mirror
saves the Markdown twin of every page under [docs.verified.inc/reference/api](https://docs.verified.inc/reference/api.md),
as listed in [llms.txt](https://docs.verified.inc/llms.txt), for the
[`@distilled.cloud/verified-inc`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every page, sorted
- `specs/api/<page>.md` — one file per reference page (`endpoints.md`, `types.md`, `errors.md`)

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-verified-inc.git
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
