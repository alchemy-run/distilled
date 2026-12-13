/**
 * The one S3 operation `appendObject` sends. Its own module, loaded on first
 * use, so a bundle gets this operation and not the rest of the S3 service.
 */

export { putObject } from "@distilled.cloud/s3";
