# spec-mirror-wechat-official-account

A git mirror of the [WeChat Official Account API reference](https://developers.weixin.qq.com/doc/service/api/).
WeChat publishes no OpenAPI document or other machine-readable description of the Official
Accounts Platform API, so the mirror saves the Markdown version of the reference that WeChat
serves for each page (listed in [`llms.txt`](https://developers.weixin.qq.com/doc/llms.txt)):
one page per API, with its call and its query, request and response parameters as JSON tables,
for the [`@distilled.cloud/wechat-official-account`](https://github.com/alchemy-run/distilled)
generator to read.

The reference is written in Chinese; its English pages are a translation that sometimes loses
an inline code span or a table. The mirror keeps both.

- `specs/_manifest.json` — every page, sorted
- `specs/zh/<page>.md` — the reference, in Chinese (`zh/draftbox/draftmanage/api_draft_add.md`)
- `specs/en/<page>.md` — the same page, in English

The service account reference is mirrored: it holds every page of the subscription account
reference and the APIs only service accounts have.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-wechat-official-account.git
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
