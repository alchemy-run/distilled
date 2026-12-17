# spec-mirror-tiktok-business

A git mirror of the TikTok API for Business OpenAPI files that TikTok
publishes in its official SDK repository,
[`tiktok/tiktok-business-api-sdk`](https://github.com/tiktok/tiktok-business-api-sdk),
reduced to exactly the files the
[`@distilled.cloud/tiktok-business`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/yml_files/<endpoint>.yml` — one OpenAPI 3.0 document per endpoint
- `specs/_manifest.json` — upstream commit and file count

Nothing else from `tiktok/tiktok-business-api-sdk` is mirrored. The fetch
makes a blobless, sparse, depth-1 clone and downloads only those files.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-tiktok-business.git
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
