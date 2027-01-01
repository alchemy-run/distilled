# @distilled.cloud/verified-inc

Effect-native [Verified Inc](https://verified.inc) SDK (1-Click Signup,
1-Click Verify and 1-Click Health), generated from the
[Verified Inc API reference](https://docs.verified.inc/reference/api.md).
Verified Inc publishes no OpenAPI document, so the generator reads the
Markdown twin of each reference page (mirrored daily in
`spec-mirror-verified-inc`).

This is Verified Inc of verified.inc, a US identity verification company. The
`@distilled.cloud/verified` package is a different company, Verified of
verified.eu.

It covers every documented endpoint: the client SDK session key, 1-Click
Verify (phone verification), 1-Click Signup (verified identity data),
1-Click Health (insurance lookups, batches and payers) and the network rules
settings. Each documented Verified error code is a typed error on the
operations that return it.

## Installation

```bash
npm install @distilled.cloud/verified-inc effect
```

## Quick start

A signup backend: it sends the user a code by SMS, checks the code the user
typed, then sources the user's verified identity with 1-Click Signup.

```ts
import * as VerifiedInc from "@distilled.cloud/verified-inc";
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Redacted from "effect/Redacted";

// 1. Send the user a code by SMS.
const startVerification = (phone: string) =>
  Effect.gen(function* () {
    const verification = yield* VerifiedInc.createVerification({ channel: "sms", phone });
    yield* VerifiedInc.deliverVerification({ uuid: verification.uuid, format: "code" });
    return verification.uuid;
  });

// 2. Check the code the user typed, then source their verified identity.
const finishSignup = (verificationUuid: string, code: string, birthDate?: string) =>
  Effect.gen(function* () {
    yield* VerifiedInc.verifyCode({ uuid: verificationUuid, code: Redacted.make(code) });
    const { identity } = yield* VerifiedInc.createSignup({
      verificationUuid,
      ...(birthDate ? { birthDate } : {}),
    });
    return { status: "verified" as const, credentials: identity.credentials };
  }).pipe(
    // Verified needs more input from the user, such as a birth date.
    Effect.catchTag("OCE011", (error) =>
      Effect.succeed({ status: "needs-input" as const, inputs: error.additionalInputs }),
    ),
    // The code is wrong or expired.
    Effect.catchTag("OCV001", (error) =>
      Effect.succeed({ status: "wrong-code" as const, attemptsRemaining: error.attemptsRemaining }),
    ),
  );

const Live = Layer.mergeAll(FetchHttpClient.layer, VerifiedInc.CredentialsFromEnv);

startVerification("+12125550010").pipe(Effect.provide(Live), Effect.runPromise);
finishSignup("<verification uuid>", "111111").pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`VERIFIED_INC_API_KEY` is sent as `Authorization: <key>`, with no prefix. Use
the key only on a server: Verified's firewall blocks a key used from a browser
or an app (`ApiKeyUsedClientSide`, HTTP 418). Each key belongs to one
environment. Set `VERIFIED_INC_ENVIRONMENT=sandbox` for a Sandbox key (base
URL `https://core-api.sandbox-verifiedinc.com`, mock data); the default is
`production` (`https://core-api.verified.inc`). Optional
`VERIFIED_INC_API_BASE_URL` overrides the origin.

```ts
VerifiedInc.fromApiKey({ apiKey: Redacted.make("..."), environment: "sandbox" });
```

## Errors

A failure is `{ name, message, code, className, data }`. When `data.errorCode`
is a documented Verified error code, the error is that code's class
(`OCE011`, `OCV001`, `SKE001`, ...), with the `data` members the errors page
lists for it (`additionalInputs`, `attemptsRemaining`, `riskSignals`, ...).
Other failures map by status to core's classes (`BadRequest`, `Unauthorized`,
`Forbidden`, `NotFound`, `TooManyRequests`, ...).

## Not covered

- The `autofill` and `silent` channels of `createVerification`: Verified
  answers them with a `302` whose `Location` the user's device must open. The
  SDK follows redirects itself, so it cannot hand that URL back yet. Use the
  `sms` channel.
- Webhooks (1-Click Health only): no payload types or signature check.
- The `$sort`, `condition[...]` and `metadata[...]` filters of
  `listNetworkRules`.
