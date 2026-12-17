# spec-mirror-multica

A git mirror of [Multica](https://multica.ai)'s official TypeScript API client. Multica publishes
an OpenAPI document only for its Plugin API; its main REST API (`/api/*` and `/auth/*` on
`https://api.multica.ai`) is described by `ApiClient`, the typed client in
[`packages/core/api/client.ts`](https://github.com/multica-ai/multica/blob/main/packages/core/api/client.ts)
that Multica's own web, desktop and mobile apps use. The mirror saves that file and every file
it imports inside `packages/core/`, verbatim, for the
[`@distilled.cloud/multica`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every saved file
- `specs/packages/core/api/client.ts` — the client
- `specs/packages/core/types/*.ts` — its request and response types

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-multica.git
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
