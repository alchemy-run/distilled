/**
 * The call `./namespace.ts` loads on first use, apart from the rest of the
 * iam service: a bundle then keeps this one operation and not all of them.
 */

import type { Checked } from "@distilled.cloud/core/config";
import { lenient } from "@distilled.cloud/core/response-validation";
import * as Effect from "effect/Effect";
import { Credentials, type Config } from "./credentials.ts";
import { NamespaceLookupFailed } from "./errors.ts";
import { Namespace } from "./namespace.ts";
import { getWhoAmI } from "./unstable-services/iam_v0alpha1.ts";

/** Ask Grafana who these credentials are, whatever the caller provides. */
export const whoami = (config: Checked<Config>) =>
  getWhoAmI({}).pipe(
    Effect.provide(lenient),
    Effect.provideService(Credentials, Effect.succeed(config)),
    // The route has no namespace, so nothing reads this.
    Effect.provideService(
      Namespace,
      Effect.fail(new NamespaceLookupFailed({ message: "whoami has no namespace" })),
    ),
  );
