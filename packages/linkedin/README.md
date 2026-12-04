# @distilled.cloud/linkedin

Effect-native SDK for LinkedIn's [REST API](https://learn.microsoft.com/en-us/linkedin/)
on `api.linkedin.com`, generated from the LinkedIn API documentation.
LinkedIn publishes no OpenAPI document; Microsoft Learn serves every page of
the documentation as Markdown, and the generator reads their sample requests
and responses (and the parameter tables under them) as Rest.li calls.

It has 333 operations across the Marketing and Consumer docs:

- Community Management: posts (create, get, find by author, update, delete,
  batch get), images, videos and documents (initialize, finalize, get),
  comments and reactions, social metadata, organizations and their access
  control lists, page, share and follower statistics, member post analytics.
- Advertising: ad accounts and their users, campaign groups, campaigns,
  creatives, targeting facets, budget pricing, conversions, ad analytics.
- Audiences, events, lead sync, and the other Marketing and Consumer
  products the docs show samples for.
- Sign In with LinkedIn (`getUserinfo`, `getMe`) and the OAuth 2.0 token
  endpoint (`createAccessToken`).

## Installation

```bash
npm install @distilled.cloud/linkedin effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as LinkedIn from "@distilled.cloud/linkedin";

const program = Effect.gen(function* () {
  // The member the token belongs to (scopes `openid profile`).
  const me = yield* LinkedIn.getUserinfo({});

  // The organization pages the member administers (`rw_organization_admin`).
  const acls = yield* LinkedIn.findOrganizationAclsByRoleAssignee({
    role: "ADMINISTRATOR",
    state: "APPROVED",
  });
  const organization = acls.elements?.[0]?.organization ?? `urn:li:person:${me.sub}`;

  // A text post; the new post's URN comes back in the `x-restli-id` header.
  const created = yield* LinkedIn.createPost({
    author: organization,
    commentary: "Posted with Effect",
    visibility: "PUBLIC",
    distribution: { feedDistribution: "MAIN_FEED" },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  });
  const postId = created.xRestliId!;

  // A partial update sends `X-RestLi-Method: PARTIAL_UPDATE`; `_set` is
  // Rest.li's `$set` on the wire.
  yield* LinkedIn.updatePost({
    postId,
    patch: { _set: { commentary: "Edited with Effect" } },
  });

  // A finder: `GET /rest/posts?q=author&author=urn%3Ali%3Aorganization%3A...`.
  const posts = yield* LinkedIn.findPostsByAuthor({ author: organization, count: 10 });

  // Typed failures: a post that does not exist is a NotFound.
  const missing = yield* LinkedIn.getPost({ postId: "urn:li:share:0" }).pipe(
    Effect.map(() => false),
    Effect.catchTag("NotFound", () => Effect.succeed(true)),
  );

  yield* LinkedIn.deletePost({ postId });

  return { postId, recent: posts.elements?.length ?? 0, missing };
});

const LinkedInLive = Layer.mergeAll(FetchHttpClient.layer, LinkedIn.CredentialsFromEnv);

program.pipe(Effect.provide(LinkedInLive), Effect.runPromise);
```

## Auth

`LINKEDIN_ACCESS_TOKEN` is sent as `Authorization: Bearer`. Use a member
(three-legged) or application (two-legged) access token with the scopes the
call needs (`w_member_social`, `w_organization_social`,
`r_organization_social`, `rw_ads`, `r_ads_reporting`, ...). Optional
variables:

- `LINKEDIN_API_VERSION`: the `LinkedIn-Version` header, `YYYYMM`, that the
  versioned `/rest/` endpoints read. The default is `202611`, the version the
  SDK was generated from. LinkedIn supports each version for at least a year.
- `LINKEDIN_API_BASE_URL`: the default is `https://api.linkedin.com`.
- `LINKEDIN_OAUTH_BASE_URL`: where `createAccessToken` goes. The default is
  `https://www.linkedin.com`.

`LinkedIn.fromAccessToken({ accessToken: Redacted.make(token) })` builds the
same layer from values, and `fromAccessToken({})` builds one with no token,
for the token endpoint alone.

Exchange an authorization code for a token, or refresh one, with
`createAccessToken`, which posts a form to `/oauth/v2/accessToken` without
the API's headers:

```ts
const { access_token, expires_in, refresh_token } = yield* LinkedIn.createAccessToken({
  grant_type: "authorization_code",
  code: Redacted.make(code),
  client_id: clientId,
  client_secret: Redacted.make(clientSecret),
  redirect_uri: redirectUri,
});
```

`code`, `client_secret`, `refresh_token` and `access_token` are `Redacted`.

## Rest.li

LinkedIn's API is [Rest.li 2.0](https://linkedin.github.io/rest.li/), and
the SDK speaks it for you:

- Every request carries `X-Restli-Protocol-Version: 2.0.0` and
  `LinkedIn-Version`. A method other than a plain get, get-all, create,
  update or delete (`PARTIAL_UPDATE`, `BATCH_GET`, `BATCH_CREATE`, ...) also
  sends `X-RestLi-Method`.
- Query parameters are encoded as Rest.li data: an array is `List(a,b)`, an
  object `(key:value)`, and every value is percent-encoded, a URN's colons
  included (`author=urn%3Ali%3Aorganization%3A2414183`). Pass plain values,
  arrays and objects.
- Path keys are percent-encoded the same way; a compound key's parts are
  members of their own (`deleteReaction({ actor, entity })`).

Operations are named from the Rest.li method and the path's collections:

| Call | Operation |
| --- | --- |
| `GET /rest/posts/{id}` | `getPost` |
| `GET /rest/posts?ids=List(...)` | `batchGetPosts` |
| `GET /rest/posts?q=author` | `findPostsByAuthor` |
| `POST /rest/posts` | `createPost` |
| `POST /rest/posts/{id}` (`PARTIAL_UPDATE`) | `updatePost` |
| `DELETE /rest/posts/{id}` | `deletePost` |
| `POST /rest/images?action=initializeUpload` | `initializeUploadImage` |
| `GET /rest/socialActions/{id}/comments` | `listSocialActionComments` |

The documentation shows what one call sent or received, not what the API
requires, so every member is optional but path keys, and a field no sample
shows is `unknown`.

## Errors

Failures carry Rest.li's `code` (or OAuth's `error`) as `code` and its
`message` (or `error_description`) as `message`, mapped by HTTP status onto
`BadRequest`, `Unauthorized`, `Forbidden`, `NotFound`, `Conflict`,
`UnprocessableEntity`, `TooManyRequests` and the 5xx classes.
