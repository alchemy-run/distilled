/**
 * The operations the refresh-token layer (`./credentials.ts`) and
 * `DropboxOAuth.revoke` (`./oauth.ts`) load on first use, apart from the
 * rest of the services: a bundle then keeps the small `auth` module and not
 * every operation.
 */

export { oauth2Token, tokenRevoke } from "./services/auth.ts";
