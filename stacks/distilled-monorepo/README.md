# stacks/distilled-monorepo

The [Alchemy](https://alchemy.run) stack that owns **this repository** —
`alchemy-run/distilled` — and the credentials its CI runs on.

This is the ["GitHub stack"](https://alchemy.run/environments/ci/#the-github-stack)
pattern: the one stack you deploy by hand, with an admin profile, so that
everything else can deploy itself. Concretely, it is what makes
[`stacks/distilled-submodules`](../distilled-submodules) deployable on every
commit to `main`.

## What it owns

**The repository.** Settings that are otherwise clicked into the GitHub UI and
forgotten — merge strategy, topics, homepage, which tabs are enabled — are
declared in `alchemy.run.ts` and converged on every deploy. `GitHub.Repository`
observes the live repository before creating anything, so the existing
repository is adopted rather than duplicated, and it defaults to `retain` on
removal: destroying this stack cannot delete the repository.

Every value in the resource mirrors what the repository is set to today, so the
first deploy is a no-op. From then on, change the setting **here**.

**main's merge queue.** The "Merge Queue" ruleset is adopted as it was created
in the GitHub UI, plus one rule: required status checks. A pull request must
pass every `ci.yml` job and the benchmark before it can enter the queue, and
again on the queue's merge commit before it lands. That is why `ci.yml` and
`bench.yml` also run on `merge_group`. Preview packages are not required. The
check names in `REQUIRED_CHECKS` are job `name:`s, so rename a job in its
workflow and here together; a required check that never reports holds the
queue until its timeout.

Build concurrency (`maxEntriesToBuild`) is 100, GitHub's maximum, up from the UI's 1. At 1 the
queue built only the bottom PR of a stack. After that PR merged as a squash
commit, the next PR conflicted with it, and the queue ejected it and every PR
above it.

**The credentials.** Every Actions secret and variable that a workflow in
`.github/workflows` reads is declared here — the inventory is meant to be
complete, so a workflow that needs a new credential gets it from this file.
The Cloudflare token is minted as code: Cloudflare returns a freshly minted
token's value exactly once, and alchemy pipes it into `GitHub.Secret` without
it ever reaching a terminal or a CI log.

| name | kind | source | read by |
|---|---|---|---|
| `STACKS_CLOUDFLARE_API_TOKEN` | secret | minted here | submodules stack, website |
| `STACKS_CLOUDFLARE_ACCOUNT_ID` | secret | the deploying profile | submodules stack, website |
| `ALCHEMY_GITHUB_TOKEN` | secret | `DISTILLED_REPOS_PAT`, else left as it is | submodules stack |
| `ALCHEMY_VERSION_BOT_ID` | secret | public app id, default `3107227` | release, website |
| `ALCHEMY_VERSION_BOT_PRIVATE_KEY` | secret | `ALCHEMY_VERSION_BOT_PRIVATE_KEY` | release, website |
| `DISCORD_WEBHOOK_URL` | secret | `DISCORD_WEBHOOK_URL` | release |
| `DISTILLED_REPOS_OWNER` | variable | `DISTILLED_REPOS_OWNER`, default `distilled-mirror` | submodules stack |

Three credentials go to the mirrors, not to this repository:

| name | kind | repository | source | read by |
|---|---|---|---|---|
| `AWS_ACCESS_KEY_ID` | secret | `distilled-mirror/spec-mirror-aws` | minted here | `update-specs.yml` |
| `AWS_SECRET_ACCESS_KEY` | secret | `distilled-mirror/spec-mirror-aws` | minted here | `update-specs.yml` |
| `MOTHERDUCK_TOKEN` | secret | `distilled-mirror/spec-mirror-motherduck` | `MOTHERDUCK_SPEC_MIRROR_TOKEN`, else left as it is | `update-specs.yml` |
| `SPEC_MIRROR_APP_CLIENT_ID` | secret | every mirror in `SPEC_REPOS` | `SPEC_MIRROR_APP_CLIENT_ID`, else left as it is | `update-specs.yml` |
| `SPEC_MIRROR_APP_PRIVATE_KEY` | secret | every mirror in `SPEC_REPOS` | `SPEC_MIRROR_APP_PRIVATE_KEY`, else left as it is | `update-specs.yml` |

Every mirror files its own issues in this repository: a failed nightly fetch
(`Nightly spec fetch failed: spec-mirror-<pkg>`) and a pushed spec update
(`Spec updated: spec-mirror-<pkg>`). A mirror's `GITHUB_TOKEN` cannot write
here, so each run mints a token from the spec-mirror GitHub App: owned by
alchemy-run, installed on `alchemy-run/distilled` only, with **Issues: Read
and write** and nothing else. The stack reads the mirror list from
`stacks/distilled-submodules/SpecRepos.ts` and writes the App's client id and
private key into each mirror, so a new mirror gets them on the next deploy.
Set both values or neither.

The AWS mirror also mirrors the EventBridge `aws.events` schema registry: the
schemas of the events AWS services send, such as an SES bounce or complaint.
The registry is an AWS API and takes signed requests only. The stack creates
the IAM user `distilled-spec-mirror-aws`, which can call
`schemas:ListSchemas` and `schemas:DescribeSchema` on `aws.events` and nothing
else, mints its access key, and writes the key into the mirror's Actions
secrets. AWS returns the secret half only at creation, so to rotate the key,
replace the `spec-mirror-aws-key` resource.

The two sourced from the environment cannot be minted through any API, and
GitHub never hands an existing secret's value back, so the stack treats each as
optional: a value present in the environment is written, an absent one leaves
whatever the repository already holds and is listed under
`secretsLeftUnchanged` in the deploy's output. Both resources are also
`retain`-on-removal, so skipping one deletes nothing. Deploying with none of
them set is therefore safe, and still converges the repository, the Cloudflare
token, the app id and the variable.

A value you no longer hold has to be rotated at its source — the app's private
key under Settings → Developer settings → GitHub Apps, the webhook in
Discord — and passed in fresh.

### Publishing needs no tokens

Releases use npm trusted publishing: `release.yml` grants `id-token: write`,
and `scripts/release/publish.ts` runs `pnpm publish` with no credential at
all. Preview packages need none either: `pkg.yml` vouches for its manifest by
uploading it as an artifact of its own run, which the pkg.distilled.cloud
registry checks through the GitHub API.

### Why `STACKS_` and not `CLOUDFLARE_API_TOKEN`

`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` already exist on this
repository as long-lived, broadly-scoped credentials belonging to other
tooling, next to `CLOUDFLARE_EMAIL` and `CLOUDFLARE_ZONE_ID`. Writing those
names here would silently replace them with a token scoped to this
repository's CI.

### One token, one state store

`stacks/distilled-submodules` and `website` both run on this single token, and
that is the point: they share a Cloudflare account, so `Cloudflare.state()`
resolves to the same state-store worker for both. The token therefore carries
the website's needs as well — `Workers Scripts Write` covers its worker and
static assets, and a second policy grants `Zone Read`, `Workers Routes Write`
and `DNS Write` across the account's zones for the `distilled.cloud` and
`main.distilled.cloud` custom domains. No zone id is configured anywhere:
alchemy resolves the zone by name, which is what `Zone Read` is for.

### Why the token needs `Secrets Store Write`

`Cloudflare.state()` keeps the state-store worker's bearer token in the
account-wide Secrets Store. Reading it back means *binding* it to a short-lived
edge-preview worker, and binding is a write — so `Secrets Store Read` is not
enough. With `Read` alone the `edge-preview` call is rejected and every CI
deploy fails.

## Deploying

**Never from CI.** It mints credentials, so it needs privileges no CI run
should hold. Deploy it by hand with an admin profile, and only when rotating
credentials or changing repository settings:

```bash
cd stacks/distilled-monorepo
DISCORD_WEBHOOK_URL=<#releases webhook> \
ALCHEMY_VERSION_BOT_PRIVATE_KEY="$(cat alchemy-version-bot.pem)" \
DISTILLED_REPOS_PAT=<org fine-grained PAT> \
SPEC_MIRROR_APP_CLIENT_ID=<client id> \
SPEC_MIRROR_APP_PRIVATE_KEY="$(cat spec-mirror-app.pem)" \
  pnpm exec alchemy deploy --stage prod --profile <admin profile>
```

Every line above is optional, so a bare deploy is safe and is enough to fix a
missing `ALCHEMY_VERSION_BOT_ID` — that one is a public app id with a default
in `alchemy.run.ts`, not something you supply. Without it the `Generate bot
token` step of `release.yml` and `website.yml` fails with *the 'client-id'
(or deprecated 'app-id') input must be set to a non-empty string*.

### Where the values go

Either exported in the shell, as above, or written to a **gitignored `.env` in
this directory**, which the alchemy CLI loads by default when the command runs
here (`--env-file <path>` selects another file). The process environment wins
over `.env` unless `--env-file` is given, in which case the file wins.

```bash
# stacks/distilled-monorepo/.env
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/…
```

`DISTILLED_REPOS_PAT` is optional, like the secrets above: without it the
repository keeps the `ALCHEMY_GITHUB_TOKEN` it already has. Pass it only to
rotate that token. GitHub has no endpoint for creating PATs, so the stack
cannot mint it.

The admin profile needs Cloudflare permission to *create API tokens* — the
Global API Key, or a token with `User > API Tokens > Write` and
`Account > API Tokens > Write`. A standard "Edit Cloudflare Workers" token
cannot mint other tokens. It also needs admin on `alchemy-run/distilled`, to
converge the repository settings, and on the `distilled-mirror` repositories,
to write their secrets. Its AWS credentials need IAM permission to create a user,
its inline policy and an access key.
