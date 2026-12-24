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
| `distilled.otel.Spans(..)`, `Durations(..)`, `Logs` | OpenTelemetry spans, a duration histogram, debug logs |

`core` is the shared runtime, `otel` its telemetry layers, and `grpc` its gRPC and gRPC-Web calls. Every other directory is one SDK, named after its package: `neon`, or `meta-threads` for `@distilled.cloud/meta/threads`. All of them are generated, except a `client.blood` without the `AUTO-GENERATED` line and the tests.

```sh
pnpm generate:blood neon                                    # one SDK, or all of them without a name
node --conditions=bun scripts/compare-blood.ts neon         # does it send what the Effect SDK sends?
cd blood && blood check neon && blood test core otel grpc resend
```

A provider's `OMITTED.md` lists the operations it leaves out, and why. Some clients are open: the generator can't read how the provider signs a request, so you give its `Config` the headers yourself. Their `client.blood` says so.

An API that serves more than one version or service has a namespace for each, so `aws.s3.get_object` and `github.issues.list_for_repo`. A GraphQL operation takes the struct to select:

```blood
@derive(std.Json, distilled.graphql.Selection)
struct Issue { id: str, title: str }

let issue = linear_api.issue<Issue>(linear_api.IssueArgs { id: "ENG-1" })?
```

### What differs from the Effect runtime

- A response is always decoded into its type, so there is no mode that returns a mismatched body unchecked.
- A GraphQL selection is the struct it decodes into (`distilled.graphql.Selection`), not a lazy query plan. The server, not the compiler, checks that its fields exist.
- Core modules with no counterpart, because the language or its packages do the job: the schema runtime and bundle-size helpers, the Workers and Node HTTP/2 transports, protobuf and HPACK codecs, base64, hashing and constant-time comparison.
