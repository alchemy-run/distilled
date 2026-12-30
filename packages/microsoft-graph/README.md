# @distilled.cloud/microsoft-graph

This package is now [`@distilled.cloud/microsoft`](../microsoft/README.md),
with Microsoft Graph as its `graph` service.

`@distilled.cloud/microsoft-graph` re-exports every module of it, so existing
imports keep working and return the same classes and services:

```ts
import * as Applications from "@distilled.cloud/microsoft-graph/applications"; // still works
import * as Applications from "@distilled.cloud/microsoft/graph/applications"; // same module
```

To move, install `@distilled.cloud/microsoft` and change each import:

| Before | After |
| --- | --- |
| `@distilled.cloud/microsoft-graph` | `@distilled.cloud/microsoft` |
| `@distilled.cloud/microsoft-graph/Credentials` | `@distilled.cloud/microsoft/Credentials` |
| `@distilled.cloud/microsoft-graph/applications` | `@distilled.cloud/microsoft/graph/applications` |

`Errors`, `Protocol`, `Retry` and `Traits` move like `Credentials`. The error
and service names (`MicrosoftGraphProtocol`, `UnknownMicrosoftGraphError`) and
the environment variables are the same in both packages.
