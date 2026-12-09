# @distilled.cloud/gcp

Effect-native GCP SDK, generated from Google's Discovery documents. Import a
service module by name and version — the root package is credentials, protocol,
and retry only.

## Installation

```bash
npm install @distilled.cloud/gcp effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Storage from "@distilled.cloud/gcp/storage_v1";
import { CredentialsFromEnv } from "@distilled.cloud/gcp";

const program = Effect.gen(function* () {
  const result = yield* Storage.listBuckets({ project: "acme" });
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  CredentialsFromEnv,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

`CredentialsFromEnv` reads `GOOGLE_ACCESS_TOKEN` (required) and
`GOOGLE_PROJECT_ID` (optional). `fromAccessToken` takes the same values
directly.

### Application Default Credentials

`fromApplicationDefault` finds credentials the way Google's own libraries
do ([AIP-4110](https://google.aip.dev/auth/4110)), so local deploys need no
service account key:

1. the file `GOOGLE_APPLICATION_CREDENTIALS` names;
2. the login from `gcloud auth application-default login`
   (`~/.config/gcloud/application_default_credentials.json`, or
   `$CLOUDSDK_CONFIG`);
3. the attached service account, when running on Google Cloud.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { fromApplicationDefault } from "@distilled.cloud/gcp";
import * as Storage from "@distilled.cloud/gcp/storage_v1";

const Live = Layer.mergeAll(FetchHttpClient.layer, fromApplicationDefault());

Storage.listBuckets({ project: "acme" }).pipe(Effect.provide(Live), Effect.runPromise);
```

- **Files it reads:** user logins (`authorized_user`), service account keys
  (`service_account`), workload identity configs (`external_account`, with a
  `file` or `url` token source), and
  `gcloud auth application-default login --impersonate-service-account`
  (`impersonated_service_account`). An `external_account` with an AWS or
  executable token source fails with a message; use `fromWorkloadIdentity`
  for those.
- **Project:** the `project` option, else `GOOGLE_CLOUD_PROJECT`, else the
  file's `project_id` or `quota_project_id`, else the metadata server.
- **Quota project:** the `quotaProject` option, else
  `GOOGLE_CLOUD_QUOTA_PROJECT`, else the file's `quota_project_id`. It is
  sent as `X-Goog-User-Project`; many APIs require it with user credentials.
  Set it with `gcloud auth application-default set-quota-project <project>`.
- Tokens are cached and refreshed five minutes before they expire. A failed
  refresh fails the operation with `GCPCredentialsError`.
- Node, Bun and workers only, since it reads files. The browser entry leaves
  it out.

Each source is also available on its own: `fromAuthorizedUser`
(client id, secret and refresh token), `fromServiceAccountKey` (email and
PEM private key), and `fromMetadataServer`.

### OAuth 2.0 (Web, Native, Device)

`@distilled.cloud/gcp/OAuth` wraps Google's published OAuth 2.0 endpoints
(`https://accounts.google.com/.well-known/openid-configuration`) on top of
`@distilled.cloud/oauth`: `login()` / `callback()` (via `OAuthTransactionStore`,
enforcing Google's RFC 9207 `iss` parameter), auto-refreshing `GCP.Credentials`
(`GCPOAuth.credentials`), PKCE (`S256`), code exchange, token refresh,
revocation, device authorization, JWT bearer grant, and discovery.

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as OAuth from "@distilled.cloud/oauth";
import * as GCPOAuth from "@distilled.cloud/gcp/OAuth";
import * as Storage from "@distilled.cloud/gcp/storage_v1";

// 1. Start login: store `state` in an HttpOnly cookie and redirect to `url`
const startLogin = GCPOAuth.login({
  scopes: ["openid", "email", "https://www.googleapis.com/auth/cloud-platform"],
  prompt: "consent",
  extraParams: { access_type: "offline" },
});

// 2. Callback: verify `expectedState` + RFC 9207 `iss`, exchange the code, and call GCP
const finishLogin = (callbackUrl: string, stateCookie: string) =>
  Effect.gen(function* () {
    const token = yield* GCPOAuth.callback(callbackUrl, {
      expectedState: stateCookie,
    });

    const buckets = yield* Storage.listBuckets({ project: "my-project" }).pipe(
      Effect.provide(
        GCPOAuth.credentials({
          token,
          project: "my-project",
          onRefresh: (next) => Effect.log(`Refreshed GCP token: ${next.scope ?? ""}`),
        }),
      ),
    );
    return buckets;
  });

// Reads GOOGLE_CLIENT_ID, optional GOOGLE_CLIENT_SECRET, and optional GOOGLE_REDIRECT_URI.
const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  GCPOAuth.OAuthClientFromEnv,
  OAuth.memoryTransactionStore(), // swap for KV / Redis / cookie store in prod
);
```

### Workload identity federation

`fromWorkloadIdentity` authenticates a workload that runs outside Google
Cloud (Vercel, GitHub Actions, AWS, Azure, any OIDC or SAML provider) with no
service account key. It exchanges the platform's token at Google's Security
Token Service, then impersonates a service account if you name one. The
access token is cached and exchanged again five minutes before it expires.

```ts
import { Effect, Layer, Redacted } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { getVercelOidcToken } from "@vercel/oidc";
import { fromWorkloadIdentity } from "@distilled.cloud/gcp";

