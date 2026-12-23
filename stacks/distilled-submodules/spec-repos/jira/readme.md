# spec-mirror-jira

A git mirror of two of Atlassian's Jira Cloud OpenAPI specs. The specs are fetched and committed as JSON files so the repo serves as a versioned snapshot.

| File | Spec | Docs |
| --- | --- | --- |
| `specs/openapi.json` | [Jira Cloud platform REST API v3](https://dac-static.atlassian.com/cloud/jira/platform/swagger-v3.v3.json) | [developer.atlassian.com/cloud/jira/platform/rest/v3](https://developer.atlassian.com/cloud/jira/platform/rest/v3/) |
| `specs/software.json` | [Jira Software Cloud REST API](https://developer.atlassian.com/cloud/jira/software/swagger.v3.json) (boards, sprints, backlogs, epics) | [developer.atlassian.com/cloud/jira/software/rest](https://developer.atlassian.com/cloud/jira/software/rest/intro/) |

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-jira.git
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
