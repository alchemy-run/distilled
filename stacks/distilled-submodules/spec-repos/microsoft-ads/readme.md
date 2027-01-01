# spec-mirror-microsoft-ads

A git mirror of the OpenAPI-generated v13 REST API definitions from
Microsoft Advertising's official Python SDK,
[`BingAds/BingAds-Python-SDK`](https://github.com/BingAds/BingAds-Python-SDK),
reduced to exactly the files the
[`@distilled.cloud/microsoft-ads`](https://github.com/alchemy-run/distilled)
generator reads:

- `specs/openapi_client/api/<service>_service_api.py` — the six v13 REST
  services (`ad_insight`, `bulk`, `campaign_management`, `customer_billing`,
  `customer_management`, `reporting`)
- `specs/openapi_client/models/<service>/<model>.py` — the OpenAPI-generated
  Pydantic v2 models, enums, JSON aliases, and polymorphic `Type` mappings
- `specs/_manifest.json` — upstream commit and file counts

Nothing else from `BingAds/BingAds-Python-SDK` is mirrored. The fetch makes a
blobless, sparse, depth-1 clone and downloads only those files.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-microsoft-ads.git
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
