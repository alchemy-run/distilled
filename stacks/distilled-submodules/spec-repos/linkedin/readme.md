# spec-mirror-linkedin

A git mirror of the [LinkedIn API documentation](https://learn.microsoft.com/en-us/linkedin/)
on Microsoft Learn. LinkedIn publishes no OpenAPI document or other machine-readable description
of its REST API, so the mirror saves the Markdown that Learn serves for each page of the
Marketing and Consumer tables of contents (`marketing/toc.json`, `consumer/toc.json`), with their
sample requests and responses, for the
[`@distilled.cloud/linkedin`](https://github.com/alchemy-run/distilled) generator to read.

- `specs/_manifest.json` — every page, sorted, and the Marketing API version they were read at
  (`202611`, Learn's `li-lms-2026-11`)
- `specs/marketing/<page>.md` — the Marketing APIs (`community-management/shares/posts-api.md`)
- `specs/consumer/<page>.md` — the member's own APIs (`integrations/self-serve/sign-in-with-linkedin-v2.md`)
- `specs/shared/<page>.md` — the pages both link (authentication, API concepts, the profile API)

Each page is written from its title down, without the build metadata Learn puts in its front
matter.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-linkedin.git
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
