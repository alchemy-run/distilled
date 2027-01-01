# Railway GraphQL error contracts

The native GraphQL generator reads the complete mirrored introspection schema
in memory (`pnpm generate railway`), normalizes it, and applies the RFC 6902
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
`message`, and case-sensitive `messageIncludes`. Matchers score by specificity
(exact `message` scores 4, `messageIncludes` scores 2, `code` scores 1), so a
message-only matcher outranks generic global code matchers (`BAD_USER_INPUT`,
`INTERNAL_SERVER_ERROR`) without pinning Railway's unstable error code; combine
`code` and message only when the code itself disambiguates the failure. Use
`globalErrors` only for errors that apply throughout the graph, such as token
rejection or API throttling. The same model produces both selected-field error
unions and runtime matchers.

Run from the repo root after editing a patch:

```sh
pnpm generate railway
```

Conversion reads the mirrored introspection schema
(`specs/spec-mirror-railway/specs/schema.json`) in memory and fails on stale
JSON pointers, dangling type references, or unknown error tags. The initial
`00-errors` and `10-field-errors` patches seed contracts from the previous
SDK's documented codes, live-tested message matchers, and provider lifecycle
handling; they are not upstream GraphQL schema declarations.

## Flywheel evidence

The following contracts were promoted from observed Alchemy lifecycle failures
or read-only probes. Dates refer to the 2026-09-12 UTC verification run unless
noted. A message-only matcher deliberately avoids pinning an unstable GraphQL
code (or inventing one absent from the captured log) because `message` and
`messageIncludes` already outscore generic code-only global matchers.

