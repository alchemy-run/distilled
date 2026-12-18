# Railway GraphQL error contracts

The native GraphQL generator reads the complete mirrored introspection schema,
normalizes it to `.generated-graphql/railway.json`, and applies the RFC 6902
files in this directory in filename order.

Patch schema coordinates, not generated TypeScript or baked query documents:

```json
{
  "description": "Record the exact live response and why this tag applies to this field",
  "patches": [
    {
      "op": "add",
      "path": "/errors/ServiceUnavailable",
      "value": {
        "description": "The service resolver is temporarily unavailable.",
        "category": "server",
        "retryable": true,
        "matchers": [{ "code": "SERVICE_UNAVAILABLE" }]
      }
    },
    {
      "op": "add",
      "path": "/types/Project/fields/services/errors/-",
      "value": "ServiceUnavailable"
    }
  ]
}
```

The example tag/code above is illustrative. An actual patch must record the
observed code/message and coordinate. Matchers support exact `code`, exact
`message`, and case-sensitive `messageIncludes`. Combine code and message when
Railway reuses `INTERNAL_SERVER_ERROR`. Use `globalErrors` only for errors that
apply throughout the graph, such as token rejection or API throttling. The
same model produces both selected-field error unions and runtime matchers.

Run from the package directory after editing a patch:

```sh
node --conditions=bun scripts/convert.ts
node --conditions=bun scripts/generate.ts
pnpm exec oxfmt src/graphql.ts .generated-graphql/railway.json patches/graphql
```

Conversion fails on stale JSON pointers, dangling type references, or unknown
error tags. Generation consumes the committed patched model and requires no
mirror checkout. The initial `00-errors` and `10-field-errors` patches seed
contracts from the previous SDK's documented codes, live-tested message
matchers, and provider lifecycle handling; they are not upstream GraphQL
schema declarations.

## Flywheel evidence

The following contracts were promoted from observed Alchemy lifecycle failures
or read-only probes. Dates refer to the 2026-09-12 UTC verification run unless
noted. A message-only matcher deliberately avoids inventing a code that the
captured log did not contain.

