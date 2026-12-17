# @distilled.cloud/slack

Effect-native SDK for [slack](https://www.npmjs.com/package/@distilled.cloud/slack).

## Installation

```bash
npm install @distilled.cloud/slack effect
```

## Quick start

```ts
import { Effect, Layer } from "effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Slack from "@distilled.cloud/slack";
import * as Admin from "@distilled.cloud/slack/admin";

const program = Effect.gen(function* () {
  const result = yield* Admin.listAppsActivities({});
  return result;
});

const Live = Layer.mergeAll(
  FetchHttpClient.layer,
  Slack.CredentialsFromEnv,
  Slack.SlackProtocol,
);

program.pipe(Effect.provide(Live), Effect.runPromise);
```

## Auth

Required: `SLACK_BOT_TOKEN`, `SLACK_TOKEN`. Optional: `SLACK_API_URL`. Sent as `Authorization: Bearer`.

## Undocumented methods

Slack's own CLI logs in, installs apps and manages developer sandboxes through methods the reference never lists. They are modeled by hand in `manual-specs/`, from the [CLI's source](https://github.com/slackapi/slack-cli/tree/main/internal/api), and generate like any other operation:

```typescript
import * as Apps from "@distilled.cloud/slack/apps";

// install an app you own and get its tokens, with no consent screen
const { api_access_tokens } = yield* Apps.installDeveloperApp({
  app_id: "A0123456789",
  bot_scopes: ["chat:write"],
});
```

| Operation | Method |
| --- | --- |
| `apps.generateAuthTicket`, `apps.exchangeAuthTicket` | the CLI's login (`/slackauthticket`) |
| `apps.installDeveloperApp`, `apps.uninstallDeveloperApp`, `apps.deleteApp`, `apps.getAppStatus` | `apps.developerInstall` and friends |
| `apps.createApprovalRequest`, `apps.cancelApprovalRequest`, `apps.listApprovalRequests` | `apps.approvals.requests.*` |
| `developer.createSandbox`, `developer.listSandboxes`, `developer.loginSandbox`, `developer.deleteSandbox` | developer sandboxes |
| `developer.addAppCollaborator`, `developer.listAppCollaborators`, … | `developer.apps.owners.*` |

They take the token a CLI login returns, not a bot token. The two login methods take no token and read the `User-Agent`: Slack answers them only for `slack-cli/<version>`. Slack may change any of these without notice.
