/**
 * Shared OAuth 2.0 / 2.1 URL validation helpers (RFC 6749 §3.1/§3.2,
 * RFC 8414 §2, RFC 9728 §2).
 *
 * Enforces HTTPS for all non-loopback hosts, forbids `#fragment` components,
 * and rejects non-http(s) URI schemes so they can never be treated as relative
 * paths.
 */
import * as Effect from "effect/Effect";
import { InvalidInput } from "./errors.ts";

export const isLoopbackHost = (hostname: string): boolean => {
  const lower = hostname.toLowerCase();
  return (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "[::1]" ||
    lower === "::1" ||
    lower.endsWith(".localhost")
  );
};

export const isSecureOAuthUrl = (parsed: URL): boolean =>
  parsed.protocol === "https:" || (parsed.protocol === "http:" && isLoopbackHost(parsed.hostname));

export const hasUrlScheme = (value: string): boolean => /^[a-z][a-z0-9+.-]*:/i.test(value);

export const stripTrailingSlashes = (value: string): string => value.replace(/\/+$/, "");

export const parseOAuthUrl = (
  member: string,
  raw: string,
  options?: { readonly forbidQuery?: boolean; readonly rfc?: string },
): Effect.Effect<URL, InvalidInput> => {
  const parsed = URL.parse(raw);
  if (parsed === null) {
    return Effect.fail(
      new InvalidInput({ member, message: `${member} "${raw}" is not a valid URL` }),
    );
  }
  if (!isSecureOAuthUrl(parsed)) {
    return Effect.fail(
      new InvalidInput({
        member,
        message: `${member} "${raw}" must use https (http is only allowed for loopback hosts)`,
      }),
    );
  }
  if (parsed.hash.length > 0) {
    return Effect.fail(
      new InvalidInput({
        member,
        message: `${member} "${raw}" must not contain a fragment${options?.rfc ? ` (${options.rfc})` : ""}`,
      }),
    );
  }
  if (options?.forbidQuery === true && parsed.search.length > 0) {
    return Effect.fail(
      new InvalidInput({
        member,
        message: `${member} "${raw}" must not contain a query string${options?.rfc ? ` (${options.rfc})` : ""}`,
      }),
    );
  }
  return Effect.succeed(parsed);
};
