# spec-mirror-line

A git mirror of LINE's [OpenAPI documents](https://github.com/line/line-openapi)
for the [Messaging API](https://developers.line.biz/en/docs/messaging-api/) and
its companion APIs, reduced to exactly the files the
[`@distilled.cloud/line`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/messaging-api.yml` — `line/line-openapi` `messaging-api.yml`
- `specs/channel-access-token.yml` — `line/line-openapi` `channel-access-token.yml`
- `specs/insight.yml` — `line/line-openapi` `insight.yml`
- `specs/manage-audience.yml` — `line/line-openapi` `manage-audience.yml`
- `specs/liff.yml` — `line/line-openapi` `liff.yml`
- `specs/module.yml` — `line/line-openapi` `module.yml`
- `specs/shop.yml` — `line/line-openapi` `shop.yml`

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-line.git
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
