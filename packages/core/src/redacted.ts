/**
 * The plain value of a secret given either as text or as a `Redacted`. Its
 * own module, with no dependency beyond `effect/Redacted`, so credential
 * providers and webhook verifiers don't load `sensitive.ts`'s schema walkers.
 */

import * as Redacted from "effect/Redacted";

export const reveal = <A>(value: A | Redacted.Redacted<A>): A =>
  Redacted.isRedacted(value) ? Redacted.value(value) : value;
