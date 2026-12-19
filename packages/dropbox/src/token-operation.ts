/**
 * The operation the refresh-token layer (`./credentials.ts`) loads on first
 * use, apart from the rest of the services: a bundle then keeps the small
 * `auth` module and not every operation.
 */

export { oauth2Token } from "./services/auth.ts";