| Patch / generated tag | Schema coordinate | Exact wire matcher or observed value | Interpretation and retry choice |
| --- | --- | --- | --- |
| [20-lifecycle-errors.json](20-lifecycle-errors.json): `RailwayOperationInProgress` | `Mutation.tcpProxyDelete` | Code `INTERNAL_SERVER_ERROR` **and** message contains `operation is already in progress`. Previously observed full message: `Cannot delete TCP proxy: an operation is already in progress`. | Promoted from the existing TCP proxy lifecycle check. An earlier operation blocks deletion; marked retryable conflict. Re-observe the proxy and bound any deletion retry. |
| [20-lifecycle-errors.json](20-lifecycle-errors.json): `RailwayServiceInstanceNotFound` | `Mutation.serviceDomainCreate` | Code `INTERNAL_SERVER_ERROR` **and** exact message `ServiceInstance not found`. | Promoted from the existing service-domain lifecycle check. The service instance may not yet be visible; marked retryable not-found. Observe instance/domain state before another create attempt. |
| [30-custom-domain-create.json](30-custom-domain-create.json): `RailwayCustomDomainCreateFailed` | `Mutation.customDomainCreate` | Exact message `Failed to create custom domain, please try again`; no code required. | The custom-domain lifecycle failed during creation. The aggregate log preserved the message but not the raw envelope. Marked retryable server error; first check whether the domain was created, then bound any retry. The response does not establish a domain restriction or entitlement failure. |
| [40-bigint-wire.json](40-bigint-wire.json): `BigInt` scalar | Scalar `BigInt`, observed at `PrivateNetwork.networkId` | JSON numbers `1538483960` and `3234591130`. | Replaces the legacy string-only mapping with `string \| number`. Numeric serialization is observed; string allowance preserves compatibility with larger integer encodings and is not evidence that Railway returned strings in this probe. Values remain uncoerced. Runtime rejects unsafe/fractional numbers, non-integer strings, and unrelated primitive types. |
| [50-bucket-credentials.json](50-bucket-credentials.json): `RailwayBucketCredentialsNotReady` | `Query.bucketS3Credentials` | Exact message `BucketInstanceCredential not found`; no code required. | Observed immediately after bucket creation. Marked retryable not-found: bounded retries of the read-only credentials query can wait for credentials to appear. This contract is not attached to bucket mutations and does not authorize repeating bucket creation. |
| [60-request-processing.json](60-request-processing.json): `RailwayRequestProcessingError` | Global; the response supplied no field path | Exact message `Problem processing request`. Raw response: HTTP 200, `data: null`, no code/extensions/path (observed on `enableServiceCdn` on 2026-09-12 with trace ID `5527782523421805956`, and on read-only `environment` and `project` queries on 2026-12-02). | Transient gateway failure without a field path; preserve the trace identifier. Marked retryable server error after empirical live query proof (read-only hits recovered on retry and deterministic bad-input reads did not return this message): the GraphQL client retries read-only queries with its bounded policy and never automatically resends mutations. |
| [80-login-session.json](80-login-session.json): `RailwayLoginSessionNotFound` | `Mutation.loginSessionConsume` | Code `BAD_USER_INPUT` **and** message contains `does not exist`. Observed 2026-10-07 after `loginSessionCancel`: `Login session <code> does not exist`, trace ID `724937980177422481`. | The session was cancelled, consumed, or expired; previously misclassified as `RailwayValidationError`. Nonretryable: polling a missing session never yields a token. `loginSessionVerify` returns `false` and `loginSessionCancel` returns `true` for the same session, so neither carries this contract. |
| [85-environment-create-rate-limit.json](85-environment-create-rate-limit.json): `RailwayRateLimited` | Global; observed at `Mutation.environmentCreate` | Code `BAD_USER_INPUT` **and** message contains `creating environments too quickly`. Observed 2026-11-13 on the second create within 30s in one project: `You are creating environments too quickly. This workspace allows 1 environment per 30 seconds. Try again shortly.`, trace ID `8214199911063030682`. | The workspace's environment-create throttle; previously misclassified as `RailwayValidationError` because the existing message matcher required `INTERNAL_SERVER_ERROR`. Retryable throttling: wait out the 30s window, then create again. No environment was created by the rejected call. |
| [97-iac-partials.json](97-iac-partials.json): `IacPartials` scalar | `Environment.iacPartials`, `IacPartialOwnershipResult.iacPartials` | Declared `JSON`; schema describes `"IaC resource address -> partial name for this environment. '*' is the whole-project owner."`; live read on 2026-10-18 returned `{}` and Railway CLI (`src/iac/partial.rs`) decodes both as `BTreeMap<String, String>`. | Replaces `unknown` with `OpaqueScalar<Readonly<Record<string, string>>>` on outputs so callers read the IaC partial ownership map with type safety. |
| [98-database-password-reset-variables.json](98-database-password-reset-variables.json): `DatabasePasswordResetVariables` scalar | `DatabasePasswordResetResponse.updatedVariables` | Declared `JSON!`; live calls on 2026-11-03 against `backboard.railway.com/graphql/v2` on `postgres`, `mysql`, and `mongo` services each returned `rotationInProgress: false` and `updatedVariables` as a flat string-to-string JSON object (`{ "<VAR_NAME>": "<redacted>", ... }`) carrying each updated service variable name to its rendered value (new password and connection URLs); per `rotationInProgress`'s schema description, it is `{}` while an HA rotation is still running. | Replaces `unknown` with `OpaqueScalar<Readonly<Record<string, string>>>` on outputs (or `Redacted.Redacted<Readonly<Record<string, string>>>` when marked sensitive) so callers read the rendered variable map with type safety. |

`retryable: true` supplies classification metadata. The native client retries
eligible queries with a bounded policy; it never automatically retries
mutations. Mutation reconcilers must observe cloud state before deciding to
retry, since an error in return-field resolution can follow a successful side
effect.

The pathless processing error has a global **exact-message** contract rather
than a guessed field contract. Its tag names the observed failure while leaving
the underlying cause unknown. Other unmatched pathless responses remain
`UnknownGraphQLError`; selecting a single root does not make a missing path
reliable evidence of where the error originated.

Credential-free fixtures in [`test/graphql.test.ts`](../../test/graphql.test.ts)
preserve the captured response shapes and verify classification scope, trace
retention, scalar representations, and the absence of automatic mutation
retries. The numeric-string BigInt fixture is a compatibility case, explicitly
separate from the observed numeric IDs.

## Sensitive fields

A string field that returns a credential is marked with
`{ "op": "add", "path": "/types/<Type>/fields/<field>/sensitive", "value": true }`
([90-sensitive-fields.json](90-sensitive-fields.json)). The generated type
becomes `Redacted.Redacted<string>`, and the client wraps the value in
`Redacted` when it reads the response. Conversion rejects the mark on an
argument or input field, and on an output field that is not a string scalar,
so fields typed `EnvironmentVariables`
(`variables`, `variablesForServiceDeployment`, `DeploymentSnapshot.variables`)
and JSON fields such as `Environment.config` stay unmarked.
