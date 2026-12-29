# @distilled.cloud/clawhub

Effect-native ClawHub SDK, generated from https://clawhub.ai/api/v1/openapi.json.

## Installation

```bash
npm install @distilled.cloud/clawhub effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Clawhub from "@distilled.cloud/clawhub";

const program = Effect.gen(function* () {
  const page = yield* Clawhub.listSkills({ limit: 5 });
  const first = page.items?.[0];
  if (!first?.slug) return null;
  return yield* Clawhub.getSkill({
    slug: first.slug,
    ownerHandle: first.ownerHandle ?? undefined,
  });
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Clawhub.CredentialsFromEnv);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

- `CLAWHUB_TOKEN` (optional) — sent as `Authorization: Bearer`. Omit it (or use `Clawhub.anonymous()`) for public catalog reads (skills, packages, plugins, SDK usage, templates feed); set it for higher rate limits and authenticated endpoints (`whoami`, `publishSkill`, `deleteSkill`, `undeleteSkill`).
- `CLAWHUB_API_BASE_URL` (optional) — override the default `https://clawhub.ai` origin.

## Binary downloads and raw files

`downloadSkill`, `downloadPackage`, `downloadPackageArtifact`, `getSkillFile`, and `getPackageFile` stream response bytes as a `BinaryStream` (`res.body`) alongside `res.contentType`. Collect them with `Stream.mkUint8Array(res.body)`.
