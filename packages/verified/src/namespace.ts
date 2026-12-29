/**
 * The company a Verified call acts for, sent as `X-Namespace:
 * /companies/<id>`. The first of these wins:
 *
 * 1. The call's own `namespace` ({@link NamespaceInput}):
 *    `Aml.listProjects({ namespace: "/companies/abc" })`.
 * 2. The credentials' `namespace` (`VERIFIED_NAMESPACE`, or the
 *    `namespace` option of `fromToken` / `fromPassword`), for every call
 *    under that layer.
 *
 * With neither, the request goes out without the header; Verified answers
 * it only for the routes that need no company (`GET /auth/userinfo`).
 */

/**
 * The optional `namespace` every operation input accepts. It sets the
 * company for one call, over the credentials' namespace. It is sent as the
 * `X-Namespace` header, never in the body.
 */
export interface NamespaceInput {
  readonly namespace?: string;
}