const Credentials = fromWorkloadIdentity({
  audience:
    "//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/vercel/providers/vercel",
  serviceAccountEmail: "deployer@acme.iam.gserviceaccount.com",
  // An Effect runs again on every exchange, so a short-lived token stays fresh.
  subjectToken: Effect.promise(() => getVercelOidcToken()).pipe(Effect.map(Redacted.make)),
});

const Live = Layer.mergeAll(FetchHttpClient.layer, Credentials);
```

- `audience` is the pool provider's resource name, prefixed with
  `//iam.googleapis.com/`. It is the `audience` field of the file that
  `gcloud iam workload-identity-pools create-cred-config` writes.
- Leave out `serviceAccountEmail` to use the federated token directly; the
  pool's principals then need the IAM roles themselves.
- `subjectTokenType` defaults to `urn:ietf:params:oauth:token-type:jwt`.
  Pass `urn:ietf:params:oauth:token-type:saml2` for SAML.
- `scopes` default to `cloud-platform`, and `tokenLifetimeSeconds` to 3600.
- A failed exchange fails the operation with `GCPCredentialsError`.

### Acting as a Google Workspace user

Some Workspace calls, such as Gmail's send-as settings or creating a shared
drive, only work when a service account acts as a user of the domain
(domain-wide delegation). A Workspace admin first allows the service
account's client ID for the scopes you request. Then pass the user's email as
`subject`:

- with a key file: `fromServiceAccountKey({ clientEmail, privateKey, scopes, subject })`;
- without one: `fromImpersonatedServiceAccount`, which asks IAM Credentials
  to sign the token with the credentials you already have. `source` needs
  `roles/iam.serviceAccountTokenCreator` on the service account.

```ts
import { Effect } from "effect";
import { fromImpersonatedServiceAccount, fromMetadataServer } from "@distilled.cloud/gcp";
import { createUsersSettingsSendAs } from "@distilled.cloud/gcp/gmail_v1";

const asAna = fromImpersonatedServiceAccount({
  source: fromMetadataServer(), // e.g. Cloud Run's own service account
  serviceAccountEmail: "workspace-bot@acme.iam.gserviceaccount.com",
  subject: "ana@example.com",
  scopes: ["https://www.googleapis.com/auth/gmail.settings.sharing"],
});

const program = createUsersSettingsSendAs({
  userId: "ana@example.com",
  sendAsEmail: "sales@example.com",
}).pipe(Effect.provide(asAna));
```

Each layer caches its own token, so keep one layer per user. Without
`subject`, `fromImpersonatedServiceAccount` returns the service account's own
token.

## Uploading files

A method that takes a file (its discovery entry has `mediaUpload`: YouTube's
`videos.insert` and `thumbnails.set`, Cloud Storage's `objects.insert`, Drive's
`files.create`, ...) has a `media` member: bytes, a string, a `Blob`, or a
`Stream` of bytes. `mediaContentType` sets its type; it defaults to the
`Blob`'s own, then `application/octet-stream`. The other members are the
file's metadata.

```ts
import * as YouTube from "@distilled.cloud/gcp/youtube_v3";

const video = yield* YouTube.insertVideos({
  part: ["snippet", "status"],
  snippet: { title: "Launch" },
  status: { privacyStatus: "private" },
  media: Stream.fromReadableStream({ evaluate: () => file.stream(), onError: (e) => e }),
  mediaContentType: "video/mp4",
});

yield* YouTube.setThumbnails({ videoId: video.id!, media: thumbnail, mediaContentType: "image/png" });
```

The SDK picks the upload protocol. When the method takes resumable uploads
and there is metadata, the file is a stream, or it is larger than 8 MiB, it
opens a session (`uploadType=resumable`) and sends the file in 8 MiB chunks;
after a lost answer or a 5xx it asks the session how much arrived and goes
on from there. Otherwise the file goes in one request: as the whole body
(`uploadType=media`) without metadata, or with it in a `multipart/related`
body (`uploadType=multipart`). A stream is sent once: a call with one is
never retried from the start.

