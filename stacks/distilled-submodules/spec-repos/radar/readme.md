# spec-mirror-radar

A git mirror of the [Radar REST API reference](https://docs.radar.com/api).
Radar publishes no OpenAPI document or other machine-readable description, so the mirror
saves the Markdown twin of every page under [docs.radar.com/api](https://docs.radar.com/api.md),
as listed in [llms.txt](https://docs.radar.com/llms.txt), for the
[`@distilled.cloud/radar`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every page, sorted
- `specs/api/<resource>.md` — one file per reference page (`users.md`, `geofences.md`, `fundamentals.md`)

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-radar.git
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
