/**
 * The operation the JWT layers (`./credentials.ts`) load on first use, apart
 * from the rest of the service: a bundle then keeps this one operation and
 * not all of them.
 */

export { exchangeToken } from "./services/auth.ts";