### Resuming an upload in another process

The one-call upload keeps its session to itself. To resume an upload after
the process stops, drive the session with `ResumableUpload`: open it, keep its
URI where the next process finds it, then send the file chunk by chunk. Every
chunk but the last is a multiple of 256 KiB (`CHUNK_MULTIPLE`).

```ts
import * as ResumableUpload from "@distilled.cloud/gcp/ResumableUpload";
import * as YouTube from "@distilled.cloud/gcp/youtube_v3";

// No byte of the file is sent yet.
const session = yield* ResumableUpload.open(
  YouTube.insertVideos,
  { part: ["snippet", "status"], snippet: { title: "Launch" }, status: { privacyStatus: "private" } },
  { contentType: "video/mp4", size },
);
yield* save(session.uri);

// In this process or the next: where the session stands, then the rest.
let progress = yield* ResumableUpload.status(YouTube.insertVideos, session, { size });
while (progress._tag === "Incomplete") {
  const bytes = yield* read(progress.next, ResumableUpload.CHUNK_MULTIPLE * 32);
  progress = yield* ResumableUpload.send(YouTube.insertVideos, session, {
    offset: progress.next,
    bytes,
    size,
  });
}
const video = progress.value;
```

`send` and `status` answer `Incomplete` with the next byte the session wants,
or `Complete` with what the method made, as its call would answer it. A
session that answers `404` or `410` fails with `UploadSessionExpired`: open a
new one. A session whose `Location` is neither on the origin it was opened on
nor on a `googleapis.com` host over HTTPS fails `open` with `SdkError`: the
token goes with every chunk. For the same reason, `send` and `status` refuse a
saved `uri` on any other host with `InvalidInput`. Each function sends one request and never retries it; after a lost
answer, ask `status` before sending again.

## Google Workspace

The Workspace APIs ship here: `gmail_v1`, `drive_v3`, `calendar_v3`,
`admin_directory_v1`, `sheets_v4`, `docs_v1`, `chat_v1`, `meet_v2` and the
rest. They were also published as `@distilled.cloud/google-workspace`, which
is retired. To move from it, change the package name in each import:

| `@distilled.cloud/google-workspace` | `@distilled.cloud/gcp` |
| --- | --- |
| `@distilled.cloud/google-workspace/gmail_v1` | `@distilled.cloud/gcp/gmail_v1` |
| `UnknownGoogleWorkspaceError` | `UnknownGCPError` |
| `GoogleWorkspaceParseError` | `GCPParseError` |

`CredentialsFromEnv` and `fromAccessToken` take the same values in both
packages.

## Google Ads

`googleads_v26` is the Google Ads API: accounts, GAQL reporting, campaigns,
ad groups, ads, keywords, assets, recommendations and conversions. Request the
`adwords` scope; a user login needs it at login time
(`gcloud auth application-default login --scopes=https://www.googleapis.com/auth/adwords,https://www.googleapis.com/auth/cloud-platform`).
Google no longer needs a developer token: the access level belongs to the
Google Cloud project of your OAuth client or service account.

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { fromApplicationDefault } from "@distilled.cloud/gcp";
import * as Ads from "@distilled.cloud/gcp/googleads_v26";

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  fromApplicationDefault({ scopes: ["https://www.googleapis.com/auth/adwords"] }),
);

const program = Effect.gen(function* () {
  // Accounts these credentials can reach: ["customers/1234567890", ...]
  const { resourceNames } = yield* Ads.listAccessibleCustomersCustomers({});

  // Reporting: any GAQL query, 10,000 rows per page.
  const report = yield* Ads.searchCustomersGoogleAds({
    customerId: "1234567890",
    loginCustomerId: "9876543210", // only when a manager account calls a client account
    query:
      "SELECT campaign.id, campaign.name, metrics.clicks FROM campaign WHERE segments.date DURING LAST_7_DAYS",
  });

  // Writes: pause a campaign. `validateOnly: true` checks it without applying it.
  yield* Ads.mutateCustomersCampaigns({
    customerId: "1234567890",
    loginCustomerId: "9876543210",
    operations: [
      {
        update: { resourceName: "customers/1234567890/campaigns/111", status: "PAUSED" },
        updateMask: "status",
      },
    ],
  });

  return { resourceNames, rows: report.results ?? [] };
});

program.pipe(Effect.provide(Live), Effect.runPromise);
```

Every operation takes `loginCustomerId` and `linkedCustomerId`, sent as the
`login-customer-id` and `linked-customer-id` headers. Use
`searchCustomersGoogleAds` for reports: `searchStreamCustomersGoogleAds`
returns a JSON array, and its type describes one element.
