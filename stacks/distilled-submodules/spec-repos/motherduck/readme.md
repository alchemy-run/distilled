# spec-mirror-motherduck

A git mirror of MotherDuck's API descriptions, fetched and committed as JSON files so the repo serves as a versioned snapshot:

- `specs/openapi.json`: the REST API's [OpenAPI spec](https://api.motherduck.com/docs/specs).
- `specs/mcp-tools.json`: the tools of the remote MCP server (`https://api.motherduck.com/mcp`): each tool's name, description and schemas from its `tools/list`. The server answers 401 without a token, so the workflow passes the `MOTHERDUCK_TOKEN` Actions secret, written by `stacks/distilled-monorepo`.
- `specs/mcp-docs.md`: MotherDuck's [reference](https://motherduck.com/docs/sql-reference/mcp/) for those tools, as the one Markdown file the docs publish. Each tool's page gives its result under "Output schema", which `tools/list` does not declare.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-motherduck.git
```

## Updating specs

From `.meta/`:

```sh
pnpm install
MOTHERDUCK_TOKEN=<token> pnpm run fetch-specs
```

Without `MOTHERDUCK_TOKEN` the MCP tools are skipped and `specs/mcp-tools.json` is left as it is.

---

This repository is managed by the `distilled-submodules` Alchemy stack in
[alchemy-run/distilled](https://github.com/alchemy-run/distilled) (`stacks/distilled-submodules`).
Its scaffolding is generated — edit it there, not here.
