# spec-mirror-app-store-connect

A git mirror of Apple's [App Store Connect API](https://developer.apple.com/documentation/appstoreconnectapi) OpenAPI document, taken from [Apple's zip](https://developer.apple.com/sample-code/app-store-connect/app-store-connect-openapi-specification.zip) and committed as `specs/openapi.json` so the repo serves as a versioned snapshot.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-app-store-connect.git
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
