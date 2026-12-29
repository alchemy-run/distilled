# @distilled.cloud/gcp

This package is now [`@distilled.cloud/google`](../google/README.md). It
covers every Google API in Google's Discovery directory, not only Google
Cloud, so it has a new name.

`@distilled.cloud/gcp` re-exports every module of `@distilled.cloud/google`,
so existing imports keep working and return the same classes and services:

```ts
import * as Storage from "@distilled.cloud/gcp/storage_v1"; // still works
import * as Storage from "@distilled.cloud/google/storage_v1"; // same module
```

To move, install `@distilled.cloud/google` and change the package name in
each import. The error and service names (`GcpProtocol`, `GCPParseError`,
`UnknownGCPError`, `GCPCredentialsError`) are the same in both packages.
