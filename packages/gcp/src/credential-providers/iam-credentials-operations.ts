/**
 * The two IAM Credentials operations the credential providers call. Its own
 * module, loaded on first use, so a bundle gets these two operations and
 * not the rest of the service.
 */

export {
  generateAccessTokenProjectsServiceAccounts,
  signJwtProjectsServiceAccounts,
} from "../services/iamcredentials_v1.ts";
