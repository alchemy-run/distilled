# @distilled.cloud/verified

Effect-native [Verified](https://www.verified.io/) SDK, generated from Verified's own API descriptions ([docs](https://docs.verified.eu/)):

- `@distilled.cloud/verified/esign`: the eSign API (envelopes, documents, recipients, signing links), from the Swagger 2.0 reference behind https://docs.verified.eu/docs/api-documentation.
- `@distilled.cloud/verified/aml`: the AML API v3 (projects, persons, assessments, forms, workflows, webhooks), from https://app.verified.eu/api/aml/v1/openapi.json.

## Installation

```bash
npm install @distilled.cloud/verified effect
```

## Quick start

Create an envelope, add a signer, and publish it:

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Verified from "@distilled.cloud/verified";
import * as Esign from "@distilled.cloud/verified/esign";

const program = Effect.gen(function* () {
  const { uid } = yield* Esign.createEnvelopeDescriptorsDefaultEnvelope({});
  const envelope_id = uid!.split("/").pop()!;

  yield* Esign.createEnvelopeRecipient({
    envelope_id,
    givenName: "Ada",
    familyName: "Lovelace",
    email: "ada@example.com",
    language: "en_EN",
    signingMethod: "email",
    role: { action: "sign", label: "Signer", name: "signer" },
  });
  yield* Esign.putEnvelopePublishStatus({ envelope_id, published: true });

  return yield* Esign.getEnvelope({ envelope_id });
});

const Live = Layer.provideMerge(Verified.CredentialsFromEnv, FetchHttpClient.layer);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

The AML API works the same way:

```ts
import * as Aml from "@distilled.cloud/verified/aml";

const projects = yield* Aml.listProjects({});
```

## Auth

Every call sends a JWT as `Authorization: Bearer` and the company it acts
for as `X-Namespace`. `CredentialsFromEnv` reads:

- `VERIFIED_TOKEN`: a token you already have (valid 7 days), or
- `VERIFIED_EMAIL` and `VERIFIED_PASSWORD`: the SDK logs in (`POST /api/auth`)
  on the first call and again a day before the token expires.
- `VERIFIED_NAMESPACE` (optional): the company, `/companies/<id>`.
  `Esign.getAuthUserinfo({})` lists your companies under `roles`.
- `VERIFIED_BASE_URL` (optional): default `https://app.verified.eu/api`.
- `VERIFIED_WITHOUT_IP_LOCK` (optional, `1`): Verified ties a token to the IP
  address that logged in. Set this when calls leave from more than one
  address, such as serverless functions.

A call's own `namespace` wins over the layer's:

```ts
yield* Aml.listProjects({ namespace: "/companies/abc123" });
```

`Verified.fromToken({ token, namespace })` and
`Verified.fromPassword({ email, password, namespace })` build the same layer
from values. Secrets are `Redacted`.
