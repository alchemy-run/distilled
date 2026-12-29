# spec-mirror-ticketco

A git mirror of TicketCo's [OpenAPI specifications](https://ticketco.events/docs/api/index.html).
The API reference is one Swagger UI page that switches between one OpenAPI
3.0 document per component (`/docs/api/<component>/<version>/swagger.json`);
every document the page lists is fetched and committed as JSON so the repo
serves as a versioned snapshot. `specs/_manifest.json` maps each file to its
component name on the page and its download URL.

The mirror is updated every 24 hours and is designed to be used as a stable git submodule.

## Usage as a submodule

```sh
git submodule add https://github.com/distilled-mirror/spec-mirror-ticketco.git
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
