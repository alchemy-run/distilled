/**
 * The operation `fromCatalogConfig` (`./credentials.ts`) loads on first use,
 * apart from the rest of the catalog service: a bundle then keeps this one
 * operation and not all of them.
 */

export { getConfig } from "./services/catalog.ts";
