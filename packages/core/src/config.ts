/**
 * Environment configuration for credentials, endpoints and regions: the
 * small part of `effect/Config` that SDKs use, as plain Effects.
 *
 * Every value comes from the fiber's `ConfigProvider`: the one the caller
 * provided, or Effect's default (`ConfigProvider.fromEnv()`, which reads
 * `process.env` and treats an empty variable as unset). Nothing here reads
 * `process.env` itself, so a value means the same thing with or without a
 * provided `ConfigProvider`.
 *
 * A missing variable fails with {@link ConfigError} (with its `key`), which
 * `withDefault`, `option` and `orElse` handle. A `ConfigProvider` that
 * cannot read its source fails with its `SourceError`, which those helpers
 * pass through.
 */

import * as ConfigProvider from "effect/ConfigProvider";
import type { SourceError } from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Redact from "effect/Redacted";
import * as Category from "./category.ts";
import * as Schema from "./schema-lite-typed.ts";

/**
 * Configuration error - missing or invalid configuration. `key` is the
 * configuration value (e.g. an environment variable) when one is missing.
 */
export class ConfigError
  extends /*@__PURE__*/ Schema.TaggedError<ConfigError>()("ConfigError", {
    message: Schema.String,
    key: /*@__PURE__*/ Schema.optional(Schema.String),
  }).pipe(Category.withConfigurationError) {}

declare const checked: unique symbol;

/**
 * A configuration its SDK has checked. `ConfigError` is a setup error: a
 * layer reads and checks what the user configured when the layer is built,
 * and fails there. The SDK's `check(config)` is the one place that returns
 * a `Checked<Config>`, and its `Credentials` service holds one, so the code
 * that builds a request can use the values without checking them again and
 * no call fails for a malformed one. A `Credentials` layer written by hand
 * has to go through `check` too.
 */
export type Checked<Config> = Config & { readonly [checked]: true };

const missingError = (name: string) =>
  new ConfigError({ key: name, message: `Expected ${name} to be set` });

/** The value of `name` from the fiber's `ConfigProvider`, or undefined when unset. */
const lookup = (name: string): Effect.Effect<string | undefined, SourceError> =>
  Effect.flatMap(Effect.service(ConfigProvider.ConfigProvider), (provider) =>
    Effect.map(provider.load([name]), (node) => (node?._tag === "Value" ? node.value : undefined)),
  );

const required = (name: string): Effect.Effect<string, ConfigError | SourceError> =>
  Effect.flatMap(lookup(name), (value) =>
    value === undefined ? Effect.fail(missingError(name)) : Effect.succeed(value),
  );

/**
 * The value of `name`, or `undefined` when it is unset. A `ConfigProvider`
 * that cannot read its source fails with {@link ConfigError}.
 */
export const get = (name: string): Effect.Effect<string | undefined, ConfigError> =>
  Effect.mapError(
    lookup(name),
    (cause) =>
      new ConfigError({ key: name, message: `${name} could not be read: ${cause.message}` }),
  );

/** The string value of environment variable `name`. */
export const String = (name: string): Effect.Effect<string, ConfigError | SourceError> =>
  required(name);

/** The value of `name`, redacted. */
export const Redacted = (
  name: string,
): Effect.Effect<Redact.Redacted<string>, ConfigError | SourceError> =>
  Effect.map(required(name), (value) => Redact.make(value));

/**
 * The failure of a missing value: {@link ConfigError}, matched by its tag
 * (Effect's own config errors share it). `option`, `withDefault` and `orElse` handle
 * only this failure; any other failure of `self` propagates.
 */
type Missed = { readonly _tag: "ConfigError" };

const isMissed = (error: unknown): boolean =>
  typeof error === "object" && error !== null && (error as Missed)._tag === "ConfigError";

const catchMissed = <A, E, R, A2, E2, R2>(
  self: Effect.Effect<A, E, R>,
  f: () => Effect.Effect<A2, E2, R2>,
): Effect.Effect<A | A2, Exclude<E, Missed> | E2, R | R2> =>
  Effect.catchIf(self, isMissed, f) as Effect.Effect<A | A2, Exclude<E, Missed> | E2, R | R2>;

/** The value as an `Option`: `None` when missing. */
export const option = <A, E, R>(
  self: Effect.Effect<A, E, R>,
): Effect.Effect<Option.Option<A>, Exclude<E, Missed>, R> =>
  catchMissed(Effect.map(self, Option.some), () => Effect.succeed(Option.none<A>()));

/** Use `value` when missing. */
export const withDefault =
  <B>(value: B) =>
  <A, E, R>(self: Effect.Effect<A, E, R>): Effect.Effect<A | B, Exclude<E, Missed>, R> =>
    catchMissed(self, () => Effect.succeed(value));

/** Try `that` when missing. */
export const orElse =
  <A2, E2, R2>(that: () => Effect.Effect<A2, E2, R2>) =>
  <A, E, R>(self: Effect.Effect<A, E, R>): Effect.Effect<A | A2, Exclude<E, Missed> | E2, R | R2> =>
    catchMissed(self, that);

export const map =
  <A, B>(f: (a: A) => B) =>
  <E, R>(self: Effect.Effect<A, E, R>): Effect.Effect<B, E, R> =>
    Effect.map(self, f);

/** Read every value of a struct of readers. */
export const all = <const T extends Record<string, Effect.Effect<any, any, any>>>(
  readers: T,
): Effect.Effect<
  { -readonly [K in keyof T]: Effect.Success<T[K]> },
  Effect.Error<T[keyof T]>,
  Effect.Services<T[keyof T]>
> => Effect.all(readers) as any;
