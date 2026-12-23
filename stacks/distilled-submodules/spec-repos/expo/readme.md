# spec-mirror-expo-eas

A git mirror of the Expo API descriptions, reduced to exactly the files the
[`@distilled.cloud/expo`](https://github.com/alchemy-run/distilled) generator reads:

- `specs/graphql.schema.json` — `packages/eas-cli/graphql.schema.json` in [expo/eas-cli](https://github.com/expo/eas-cli) (the `eas` service)
- `specs/push/sending-notifications.md` — the Markdown twin of [Send notifications with the Expo Push Service](https://docs.expo.dev/push-notifications/sending-notifications/) (the `push` service), listed in `specs/push/_manifest.json`

Nothing else from `expo/eas-cli` is mirrored, so this repository stays small
enough to use as a git submodule — the upstream repository is never cloned.

The mirror is updated every 24 hours by
[`.github/workflows/update-specs.yml`](./.github/workflows/update-specs.yml).

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-expo-eas.git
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
