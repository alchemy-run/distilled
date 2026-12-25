# Distilled for Blood

SDKs for [Blood](https://blood-lang.org), generated from the same patched models as the Effect ones.

> [!WARNING]
> Experimental. Blood is pre-alpha, breaks between releases, and its TLS and cryptography are unaudited. Written against Blood 0.0.19.

```blood
provide { http.DnsLookup, http.ClientFetch(http.ClientFetchConfig.default()), distilled.Defaults, resend.Credentials.Of(resend.Config.from_env()?) } {
    let email = try { resend.get_email(resend.GetEmailRequest { email_id: "em_1" })? } catch {
        resend.EmailNotFound { message, .. } => ...
        resend.ApiError.RestrictedApiKey { .. } => ...
        _ => ?
    }
    resend.list_emails_items(resend.ListEmailsRequest {}) { move email => ... }?
}
```

| Effect | Blood |
| --- | --- |
| `Effect<A, E, R>` | `-> A needs { R } fails { E }` |
| `Layer` / `Effect.provide` | `layer` / `provide { }` |
| `Effect.catchTag("EmailNotFound", ...)` | `catch { resend.EmailNotFound { .. } => ... }` |
| `op.pages(input)`, `op.items(input)` | `op_pages(req) { move page => ... }`, `op_items(req) { move item => ... }` |
| optional and nullable input | `std.FieldPatch<T>`: `.Unchanged`, `.Clear`, `.Set(v)` |

A walk (`_pages`, `_items`) and a stream stop early when their callback fails.

`distilled.Defaults` retries as the Effect SDKs do, records no telemetry, and ignores response keys a type does not declare. Name another layer after it to change one:

| Layer | What it does |
| --- | --- |
| `distilled.Retry.Off`, `distilled.Retry.Of(backoff)` | no retries, or your own policy |
| `distilled.Validation.Of(.Strict)` | an undeclared response key fails the call |
| `distilled.otel.Spans(..)`, `Durations(..)` | OpenTelemetry spans, a duration histogram |
| `distilled.otel.DebugSpans(..)`, `Logs` | what `TelemetryDebug` adds: a span for each try, its request, signing and backoff, and debug log lines |

Every SDK reads the environment variables its Effect twin reads. `Credentials.With(headers)` adds headers to every call a provider makes: a Stripe version, an Inngest environment.

`core` is the shared runtime, `otel` its telemetry layers, and `grpc` its gRPC and gRPC-Web calls. Every other directory is one SDK, named after its package: `neon`, or `meta-threads` for `@distilled.cloud/meta/threads`. All of them are generated, except a `client.blood` without the `AUTO-GENERATED` line, the tests, and the helpers beside them: a Daytona terminal, S3 keys, a GitHub OAuth login.

```sh
pnpm generate:blood neon                                    # one SDK, or all of them without a name
cd blood && blood test core otel grpc resend
```

Blood loads every member of a workspace at once, and all of these are too many. `workspace.blood` lists the shared packages and Resend. Add the SDKs you use, then lock and check them:

```blood
members: ["core", "neon"]
```

```sh
blood pkg lock && blood check neon
```

`scripts/compare-blood.ts` calls an operation of both SDKs with the same input and reports what differs:

```sh
node --conditions=bun scripts/compare-blood.ts neon              # the requests
node --conditions=bun scripts/compare-blood.ts neon --least      # with only the required input
node --conditions=bun scripts/compare-blood.ts neon --responses  # what each status and error body becomes
node --conditions=bun scripts/compare-blood.ts neon --bodies     # what a response decodes into
node --conditions=bun scripts/compare-blood.ts neon --pages      # the walks
node --conditions=bun scripts/compare-blood.ts neon --sign-ins   # every way to sign in
node --conditions=bun scripts/compare-blood.ts neon --settings   # every environment variable
node --conditions=bun scripts/compare-blood.ts neon --spans      # the telemetry
node --conditions=bun scripts/compare-blood.ts neon --logs       # no secret in a debug log
```

An SDK that leaves an operation out lists it, and why, in its `OMITTED.md`.

An API that serves more than one version or service has a namespace for each, so `aws.s3.get_object` and `github.issues.list_for_repo`. A GraphQL operation takes the struct to select:

```blood
@derive(std.Json, distilled.graphql.Selection)
struct Issue { id: str, title: str }

let issue = linear_api.issue<Issue>(linear_api.IssueArgs { id: "ENG-1" })?
```

### What differs from the Effect runtime

- An operation that takes no credentials, such as a sign-up, still names its SDK's `Credentials`. Without any, provide `okta.Credentials.Of(okta.Config.signed_out("https://acme.okta.com"))`. Such a call never signs in.
- Debug spans have no source line of the caller. Blood 0.0.19 has no way to ask for it outside its own library.
- Debug logs show inputs and outputs by their names on the wire. GraphQL calls and the hand-written helpers show theirs too, where the Effect SDKs show only a GraphQL call's name, and nothing of most helpers. Secrets are hidden in all of them, under any alias a selection gives them.
- A response is always decoded into its type, so there is no mode that returns a mismatched body unchecked.
- A GraphQL selection is the struct it decodes into (`distilled.graphql.Selection`), not a lazy query plan. The server, not the compiler, checks that its fields exist.
- Core modules with no counterpart, because the language or its packages do the job: the schema runtime and bundle-size helpers, the Workers and Node HTTP/2 transports, protobuf and HPACK codecs, base64, hashing and constant-time comparison.
