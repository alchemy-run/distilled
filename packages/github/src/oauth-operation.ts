/**
 * The operation `./oauth.ts` loads on first use, apart from the rest of the
 * service: a bundle then keeps this one operation and not all of them.
 */

export { createOauthAccessToken } from "./services/apps.ts";
