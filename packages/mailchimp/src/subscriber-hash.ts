/**
 * Mailchimp addresses a list member by the MD5 of their lowercased email.
 *
 * Web Crypto has no MD5 and this has to run in a Cloudflare Worker without
 * `node:crypto`, so it uses Effect's MD5, which is plain TypeScript.
 */

import { hex } from "@distilled.cloud/core/crypto";
import { md5 as MD5 } from "effect/crypto/Digest";

const encoder = /*@__PURE__*/ new TextEncoder();

/** Lowercase hex MD5 of the UTF-8 bytes of `input`. */
export const md5 = (input: string): string =>
  // Effect's MD5 runs synchronously; only the SHA algorithms need WebCrypto.
  hex(MD5.implementation!(encoder.encode(input)));

/** The `subscriber_hash` path segment for `email`. */
export const subscriberHash = (email: string): string => md5(email.toLowerCase());