| Patch / generated tag | Schema coordinate | Exact wire matcher or observed value | Interpretation and retry choice |
| --- | --- | --- | --- |
| [00-errors.json](00-errors.json): `RailwayRateLimited` | Global | Message contains `creating projects too quickly`, `creating volumes too quickly`, `creating environments too quickly`, `one environment can be created per user every 30s`, or `querying the template marketplace too fast`; no code required. Observed 2026-10-10 on a second `projectCreate` within 30 seconds: HTTP 200, `data: null`, code `BAD_USER_INPUT`, path `["projectCreate"]`, `You are creating projects too quickly. This workspace allows 1 project per 30 seconds. Try again shortly.` Observed 2026-11-09 on a burst of `volumeCreate`: HTTP 200, `data: null`, code `BAD_USER_INPUT`, path `["volumeCreate"]`, `Whoa there pal! You are creating volumes too quickly. Try again in a sec`, trace ID `17873085457680737562`. Observed 2026-11-13 on a second `environmentCreate` within 30 seconds: HTTP 200, code `BAD_USER_INPUT`, path `["environmentCreate"]`, `You are creating environments too quickly. This workspace allows 1 environment per 30 seconds. Try again shortly.`, trace ID `8214199911063030682`. Observed 2026-11-07 on the 121st `templates(first: 50)` page in 30 seconds: HTTP 200, no `data`, code `BAD_USER_INPUT`, path `["templates"]`, `You are querying the template marketplace too fast. Try again in a sec`, trace ID `12008233608484504657`. | Retryable throttling: queries retry with core's bounded policy, and mutations are never resent automatically (create refusals create nothing and carry no `retryAfter`, while an HTTP 429 also decodes as `RailwayRateLimited` with code `RATE_LIMITED`). |
| [00-errors.json](00-errors.json): `RailwayNotFound` | `Query.workspace` (declared by `10-field-errors.json`) | Message contains `Workspace not found`; no code required. Observed twice on 2026-10-09 under code `INTERNAL_SERVER_ERROR` for `workspace(workspaceId: "00000000-0000-0000-0000-000000000000")`: HTTP 200, path `["workspace"]`, trace ID `3460292109618481161` (the first). | The workspace does not exist (observed for an all-zero ID); previously decoded as `RailwayInternalError`. Nonretryable. |
| [00-errors.json](00-errors.json): `RailwayNotFound` | All operations declaring `RailwayNotFound` (observed on `Mutation.environmentPatchCommit`, `Mutation.environmentStageChanges`) | Message contains `not found in this project`; no code required. Observed 2026-11-12 under code `BAD_USER_INPUT` on `environmentPatchCommit`: `Group e84785ba-4db3-46ba-b07f-362a8f131c63 not found in this project` (trace ID `4737198891511527492`) and `Service 00000000-0000-4000-8000-000000000000 not found in this project` (trace ID `4373638279441627630`), and on `environmentStageChanges`: `Service 481fcb27-7401-4fe6-828d-5028c62b275f not found in this project` (trace ID `3142758073972363882`). | A resource or dependency named in the request does not exist in the project; previously misclassified as `RailwayValidationError`. Adds the matcher to the shared `RailwayNotFound` error (covering every operation that declares it). Nonretryable not-found. |
| [00-errors.json](00-errors.json): `RailwayNotFound` | `Query.projectToken` (declared by `10-field-errors.json`) | Message contains `Project Token not found`; no code required. Observed twice on 2026-11-11 under code `INTERNAL_SERVER_ERROR`: HTTP 200, no `data`, `Project Token not found`, trace IDs `9066564132912526932` and `15719222295368677110`. | The project token was deleted or never created; previously decoded as `RailwayInternalError` because `RailwayNotFound` matched `Project not found`. Nonretryable not-found. |
| [00-errors.json](00-errors.json): `RailwayPlanLimitExceeded` | Global | Message contains `buckets in a single project. Upgrade your plan to increase it.` or `reached the limit for custom domains per service on your plan`; no code required. Observed 2026-11-08 on `bucketCreate` in a project holding 100 buckets: `Your plan only allows 100 buckets in a single project. Upgrade your plan to increase it.`, code `BAD_USER_INPUT`, trace ID `3815708047111260745`, decoded as `RailwayValidationError`. Observed 2026-11-03 on the 21st `customDomainCreate` for one service: `You have reached the limit for custom domains per service on your plan. Please upgrade to add more.`, decoded as `RailwayValidationError`; the log did not keep the code. | The workspace plan allows no more buckets in the project or custom domains on the service. Nonretryable quota error: remove an existing resource or upgrade the plan. |
| [00-errors.json](00-errors.json): `RailwayServiceDomainCreateFailed` | `Mutation.serviceDomainCreate` (declared by `10-field-errors.json`) | Message contains `Failed to create service domain`; no code required. Observed 2026-11-23 on `serviceDomainCreate`: code `BAD_USER_INPUT`, path `["serviceDomainCreate"]`, `Failed to create service domain, please try again`, trace ID `5591015243351976477`. | The service instance is not ready for domain creation; previously decoded as `RailwayValidationError` when returned with `BAD_USER_INPUT`. Marked retryable server error: observe existing service domains before retrying. |
| [20-lifecycle-errors.json](20-lifecycle-errors.json): `RailwayOperationInProgress` | `Mutation.tcpProxyDelete` | Code `INTERNAL_SERVER_ERROR` **and** message contains `operation is already in progress`. Previously observed full message: `Cannot delete TCP proxy: an operation is already in progress`. | Promoted from the existing TCP proxy lifecycle check. An earlier operation blocks deletion; marked retryable conflict. Re-observe the proxy and bound any deletion retry. |
| [20-lifecycle-errors.json](20-lifecycle-errors.json): `RailwayServiceInstanceNotFound` | `Mutation.serviceDomainCreate` | Code `INTERNAL_SERVER_ERROR` **and** exact message `ServiceInstance not found`. | Promoted from the existing service-domain lifecycle check. The service instance may not yet be visible; marked retryable not-found. Observe instance/domain state before another create attempt. |
| [30-custom-domain-create.json](30-custom-domain-create.json): `RailwayCustomDomainCreateFailed` | `Mutation.customDomainCreate` | Exact message `Failed to create custom domain, please try again`; no code required. | The custom-domain lifecycle failed during creation. The aggregate log preserved the message but not the raw envelope. Marked retryable server error; first check whether the domain was created, then bound any retry. The response does not establish a domain restriction or entitlement failure. |
| [31-domain-delete-failed.json](31-domain-delete-failed.json): `RailwayDomainDeleteFailed` | `Mutation.customDomainDelete`, `Mutation.serviceDomainDelete` | Exact message `Failed to delete custom domain, please try again` or `Failed to delete service domain, please try again`; no code required. Observed 2026-11-22 under code `BAD_USER_INPUT` on `serviceDomainDelete` and `customDomainDelete` (trace ID `2673243054354834191`). | The domain delete mutation failed intermittently; previously decoded as `RailwayValidationError`. Marked retryable server error: observe whether the domain is already absent before retrying deletion. |
| [40-bigint-wire.json](40-bigint-wire.json): `BigInt` scalar | Scalar `BigInt`, observed at `PrivateNetwork.networkId` | JSON numbers `1538483960` and `3234591130`. | Replaces the legacy string-only mapping with `string \| number`. Numeric serialization is observed; string allowance preserves compatibility with larger integer encodings and is not evidence that Railway returned strings in this probe. Values remain uncoerced. Runtime rejects unsafe/fractional numbers, non-integer strings, and unrelated primitive types. |
| [50-bucket-credentials.json](50-bucket-credentials.json): `RailwayBucketCredentialsNotReady` | `Query.bucketS3Credentials` | Exact message `BucketInstanceCredential not found`; no code required. | Observed immediately after bucket creation. Marked retryable not-found: bounded retries of the read-only credentials query can wait for credentials to appear. This contract is not attached to bucket mutations and does not authorize repeating bucket creation. |
| [60-request-processing.json](60-request-processing.json): `RailwayRequestProcessingError` | Global; the response supplied no field path | Exact message `Problem processing request`. Raw response: HTTP 200, `data: null`, no code/extensions/path (observed on `enableServiceCdn` on 2026-09-12 with trace ID `5527782523421805956`, and on read-only `environment` and `project` queries on 2026-12-02). | Transient gateway failure without a field path; preserve the trace identifier. Marked retryable server error after empirical live query proof (read-only hits recovered on retry and deterministic bad-input reads did not return this message): the GraphQL client retries read-only queries with its bounded policy and never automatically resends mutations. |
| [80-login-session.json](80-login-session.json): `RailwayLoginSessionNotFound` | `Mutation.loginSessionConsume` | Code `BAD_USER_INPUT` **and** message contains `does not exist`. Observed 2026-10-07 after `loginSessionCancel`: `Login session <code> does not exist`, trace ID `724937980177422481`. | The session was cancelled, consumed, or expired; previously misclassified as `RailwayValidationError`. Nonretryable: polling a missing session never yields a token. `loginSessionVerify` returns `false` and `loginSessionCancel` returns `true` for the same session, so neither carries this contract. |
| [83-template-not-found.json](83-template-not-found.json): `RailwayNotFound` | `Query.template` | Message contains `Template not found`; no code required. Observed 2026-11-11 under code `INTERNAL_SERVER_ERROR`: HTTP 200, no `data`, `Template not found`, trace ID `12219920009840718349`. | The template does not exist; previously decoded as `RailwayInternalError`. Nonretryable not-found. |
| [84-invalid-service-name.json](84-invalid-service-name.json): `RailwayInvalidServiceName` | `Mutation.serviceCreate` | Message contains `Invalid service name`; no code required. Observed 2026-11-11 under code `BAD_USER_INPUT`: `Invalid service name: "<name>"`, trace ID `16543240210028536883`. | Railway rejected the service name; previously decoded as `RailwayValidationError`. Nonretryable bad-request error: choose a valid name. |
| [86-name-taken.json](86-name-taken.json): `RailwayNameTaken` | `Mutation.environmentCreate`, `Mutation.serviceCreate`, `Mutation.volumeUpdate` | Message contains `An environment with that name already exists` or `already exists in this project`; no code required. Observed 2026-10-23 under code `BAD_USER_INPUT`: `An environment with that name already exists`, `A service named "svc-a" already exists in this project`; observed 2026-10-20 renaming a volume: `A volume named "<name>" already exists in this project` (deleted volumes keep their name for about 48 hours). | Another environment, service, or volume holds the name; previously `RailwayValidationError`. Nonretryable conflict. Project names may repeat, so `projectCreate` does not carry it. |
| [87-volume-one-per-service.json](87-volume-one-per-service.json): `RailwayServiceHasVolume` | `Mutation.volumeCreate` | Message contains `A service can only have one volume`; no code required. Observed 2026-11-10 on a `volumeCreate` with `serviceId` set to a service that already had a volume: HTTP 200, `data: null`, code `BAD_USER_INPUT`, path `["volumeCreate"]`, `Service <id> would have 2 volumes attached after this patch (<attached>, <new>). A service can only have one volume.`, trace ID `3320918038885003845`; it had decoded as `RailwayValidationError`. | Railway allows one volume per service. Nonretryable conflict. The refused create still made the new volume, detached, so a caller observes the project's volumes before retrying or cleaning up. |
| [88-volume-backup-in-progress.json](88-volume-backup-in-progress.json): `RailwayVolumeBackupInProgress` | `Mutation.volumeInstanceBackupCreate` | Message contains `Backup already in progress` or `This volume is busy (taking a backup)`; no code required. Observed 2026-10-29 creating a backup while another was running on the same volume instance (`Backup already in progress`, decoded as `RailwayValidationError`, code not kept), and observed live 2026-12-02 on `volumeInstanceBackupCreate` under HTTP 200, code `BAD_USER_INPUT`, path `["volumeInstanceBackupCreate"]`: `This volume is busy (taking a backup). Try again once it's ready.` (also previously decoded as `RailwayValidationError`). | A backup is already running on the volume instance. Retryable conflict: observe the backup list and wait for the running backup before creating another. Restore and delete were not observed with either message and do not carry it. |
| [88-volume-backup-in-progress.json](88-volume-backup-in-progress.json): `RailwayVolumeBackupDeletionInProgress` | `Mutation.volumeInstanceBackupDelete` | Message contains `Backup deletion already in progress`; no code required. Observed 2026-10-29 deleting two backups of one volume instance at once; decoded as `RailwayValidationError`, code not kept. | A backup deletion is already running on the volume instance. Retryable conflict: observe the backup list and wait for the running deletion before deleting another. |
| [89-config-write-conflicts.json](89-config-write-conflicts.json): `RailwayIacPartialConflict` | `Mutation.environmentApplyChangeSet` | Message contains `already managed by partial`; no code required. Observed 2026-10-23 on `environmentApplyChangeSet` under code `BAD_USER_INPUT`: `Cannot manage service "svc-a": already managed by partial "probe-a".` | Another config partial owns the IaC address; previously `RailwayValidationError`. Nonretryable conflict: release or transfer the address first. |
| [89-config-write-conflicts.json](89-config-write-conflicts.json): `RailwayStaleEnvironmentBase` | `Mutation.environmentApplyChangeSet`, `Mutation.environmentIacPartialTransfer`, `Mutation.environmentIacPartialRelease` | Code `STALE_ENVIRONMENT_BASE`; no message required. Observed live on 2026-10-30 (decoded as `UnknownGraphQLError` before this patch); the code comes from the Railway TS SDK at 97fdb4f (`src/core/errors.ts:53-57`), and the Railway CLI 5.71.0 sends `baseConfigEtag` on these three fields. | The environment's config moved after the caller read `configEtag`. Nonretryable conflict: resending the same stale etag always fails, so callers must read the environment again and rebuild the write with the new etag. |
| [95-database-password-reset-unreachable.json](95-database-password-reset-unreachable.json): `RailwayDatabaseUnreachable` | `Mutation.databasePasswordReset` | Message contains `Couldn't connect to the database to change its password`; no code required. Observed 2026-11-03 3 s after a MySQL deployed, under code `BAD_USER_INPUT`: `Couldn't connect to the database to change its password: Host '127.0.0.1' is not allowed to connect to this MySQL server. Make sure the service is running and try again.` A subsequent call after startup succeeded. | Railway reaches into the database to change the password and the database was not serving yet; previously `RailwayValidationError`. Retryable server error: the password was not changed, so wait for the database and call again, with a bound. |
| [96-config-file-deprecated.json](96-config-file-deprecated.json): `RailwayConfigFileDeprecated` | `Mutation.serviceInstanceUpdate` | Message contains `Config as Code (railway.json / railway.toml) is deprecated`; no code required. Observed 2026-11-14 under code `BAD_USER_INPUT` on `serviceInstanceUpdate` with `railwayConfigFile: "/railway.json"`: `Config as Code (railway.json / railway.toml) is deprecated. Use Infrastructure as Code (.railway/railway.ts) instead. See https://docs.railway.com/infrastructure-as-code#migrating-from-config-as-code`. | Railway rejected linking a `railway.json` or `railway.toml` file on a service that does not already use Config as Code; previously decoded as `RailwayValidationError`. Nonretryable bad-request error. |
| [97-iac-partials.json](97-iac-partials.json): `IacPartials` scalar | `Environment.iacPartials`, `IacPartialOwnershipResult.iacPartials` | Declared `JSON`; schema describes `"IaC resource address -> partial name for this environment. '*' is the whole-project owner."`; live read on 2026-10-18 returned `{}` and Railway CLI (`src/iac/partial.rs`) decodes both as `BTreeMap<String, String>`. | Replaces `unknown` with `OpaqueScalar<Readonly<Record<string, string>>>` on outputs so callers read the IaC partial ownership map with type safety. |
| [98-database-password-reset-variables.json](98-database-password-reset-variables.json): `DatabasePasswordResetVariables` scalar | `DatabasePasswordResetResponse.updatedVariables` | Declared `JSON!`; live calls on 2026-11-03 against `backboard.railway.com/graphql/v2` on `postgres`, `mysql`, and `mongo` services each returned `rotationInProgress: false` and `updatedVariables` as a flat string-to-string JSON object (`{ "<VAR_NAME>": "<redacted>", ... }`) carrying each updated service variable name to its rendered value (new password and connection URLs); per `rotationInProgress`'s schema description, it is `{}` while an HA rotation is still running. | Replaces `unknown` with `OpaqueScalar<Readonly<Record<string, string>>>` on outputs (or `Redacted.Redacted<Readonly<Record<string, string>>>` when marked sensitive) so callers read the rendered variable map with type safety. |
| [env-config-bucket-group-id.json](env-config-bucket-group-id.json): `EnvironmentConfig` `groupId` on `buckets` | `EnvironmentConfig.buckets[id].groupId` (shared by `Query.environment.config`, `Mutation.environmentPatchCommit`, `Mutation.environmentStageChanges`, `EnvironmentPatch.patch`) | `Bucket.groupId` exists in Railway's GraphQL `schema.json` alongside `Service.groupId`; Railway's official CLI (`railwayapp/cli`, `src/iac/compiler.rs`) writes `bucket["groupId"]` and reads `field_str(bucket, "groupId")` from `EnvironmentConfig`; live calls on 2026-12-20 against `backboard.railway.com/graphql/v2` accepted `environmentPatchCommit` setting and clearing (`null`) `patch.buckets[id].groupId` (HTTP 200) and returned `buckets[id].groupId` in `Query.environment.config`, while `environment.schema.json` declares `groupId` only on `services[id]`. (`groups[id].groupId` is intentionally omitted: a 2026-12-21 live probe returned `BAD_USER_INPUT`: `Invalid patch: groups.<id>: Unrecognized key: "groupId"` on both set and `null` clear, and `Query.environment.config.groups` omits `groupId`.) | Adds optional nullable `groupId?: string \| null \| undefined` to `EnvironmentConfig` `buckets` entries so callers read and commit bucket group membership directly against `EnvironmentConfig`. |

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

The shared name rule marks `String` and `ID` fields named like a secret (`token`,
`secretAccessKey`). [92-not-sensitive.json](92-not-sensitive.json) unmarks the
domain verification tokens, which are published in DNS. Any other scalar output
field that returns a credential (a string or JSON/variable map scalar) is marked
with
`{ "op": "add", "path": "/types/<Type>/fields/<field>/sensitive", "value": true }`
([90-sensitive-fields.json](90-sensitive-fields.json)). The generated type
becomes `Redacted.Redacted<...>`, and the client wraps the value in `Redacted`
when it reads the response. A scalar input field or operation argument that
accepts a secret under a generic name not caught by the shared name rule is
marked with `.../inputFields/<field>/sensitive` or `.../args/<arg>/sensitive`
([91-sensitive-variable-inputs.json](91-sensitive-variable-inputs.json)) so
their generated types become `Redacted.Redacted<T>`, and the client unwraps
`Redacted` values before sending the request.
Conversion rejects the mark on any input or output that is not a scalar;
`EnvironmentVariables` maps and `DatabasePasswordResetResponse.updatedVariables`
are marked in `90-sensitive-fields.json` and
`91-sensitive-variable-inputs.json`, while JSON fields such as
`Environment.config` stay plain.
