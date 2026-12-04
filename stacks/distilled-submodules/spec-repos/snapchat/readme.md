# spec-mirror-snapchat

A git mirror of Snap's published API specs, reduced to exactly the files the
[`@distilled.cloud/snapchat`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/conversions/openapi.yaml` — the Conversions API v3 description, `api/openapi.yaml` in
  [Snapchat/business-sdk-v3-java](https://github.com/Snapchat/business-sdk-v3-java)

Snap publishes no machine-readable description for the Marketing (Ads) API or the Public
Profile API, so neither is mirrored.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-snapchat.git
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
