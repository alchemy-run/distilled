/**
 * The operation the AppID and AppSecret layer (`./credentials.ts`) loads on
 * first use, apart from the rest of the service: a bundle then keeps this
 * one operation and not all of them.
 */

export { getStableAccessToken } from "./services/official-account.ts";
