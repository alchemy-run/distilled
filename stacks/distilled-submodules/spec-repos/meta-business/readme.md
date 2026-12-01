# spec-mirror-meta-business

A git mirror of the Graph API node specs that Meta's Business SDKs are
generated from, in
[`facebook/facebook-business-sdk-codegen`](https://github.com/facebook/facebook-business-sdk-codegen),
reduced to exactly the files the
[`@distilled.cloud/meta-business`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/api_specs/specs/<Node>.json` — one spec per Graph API node: its
  fields, and its edges with their method, endpoint, params and return type
- `specs/api_specs/specs/enum_types.json` — the values of every enum
- `specs/api_specs/SDKCodegen.json` — Meta's corrections to the node specs
- `specs/_manifest.json` — upstream commit and node count

Nothing else from `facebook/facebook-business-sdk-codegen` is mirrored. The
fetch makes a blobless, sparse, depth-1 clone and downloads only those files.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-meta-business.git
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
