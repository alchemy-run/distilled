/**
 * The operation the refresh-token layer (`./credentials.ts`) loads on first
 * use, apart from the rest of the service: a bundle then keeps this one
 * operation and not all of them.
 */

export { refreshOAuthToken } from "./services/confluence.ts";
