# @distilled.cloud/dropbox

Effect-native Dropbox SDK, generated from Dropbox's
[OpenAPI description](https://github.com/dropbox/dropbox-api-spec/blob/main/openapi/openapi.yaml)
of its HTTP API (v2).

There is one module per Dropbox namespace, each behind its own subpath, and
an operation is named by its route in that namespace, as in Dropbox's
documentation: `POST /2/files/list_folder/continue` is
`Files.listFolderContinue`. A route that is a JavaScript reserved word keeps
its capital (`Files.Export`, `FileRequests.Delete`).

| Module | Import | Operations |
| --- | --- | --- |
| Files | `@distilled.cloud/dropbox/files` | 51 |
| Sharing | `@distilled.cloud/dropbox/sharing` | 41 |
| Team (Business admin) | `@distilled.cloud/dropbox/team` | 89 |
| Team log | `@distilled.cloud/dropbox/team-log` | 2 |
| File properties | `@distilled.cloud/dropbox/file-properties` | 16 |
| File requests | `@distilled.cloud/dropbox/file-requests` | 9 |
| Users | `@distilled.cloud/dropbox/users` | 5 |
| Account, Auth, Check, Contacts, OpenID, Paper | `@distilled.cloud/dropbox/account`, `/auth`, `/check`, `/contacts`, `/openid`, `/paper` | 9 |

The package root holds the credentials, errors, protocol and retry policies.

## Installation

```bash
npm install @distilled.cloud/dropbox effect
```

## Quick start

```ts
import { Effect, Layer, Stream } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Dropbox from "@distilled.cloud/dropbox";
import * as Files from "@distilled.cloud/dropbox/files";
import * as Users from "@distilled.cloud/dropbox/users";

const program = Effect.gen(function* () {
  const account = yield* Users.getCurrentAccount({});

  // Content operations take their arguments as `dropboxAPIArg` (the
  // Dropbox-API-Arg header); a download streams the file.
  const uploaded = yield* Files.upload({
    dropboxAPIArg: { path: "/notes/héllo.txt", mode: { _tag: "overwrite" } },
    body: new TextEncoder().encode("Hello from Effect"),
  });

  const download = yield* Files.download({ dropboxAPIArg: { path: "/notes/héllo.txt" } });
  const text = yield* download.body.pipe(Stream.decodeText(), Stream.mkString);

  const first = yield* Files.listFolder({ path: "/notes" });
  const rest = yield* Stream.runCollect(Files.listFolderContinue.items({ cursor: first.cursor }));

  yield* Files.deleteV2({ path: "/notes" });
  return { account: account.account_id, uploaded: uploaded.path_display, text, rest };
});

const Live = Dropbox.CredentialsFromEnv.pipe(Layer.provideMerge(FetchHttpClient.layer));

program.pipe(Effect.provide(Live), Effect.runPromise).then(console.log);
```

## Auth

Every call sends a short-lived access token as `Authorization: Bearer`.

| Variable | Meaning |
| --- | --- |
| `DROPBOX_APP_KEY`, `DROPBOX_APP_SECRET`, `DROPBOX_REFRESH_TOKEN` | The app's key and secret and a refresh token (from an authorization with `token_access_type=offline`). The layer requests an access token at `POST /oauth2/token` and keeps it until 5 minutes before it expires (Dropbox issues them for 4 hours). Leave out the secret for a PKCE app. |
| `DROPBOX_ACCESS_TOKEN` | Instead: an access token minted elsewhere. The layer does not renew it. |
| `DROPBOX_API_BASE_URL`, `DROPBOX_CONTENT_BASE_URL`, `DROPBOX_NOTIFY_BASE_URL` | Optional. Default `https://api.dropboxapi.com`, `https://content.dropboxapi.com` and `https://notify.dropboxapi.com`. |

`Dropbox.fromRefreshToken({ clientId, clientSecret: Redacted.make("..."), refreshToken: Redacted.make("...") })`
and `Dropbox.fromAccessToken({ accessToken: Redacted.make("...") })` build
the same layers from values (`clientId` is the app key, `clientSecret` the
app secret).

The layers check their configuration when they are built: no method, both
methods, an app key without a refresh token, or a base URL that is not
http(s) is a `ConfigError` then. A refused or failed token request fails the
call that needed it with `TokenRequestFailed` and the token endpoint's
`status`.

The RPC operations go to the API host, the content operations (upload,
download, thumbnails, previews) to the content host, and
`Files.listFolderLongpoll` to the notify host without a token, which that
host refuses. `dropboxAPISelectUser`, `dropboxAPISelectAdmin` and
`dropboxAPIPathRoot` on an operation's input set the
`Dropbox-API-Select-User`, `-Select-Admin` and `-Path-Root` headers.

## Pagination

The `/continue` operations whose result has `cursor`, `has_more` and one
list paginate: `.pages({ cursor })` and `.items({ cursor })` send the cursor
back while `has_more` is true. Start from the cursor the first call
returns (`Files.listFolder`, `Files.searchV2`, `Team.membersListV2`, ...).

## Errors

Dropbox answers a malformed request with a plain-text 400 (`BadRequest`), and
an endpoint-specific failure with 409 `{ error_summary, error: { ".tag" } }`
(`Conflict`, whose `message` is `error_summary` and `body` the whole
response). 401, 403, 429 and 5xx are core's classes; 429 and 5xx are
retried.
