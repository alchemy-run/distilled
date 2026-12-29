/**
 * The OAuth token operation that `./credentials.ts` loads lazily on first
 * token refresh or client-credentials exchange (AGENTS.md rule 20).
 */

export { createOAuthToken } from "./services/tiktok.ts";
