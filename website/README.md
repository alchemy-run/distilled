# Distilled website

Landing page for [distilled.cloud](https://distilled.cloud), deployed as an
Alchemy stack. Same stage topology as alchemy's website: production,
staging, a `preview-base` parent, and opt-in PR versions.

## Stack

[SolidStart 2](https://docs.solidjs.com/solid-start) on Vite 8 with
[Tailwind v4](https://tailwindcss.com), prerendered to plain HTML by Nitro's
`static` preset. **There is no server.** `pnpm build` writes `dist/` with
`index.html`, `bench.html`, `shame.html`, one `p/<provider>.html` per
provider, hashed assets under `_build/`, a social card per provider under
`og/`, and the brand-mark sprite `icons.svg`; the Cloudflare Worker in
`worker.ts` only
fronts the asset bucket to set headers on mirrors. Client-side JS is there
for the interactive bits (theme toggle, hero sample morph, package filter,
bench stage tabs) and the pages are complete without it.

```
build/          build-time data: reads the repo, feeds the pages
  site-data.ts    collectSiteData(): everything below, sliced per page
  packages.ts     packages/*/package.json → catalogue, groups, search hints
  patch-stats.ts  packages/*/patches → fixes per 100 operations
  bench-data.ts   benches/*/results/latest.json
  alchemy-usage.ts  which packages Alchemy depends on (fetched from GitHub)
  used-by.ts      projects using each package: Alchemy + data/used-by.json
  plugin.ts       Vite plugin: `site:home` / `site:shame` / `site:bench`
                  virtual modules + emits /icons.svg
  data/           brand-icons.json, alchemy-providers.json (fallback), used-by.json
src/
  app.tsx, app.css        router shell; theme tokens + Tailwind theme
  entry-server.tsx        the <html> document (build-time only)
  routes/                 index.tsx, bench.tsx, shame.tsx,
                          p/[provider].tsx (the homepage, pinned)
  components/layout/      Header, Footer, ThemeToggle, Seo
  components/home/        Home, Hero, CodeSamples, InstallLine, Capabilities,
                          Problem, HowItWorks, Catalog, samples.ts
  components/shame/       Offenders, HonourList
  components/bench/       BundleSection, RuntimeSection
  components/ui/          Section, Stats, Code, BrandMark, CopyButton, Icons
  lib/                    format, highlight, morph, dom, theme, site, pm
worker.ts       Cloudflare Worker: noindex + social-card host on mirrors
alchemy.run.ts  the stack
```

## Data refreshed on every build

Nothing on the site is hand-entered. `build/site-data.ts` runs once per
`vite build` and the pages import the result, so every deploy reflects the
checkout it was built from:

- **Package catalogue** — every non-private `@distilled.cloud/*` in
  `packages/*/package.json`, grouped by the `GROUPS` table in
  `build/packages.ts` (an unlisted package lands in "More") and searchable by
  name, directory and the extra words in `SEARCH_HINTS`. Add a
  `{ viewBox, inner }` entry to `build/data/brand-icons.json` keyed by
  `packages/<dir>` to give a new provider a mark; otherwise it gets a
  monogram. The `distilled-sdk` skill documents both for new providers.
- **Patch statistics** (`/shame`, the homepage facts) — fixes per 100 SDK
  operations, computed by `build/patch-stats.ts` from `packages/*/patches`
  and the operations in `packages/*/src/` (REST services and GraphQL roots).
- **Benchmarks** (`/bench`, the homepage "import one operation" card) —
  `benches/runtime/results/latest.json` and
  `benches/bundle/results/latest.json`, written by
  `pnpm bench:runtime:record` and `pnpm --filter @distilled.cloud/bench-bundle record`.
  A missing file omits that section.
- **Used in Alchemy** — the `@distilled.cloud/*` dependencies of
  `alchemy-run/alchemy@main`'s `packages/alchemy/package.json`, fetched from
  GitHub at build time (10 s timeout). Only those count as "in production":
  the honour roll is zero-patch *and* used, and unused zero-patch packages
  are listed separately as unproven.
- **Used by other projects** — `build/data/used-by.json`, keyed by
  `packages/<dir>`, lists projects other than Alchemy that depend on a
  package, each as `{ name, url }`. The site links each one, and they count
  as used exactly like Alchemy. If the fetch fails (or
  `DISTILLED_SITE_OFFLINE=1` is set) the build falls back to
  `build/data/alchemy-providers.json` and `/shame` says so; refresh that
  file occasionally with the command in it.

`alchemy.run.ts` lists these inputs in `memo.include`, so a change to any of
them rebuilds and redeploys.

## Provider pages

`/p/<provider>` is the homepage pinned to one provider: its own social card,
the hero install line fixed to that package (frozen on its code sample when it
has one), and its catalogue entry opened, highlighted and scrolled to. Every
one is prerendered — scrapers read the card tags out of the HTML — and they all
set `<link rel="canonical">` to `/`, since they are share targets rather than
79 near-identical pages to index.

## Social cards

`public/og.png` is rendered from `assets/og.html` by
`node scripts/og.ts`, which needs a local Chromium (Playwright's cache or `CHROMIUM=…`). It is committed so
the site build never needs a browser. The card is laid out at 1200×630 and
rasterized at 2× for high-density displays, so `Seo.tsx` declares 2400×1260 —
change both together.

`node scripts/og.ts --all` additionally renders
`assets/og-provider.html` once per provider into `public/og/`, each carrying that provider's install line,
operation count and patch record — ranked on the Wall of Shame, zero fixes, or
the honour roll — plus `assets/og-shame.html` to `public/og/shame.png`, which
carries the three worst offenders and the running totals. Those numbers change
with every patch, so the cards are build output (`pnpm build` runs this step;
`public/og/` is gitignored). Without a browser the step warns, skips, and
`cardOf` in `build/site-data.ts` falls back to the generic card.

`DISTILLED_HONOUR=<provider>` pretends
one provider is — zero patches, used in Alchemy — everywhere the numbers are
read, which is the only way to see that card and that treatment. Local only.

Every page points `og:image` / `og:url` at the host serving it, so mirrors and
tunnels unfurl their own card rather than production's: prerendered HTML holds
the production URLs and `worker.ts` rewrites them per request, while the dev
server has no worker in front of it and `Seo.tsx` reads the host off the
request. `<link rel="canonical">` always stays on production. Display type is Fraunces
(OFL) from `@fontsource-variable/fraunces`, imported by `src/app.css` and
hashed into `_build/` like any other asset; the CSS pins the WONK axis off so
`l`/`f` keep their plain forms at display sizes.

## Stages

| stage | worker | domain |
| --- | --- | --- |
| `prod` | `distilled-website-prod` | `https://distilled.cloud` |
| `main` | `distilled-website-main` | `https://main.distilled.cloud` |
| `preview-base` | `distilled-website-preview` | workers.dev (parent for PR versions) |
| `pr-N` | version of `preview-base`, alias `pr-N` | workers.dev alias |

`prod` is the only indexable origin. `worker.ts` serves
`X-Robots-Tag: noindex` (and a no-sitemap `robots.txt`) on every other host.

Non-`pr-*` stages use `RemovalPolicy.retain`. PR stages are destroyed on
close or when the `deploy-website` label is removed.

## CI

[`.github/workflows/website.yml`](../.github/workflows/website.yml):

- Push to `main` → stage `main`, then refresh `preview-base`.
- `chore(release):` commit (from `release.yml`) or dispatch with `prod` →
  stage `prod`.
- Internal PR with the `deploy-website` label → stage `pr-{n}` plus a
  GitHub comment with the preview URL (`BUILD_SHA` is the PR head SHA).
- Close / unlabel → destroy **only** `pr-*`.

A deploy only runs when the push or PR touches something the site renders:
`website/**`, `packages/*/package.json`, `packages/*/patches/**`,
`packages/*/src/services/**`, `benches/*/results/latest.json` or the root
manifests. That list mirrors `memo.include` in `alchemy.run.ts`, because
those are the files the build reads for its numbers.

Every PR also gets a `Website (typecheck & static build)` job in
[`ci.yml`](../.github/workflows/ci.yml), which runs `tsc` and a full
`vite build`. PRs that carry `deploy-website` skip the build step there —
`website.yml` runs the same build to produce the preview.

Credentials are `STACKS_CLOUDFLARE_API_TOKEN` and
`STACKS_CLOUDFLARE_ACCOUNT_ID`, passed through as `CLOUDFLARE_*`. They are
minted by [`stacks/distilled-monorepo`](../stacks/distilled-monorepo) and
shared with `stacks/distilled-submodules`: one account means one
`Cloudflare.state()` store for every stack CI deploys. No zone id is passed —
alchemy resolves `distilled.cloud` by name, and the token carries `Zone Read`.
Do not overwrite the generic `CLOUDFLARE_*` secrets, which belong to other
tooling.

PR comments post as the same GitHub App as `release.yml`
(`ALCHEMY_VERSION_BOT_ID` / `ALCHEMY_VERSION_BOT_PRIVATE_KEY`).

## Local

```sh
pnpm install
pnpm --filter "./website" run build      # writes dist/
pnpm --filter "./website" run preview    # serves the built dist/ on :3000
pnpm --filter "./website" run dev:site   # Vite dev server with HMR on :3000
pnpm --filter "./website" run typecheck
cd website && pnpm exec alchemy          # CLI; stack typechecks via tsc
```

`pnpm --filter "./website" run dev` is `alchemy dev` (which runs `dev:site`)
and needs a Cloudflare profile. Prefer `dev:site` when you only want the
pages. In dev the data is collected on first request and re-collected on
the next reload after any file change, so a `pnpm generate` shows up
without restarting.

To deploy by hand (optional; CI owns prod/main):

```sh
cd website
pnpm exec alchemy deploy --stage main --yes
```

Do not deploy `prod` from a laptop unless you mean to replace
https://distilled.cloud.
