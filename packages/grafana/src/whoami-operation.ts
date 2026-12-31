/**
 * The operation `./namespace.ts` loads on first use, apart from the rest of
 * the iam service: a bundle then keeps this one operation and not all of them.
 */

export { getWhoAmI } from "./unstable-services/iam_v0alpha1.ts";
