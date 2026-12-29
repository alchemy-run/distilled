# spec-mirror-yandex-cloud

A git mirror of Yandex Cloud's public API definitions from
[yandex-cloud/cloudapi](https://github.com/yandex-cloud/cloudapi), reduced to
exactly the files the
[`@distilled.cloud/yandex-cloud`](https://github.com/alchemy-run/distilled)
generator reads:

- `specs/yandex/**/*.proto` — every `yandex.cloud.*` service and message.
  Each RPC's `google.api.http` rule is the REST route the generator uses.
- `specs/third_party/googleapis/google/{rpc,type}/*.proto` — the Google
  types those files import (`google.rpc.Status`, `google.type.TimeOfDay`, …).
- `specs/endpoints.json` — which host serves each service: `byPrefix` maps a
  proto package or service to an endpoint ID (from the official Go SDK,
  [`services/endpoints/dynamic_endpoints.go`](https://github.com/yandex-cloud/go-sdk/blob/v2/services/endpoints/dynamic_endpoints.go)),
  and `hosts` maps an endpoint ID to its host (from
  `GET https://api.cloud.yandex.net/endpoints`).

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-yandex-cloud.git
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
