# spec-mirror-runreveal

A git mirror of [RunReveal](https://runreveal.com)'s API OpenAPI spec (documented at [docs.runreveal.com](https://docs.runreveal.com/api-reference)). RunReveal serves the document only to signed-in callers, and its official CLI embeds it: the fetch script downloads the latest [RunReveal CLI release](https://github.com/runreveal/homebrew-runreveal/releases), checks it against the release checksums, and reads the document out of the binary without running it. The spec is committed as a JSON file so the repo serves as a versioned snapshot.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-runreveal.git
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
Its scaffolding is generated -- edit it there, not here.
