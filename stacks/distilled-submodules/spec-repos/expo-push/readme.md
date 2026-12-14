# spec-mirror-expo-push

A git mirror of the [Expo Push Service reference](https://docs.expo.dev/push-notifications/sending-notifications/).
Expo publishes no OpenAPI document or other machine-readable description of its push API, so the
mirror saves the Markdown version of the reference page that Expo serves next to it (endpoints,
request and response formats, the message field table and the errors), for the
[`@distilled.cloud/expo-push`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every page, with its file
- `specs/push-notifications/sending-notifications.md` — [Send notifications with the Expo Push Service](https://docs.expo.dev/push-notifications/sending-notifications/)

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-expo-push.git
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
