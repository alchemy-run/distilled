/**
 * The operations `layerS3` (`./layer-s3.ts`) loads when the layer is built,
 * apart from the rest of the `management` service: a bundle then keeps these
 * two operations and not all of them.
 */

export { createBucketKey, deleteBucketKey } from "./services/management.ts";
