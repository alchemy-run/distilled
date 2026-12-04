# @distilled.cloud/doppler

Effect-native SDK for the [Doppler API](https://docs.doppler.com/reference).

## Installation

```bash
npm install @distilled.cloud/doppler effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Doppler from "@distilled.cloud/doppler";

const program = Effect.gen(function* () {
  return yield* Stream.runCollect(Doppler.listProjects.items({ per_page: 100 }));
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Doppler.CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Set `DOPPLER_TOKEN` or `DOPPLER_API_KEY` (the former takes precedence).
The optional `DOPPLER_API_BASE_URL` defaults to `https://api.doppler.com`.
`CredentialsFromEnv` uses the shared ConfigProvider-aware readers at layer
setup. Tokens are sent as `Authorization: Bearer`.

Use `Doppler.fromApiKey` with an Effect `Redacted` token for explicitly
provided credentials. Both credential layers validate their configuration
at setup and can fail with `ConfigError`. Custom `Credentials` layers must
call `Doppler.check` before supplying the configuration. An endpoint must be
an HTTP(S) host or origin, without credentials, a path, a query or a fragment.
Hosts without a scheme use HTTPS. The origin is normalized using the shared
Distilled configuration helper.

For a custom configuration source, compose the source with `Doppler.check`
when building the layer, rather than validating again on each request:

```ts
const customCredentials = <E, R>(
  loadConfig: Effect.Effect<Doppler.Config, E, R>,
) =>
  Layer.effect(
    Doppler.Credentials,
    loadConfig.pipe(Effect.flatMap(Doppler.check), Effect.map(Effect.succeed)),
  );
```

The layer retains its configuration source's errors and requirements, and
adds `ConfigError` for invalid Doppler configuration. Once provided, the
operations use the checked configuration without repeating setup validation.

OIDC exchange and token revocation (`authOidc`, `revokeAuth`) and the CLI
login, authorization, roll and revocation operations use the public API
endpoint without a `Credentials` service or an additional bearer header.

## Secret values and downloads

`downloadSecret` is the JSON dictionary operation. Omit `format` or set it
to `"json"`. As with other generated SDK input enums, the type remains open
to strings; use `downloadSecretFile` for other formats. Sensitive values are
redacted by the SDK, including values returned by secret operations, dynamic
secret leases, config-log diffs and change requests. Unwrap a `Redacted` value
only at the boundary where its plaintext is required.
When present, a dynamic lease’s `value` contains an open JSON object. The SDK
returns the whole value redacted; narrow the `unknown` with `Redacted.isRedacted`
before unwrapping it and validating the fields for your integration.
Secret-sharing URLs, including links that contain a decryption password in
their fragment, are also sensitive. Treat them like credentials.

```ts
const secrets = Doppler.downloadSecret({
  project: "example",
  config: "dev",
  format: "json",
});

const envFile = Doppler.downloadSecretFile({
  project: "example",
  config: "dev",
  format: "env",
});
```

Use `downloadSecretFile` for raw downloads in the documented formats (`json`,
`dotnet-json`, `env`, `yaml`, `docker`, `env-no-quotes`). It returns an Effect
byte stream in `body`, with the response media type in `contentType` when
available. Consume the stream without logging its contents. Use
`uploadSecrets` to upload a secrets file. `updateConfigSecretNote` exposes
the legacy config endpoint for project-scoped notes; prefer the project-level
note operation for new clients. Secret update dictionaries accept redacted
values and `null` for deletion.

## Retry safety

Ordinary idempotent reads use the shared default retry policy. Operations
that can create remote state, issue credentials, rotate tokens, or change
secrets via POST/PATCH use one attempt by default. This also applies to
browser challenge generation and secret-list/download operations that may
issue dynamic leases. A lost response does not prove that a write failed.
Reconcile the remote resource or obtain a fresh credential deliberately
instead of blindly replaying the request.

An explicit caller-provided `Doppler.Retry` policy overrides these defaults.
For example, a caller that knows a read will not issue dynamic leases can
opt into a retry policy:

```ts
const values = Doppler.downloadSecret({
  project: "example",
  config: "dev",
  include_dynamic_secrets: false,
}).pipe(Doppler.Retry.policy(Doppler.Retry.makeDefault));
```

## Pagination

Numbered list operations expose `.pages(input)` and `.items(input)` as
Effect Streams. Doppler may return an array without a continuation token:
these streams advance until an empty page or a repeated consecutive
collection, including when an earlier page contains fewer than `per_page`
items. A repeated collection is not emitted again. The ordinary operation
call still retrieves one page.

```ts
const members = Doppler.listGroupMembers.items({ slug: "engineering" });
const identities =
  Doppler.getV3workplaceserviceAccountsserviceAccountServiceAccountIdentities.items({
    service_account: "account-slug",
  });
```

## Resource API

The SDK exposes projects, environments, configs, secrets, groups, roles,
memberships, service accounts, OIDC identities, tokens, integrations, syncs,
webhooks, tags and change-request policies. Rotated secret definitions support
create, get, update and delete. Their integration-specific parameters and
credentials are sensitive JSON documents; pass them as redacted values.
`createIntegrationExternalId` supports generating the external ID before
configuring trust for integrations.

Use `groupsAddMember` and `groupsDeleteMember` to modify individual memberships.
`replaceGroupMembers` replaces the entire group's membership, including
removing omitted members. `getMember` checks membership by HTTP status: a
successful 204 has no group payload. Group operations support workplace roles,
and updating `default_project_role` to `null` restores inherited behavior.

For change-request policies, an `AutoAssignReviewers` rule accepts the
`all` or `matchCount` strategy. To disable automatic assignment, omit the
rule.

Webhook creation accepts `enabled`; create, update, enable and disable return
the webhook resource. Updating a webhook name to `null` clears it. Integration
and rotation configuration accept structured JSON rather than serialized
JSON strings. The integration-member paths follow the official Doppler
Terraform client.

The SDK also exposes the official CLI operations `pingConfig`,
`importTemplate`, `rollCliAuth`, and `initiateMfaRecovery`. Rolling a CLI token
returns sensitive credentials and may invalidate the previous token; it is
not a read-only operation. MFA recovery and template imports also change
remote state.

## Migration

- JSON secret downloads now expose redacted values. Consumers that previously
  expected plaintext strings must unwrap them explicitly at their use boundary.
- Use the streaming file operation for non-dictionary download formats.
- Use the status-only membership operation for existence checks and fetch the
  group separately when its attributes are needed. The old
  `GetMemberResponseGroup*` types described a payload Doppler does not return.
- `revokeAuth` does not require a `Credentials` layer. Share links now
  return redacted values; unwrap them only when intentionally sharing them.
- Explicitly opt into retries only when it is safe to replay the operation.

The verified API surface does not include enumeration of rotated secret
definitions or syncs, or creation/update of dynamic secret definitions.
Dynamic secret leases are supported. Do not infer unsupported operations from
the existence of a related resource.
