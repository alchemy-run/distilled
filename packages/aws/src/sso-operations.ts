/**
 * The operation the SSO token refresh (`./auth.ts`) loads on first use,
 * apart from the rest of the SSO OIDC service: a bundle then keeps this one
 * operation and not all of them.
 */

export { createToken } from "./services/sso-oidc.ts";
