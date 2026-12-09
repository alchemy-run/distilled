import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { AwsServiceErrors } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import { SensitiveString } from "../sensitive.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const ns = /*@__PURE__*/ T.XmlNamespace("http://ecr-public.amazonaws.com/doc/2020-12-02/");
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "ECR PUBLIC",
  serviceShapeName: "SpencerFrontendService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "ecr-public" });
const ver = /*@__PURE__*/ T.ServiceVersion("2020-10-30");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_1();
const rules = /*@__PURE__*/ T.EndpointResolver((p, _) => {
  const { Region, UseDualStack = false, UseFIPS = false, Endpoint } = p;
  const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
    type: "endpoint" as const,
    endpoint: { url: u as string, properties: p, headers: h },
  });
  const err = (m: unknown): T.EndpointResolverResult => ({
    type: "error" as const,
    message: m as string,
  });
  if (Endpoint != null) {
    if (UseFIPS === true) {
      return err("Invalid Configuration: FIPS and custom endpoint are not supported");
    }
    if (UseDualStack === true) {
      return err("Invalid Configuration: Dualstack and custom endpoint are not supported");
    }
    return e(Endpoint);
  }
  if (Region != null) {
    {
      const PartitionResult = _.partition(Region);
      if (PartitionResult != null && PartitionResult !== false) {
        if (UseFIPS === true && UseDualStack === true) {
          if (
            true === _.getAttr(PartitionResult, "supportsFIPS") &&
            true === _.getAttr(PartitionResult, "supportsDualStack")
          ) {
            return e(
              `https://api.ecr-public-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://api.ecr-public-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            if ("aws" === _.getAttr(PartitionResult, "name")) {
              return e(`https://ecr-public.${Region}.api.aws`);
            }
            return e(
              `https://api.ecr-public.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://api.ecr-public.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://api.ecr-public.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "ECRPUBLIC",
  service: "ECRPUBLIC",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AssociationAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<AssociationAlreadyExistsException>()(
    "AssociationAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withAlreadyExistsError) {}
export class AssociationNotFoundException
  extends /*@__PURE__*/ S.TaggedError<AssociationNotFoundException>()(
    "AssociationNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()("ConflictException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class DeletionNotAllowedException
  extends /*@__PURE__*/ S.TaggedError<DeletionNotAllowedException>()(
    "DeletionNotAllowedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class EmptyUploadException
  extends /*@__PURE__*/ S.TaggedError<EmptyUploadException>()("EmptyUploadException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class EntitlementNotFoundException
  extends /*@__PURE__*/ S.TaggedError<EntitlementNotFoundException>()(
    "EntitlementNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ImageAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<ImageAlreadyExistsException>()(
    "ImageAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withAlreadyExistsError) {}
export class ImageDigestDoesNotMatchException
  extends /*@__PURE__*/ S.TaggedError<ImageDigestDoesNotMatchException>()(
    "ImageDigestDoesNotMatchException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ImageNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ImageNotFoundException>()("ImageNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ImageTagAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<ImageTagAlreadyExistsException>()(
    "ImageTagAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withAlreadyExistsError) {}
export class InvalidLayerException
  extends /*@__PURE__*/ S.TaggedError<InvalidLayerException>()("InvalidLayerException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidLayerPartException
  extends /*@__PURE__*/ S.TaggedError<InvalidLayerPartException>()("InvalidLayerPartException", {
    registryId: /*@__PURE__*/ S.optional(S.String),
    repositoryName: /*@__PURE__*/ S.optional(S.String),
    uploadId: /*@__PURE__*/ S.optional(S.String),
    lastValidByteReceived: /*@__PURE__*/ S.optional(S.Number),
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidParameterException
  extends /*@__PURE__*/ S.TaggedError<InvalidParameterException>()("InvalidParameterException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class InvalidTagParameterException
  extends /*@__PURE__*/ S.TaggedError<InvalidTagParameterException>()(
    "InvalidTagParameterException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class LayerAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<LayerAlreadyExistsException>()(
    "LayerAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withAlreadyExistsError) {}
export class LayerPartTooSmallException
  extends /*@__PURE__*/ S.TaggedError<LayerPartTooSmallException>()("LayerPartTooSmallException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class LayersNotFoundException
  extends /*@__PURE__*/ S.TaggedError<LayersNotFoundException>()("LayersNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class LimitExceededException
  extends /*@__PURE__*/ S.TaggedError<LimitExceededException>()("LimitExceededException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withThrottlingError, C.withRetryableError) {}
export class PublisherReportNotFoundException
  extends /*@__PURE__*/ S.TaggedError<PublisherReportNotFoundException>()(
    "PublisherReportNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ReferencedImagesNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ReferencedImagesNotFoundException>()(
    "ReferencedImagesNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class RegistryNotFoundException
  extends /*@__PURE__*/ S.TaggedError<RegistryNotFoundException>()("RegistryNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class RepositoryAlreadyExistsException
  extends /*@__PURE__*/ S.TaggedError<RepositoryAlreadyExistsException>()(
    "RepositoryAlreadyExistsException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withAlreadyExistsError) {}
export class RepositoryCatalogDataNotFoundException
  extends /*@__PURE__*/ S.TaggedError<RepositoryCatalogDataNotFoundException>()(
    "RepositoryCatalogDataNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class RepositoryNotEmptyException
  extends /*@__PURE__*/ S.TaggedError<RepositoryNotEmptyException>()(
    "RepositoryNotEmptyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class RepositoryNotFoundException
  extends /*@__PURE__*/ S.TaggedError<RepositoryNotFoundException>()(
    "RepositoryNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class RepositoryPolicyNotFoundException
  extends /*@__PURE__*/ S.TaggedError<RepositoryPolicyNotFoundException>()(
    "RepositoryPolicyNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class ScanNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ScanNotFoundException>()("ScanNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ServerException
  extends /*@__PURE__*/ S.TaggedError<ServerException>()("ServerException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class TooManyTagsException
  extends /*@__PURE__*/ S.TaggedError<TooManyTagsException>()("TooManyTagsException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class UnsupportedCommandException
  extends /*@__PURE__*/ S.TaggedError<UnsupportedCommandException>()(
    "UnsupportedCommandException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class UploadNotFoundException
  extends /*@__PURE__*/ S.TaggedError<UploadNotFoundException>()("UploadNotFoundException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()("ValidationException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export type RegistryId = string;
export type RepositoryName = string;
export type RepositoryType = "FREE" | "PREMIUM" | (string & {});
export interface AssociateRepositoriesRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType: RepositoryType;
  associatedRepositoryName: string;
  associatedRepositoryType: RepositoryType;
}
export interface AssociateRepositoriesResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  associatedRepositoryName?: string | undefined;
  associatedRepositoryType?: RepositoryType | undefined;
}
export type RegistryIdOrAlias = string;
export type BatchedOperationLayerDigest = string;
export type BatchedOperationLayerDigestList = string[];
export interface BatchCheckLayerAvailabilityRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  layerDigests: string[];
}
export type LayerDigest = string;
export type LayerAvailability = "AVAILABLE" | "UNAVAILABLE" | (string & {});
export type LayerSizeInBytes = number;
export type MediaType = string;
export interface Layer {
  layerDigest?: string | undefined;
  layerAvailability?: LayerAvailability | undefined;
  layerSize?: number | undefined;
  mediaType?: string | undefined;
}
export type LayerList = Layer[];
export type LayerFailureCode = "InvalidLayerDigest" | "MissingLayerDigest" | (string & {});
export type LayerFailureReason = string;
export interface LayerFailure {
  layerDigest?: string | undefined;
  failureCode?: LayerFailureCode | undefined;
  failureReason?: string | undefined;
}
export type LayerFailureList = LayerFailure[];
export interface BatchCheckLayerAvailabilityResponse {
  layers?: Layer[] | undefined;
  failures?: LayerFailure[] | undefined;
}
export type ImageDigest = string;
export type ImageTag = string;
export interface ImageIdentifier {
  imageDigest?: string | undefined;
  imageTag?: string | undefined;
}
export type ImageIdentifierList = ImageIdentifier[];
export interface BatchDeleteImageRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  imageIds: ImageIdentifier[];
}
export type ImageFailureCode =
  | "InvalidImageDigest"
  | "InvalidImageTag"
  | "ImageTagDoesNotMatchDigest"
  | "ImageNotFound"
  | "MissingDigestAndTag"
  | "ImageReferencedByManifestList"
  | "KmsError"
  | "ImageNotEligibleForDeletion"
  | (string & {});
export type ImageFailureReason = string;
export interface ImageFailure {
  imageId?: ImageIdentifier | undefined;
  failureCode?: ImageFailureCode | undefined;
  failureReason?: string | undefined;
}
export type ImageFailureList = ImageFailure[];
export interface BatchDeleteImageResponse {
  imageIds?: ImageIdentifier[] | undefined;
  failures?: ImageFailure[] | undefined;
}
export type UploadId = string;
export type LayerDigestList = string[];
export interface CompleteLayerUploadRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  uploadId: string;
  layerDigests: string[];
}
export interface CompleteLayerUploadResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  uploadId?: string | undefined;
  layerDigest?: string | undefined;
}
export type RepositoryDescription = string;
export type Architecture = string;
export type ArchitectureList = string[];
export type OperatingSystem = string;
export type OperatingSystemList = string[];
export type LogoImageBlob = Uint8Array;
export type AboutText = string;
export type UsageText = string;
export type RepositoryCategory =
  | "BASE_IMAGES"
  | "APPLICATION_RUNTIMES"
  | "DATABASES"
  | "AI_ML"
  | "NETWORKING"
  | "SECURITY"
  | "MONITORING"
  | "CI_CD_TOOLS"
  | "KUBERNETES_EXTENSIONS"
  | "WEB_SERVERS"
  | "STREAMING"
  | (string & {});
export type CategoryList = RepositoryCategory[];
export interface RepositoryCatalogDataInput {
  description?: string | undefined;
  architectures?: string[] | undefined;
  operatingSystems?: string[] | undefined;
  logoImageBlob?: Uint8Array | undefined;
  aboutText?: string | undefined;
  usageText?: string | undefined;
  categories?: RepositoryCategory[] | undefined;
}
export type MarketplaceProductId = string;
export type MarketplaceProductIdList = string[];
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key?: string | undefined;
  Value?: string | undefined;
}
export type TagList = Tag[];
export interface CreatePremiumRepositoryRequest {
  repositoryName: string;
  catalogData?: RepositoryCatalogDataInput | undefined;
  marketplaceProducts: string[];
  tags?: Tag[] | undefined;
}
export type Arn = string;
export type Url = string;
export type CreationTimestamp = Date;
export interface AssociatedRepository {
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
}
export type AssociatedRepositoryList = AssociatedRepository[];
export type RepositoryState = "DRAFT" | "AVAILABLE" | "HIDDEN" | (string & {});
export interface PremiumRepository {
  repositoryArn?: string | undefined;
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryUri?: string | undefined;
  createdAt?: Date | undefined;
  marketplaceProducts?: string[] | undefined;
  associatedRepositories?: AssociatedRepository[] | undefined;
  state?: RepositoryState | undefined;
}
export type ResourceUrl = string;
export type MarketplaceCertified = boolean;
export type RepositoryBadge = "FIPS" | "STIG" | "SIGNED" | "SBOM" | "CIS" | (string & {});
export type BadgeList = RepositoryBadge[];
export type RepositoryArtifactType = "IMAGE" | "HELM" | (string & {});
export type RepositoryArtifactTypeList = RepositoryArtifactType[];
export interface RepositoryCatalogData {
  description?: string | undefined;
  architectures?: string[] | undefined;
  operatingSystems?: string[] | undefined;
  logoUrl?: string | undefined;
  aboutText?: string | undefined;
  usageText?: string | undefined;
  marketplaceCertified?: boolean | undefined;
  categories?: RepositoryCategory[] | undefined;
  badges?: RepositoryBadge[] | undefined;
  artifactTypes?: RepositoryArtifactType[] | undefined;
}
export interface CreatePremiumRepositoryResponse {
  premiumRepository?: PremiumRepository | undefined;
  catalogData?: RepositoryCatalogData | undefined;
}
export interface CreateRepositoryRequest {
  repositoryName: string;
  catalogData?: RepositoryCatalogDataInput | undefined;
  tags?: Tag[] | undefined;
}
export interface Repository {
  repositoryArn?: string | undefined;
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryUri?: string | undefined;
  createdAt?: Date | undefined;
  associatedRepositories?: AssociatedRepository[] | undefined;
}
export interface CreateRepositoryResponse {
  repository?: Repository | undefined;
  catalogData?: RepositoryCatalogData | undefined;
}
export interface DeletePremiumRepositoryRequest {
  registryId?: string | undefined;
  repositoryName: string;
}
export interface DeletePremiumRepositoryResponse {
  premiumRepository?: PremiumRepository | undefined;
}
export interface DeletePremiumRepositoryPolicyRequest {
  registryId?: string | undefined;
  repositoryName: string;
}
export type RepositoryPolicyText = string;
export interface DeletePremiumRepositoryPolicyResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  policyText?: string | undefined;
}
export type ForceFlag = boolean;
export interface DeleteRepositoryRequest {
  registryId?: string | undefined;
  repositoryName: string;
  force?: boolean | undefined;
}
export interface DeleteRepositoryResponse {
  repository?: Repository | undefined;
}
export interface DeleteRepositoryPolicyRequest {
  registryId?: string | undefined;
  repositoryName: string;
}
export interface DeleteRepositoryPolicyResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  policyText?: string | undefined;
}
export type RegistryAliasName = string;
export type NextToken = string;
export type MaxResults = number;
export interface DescribeEntitledImagesRequest {
  repositoryName: string;
  registryAlias: string;
  imageIds?: ImageIdentifier[] | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type ImageTagList = string[];
export type ImageSizeInBytes = number;
export type PushTimestamp = Date;
export type ImageStatus = "ACTIVE" | "DEPRECATED" | (string & {});
export interface EntitledImageDetail {
  repositoryName?: string | undefined;
  imageDigest?: string | undefined;
  imageTags?: string[] | undefined;
  imageSizeInBytes?: number | undefined;
  imagePushedAt?: Date | undefined;
  imageManifestMediaType?: string | undefined;
  artifactMediaType?: string | undefined;
  imageStatus?: ImageStatus | undefined;
  scheduledDeletionAt?: Date | undefined;
}
export type EntitledImageDetailList = EntitledImageDetail[];
export interface DescribeEntitledImagesResponse {
  repositoryName?: string | undefined;
  registryAlias?: string | undefined;
  imageDetails: EntitledImageDetail[];
  nextToken?: string | undefined;
}
export interface DescribeEntitledImageTagsRequest {
  repositoryName: string;
  registryAlias: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ReferencedImageDetail {
  imageDigest?: string | undefined;
  imageSizeInBytes?: number | undefined;
  imagePushedAt?: Date | undefined;
  imageManifestMediaType?: string | undefined;
  artifactMediaType?: string | undefined;
  imageStatus?: ImageStatus | undefined;
  scheduledDeletionAt?: Date | undefined;
}
export interface EntitledImageTagDetail {
  imageTag?: string | undefined;
  createdAt?: Date | undefined;
  imageDetail?: ReferencedImageDetail | undefined;
}
export type EntitledImageTagDetailList = EntitledImageTagDetail[];
export interface DescribeEntitledImageTagsResponse {
  repositoryName?: string | undefined;
  registryAlias?: string | undefined;
  imageTagDetails: EntitledImageTagDetail[];
  nextToken?: string | undefined;
}
export interface DescribeEntitledRepositoriesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type RegistryDisplayName = string;
export interface EntitledRepository {
  registryAlias?: string | undefined;
  repositoryName?: string | undefined;
  repositoryArn?: string | undefined;
  repositoryUri?: string | undefined;
  state?: RepositoryState | undefined;
  entitledViaProductId?: string | undefined;
  registryDisplayName?: string | undefined;
}
export type EntitledRepositoryList = EntitledRepository[];
export interface DescribeEntitledRepositoriesResponse {
  repositories: EntitledRepository[];
  nextToken?: string | undefined;
}
export interface DescribeImagesRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  imageIds?: ImageIdentifier[] | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ImageDetail {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  imageDigest?: string | undefined;
  imageTags?: string[] | undefined;
  imageSizeInBytes?: number | undefined;
  imagePushedAt?: Date | undefined;
  imageManifestMediaType?: string | undefined;
  artifactMediaType?: string | undefined;
  subjectManifestDigest?: string | undefined;
  imageStatus?: ImageStatus | undefined;
  scheduledDeletionAt?: Date | undefined;
}
export type ImageDetailList = ImageDetail[];
export interface DescribeImagesResponse {
  imageDetails?: ImageDetail[] | undefined;
  nextToken?: string | undefined;
}
export type HundredMaxResults = number;
export interface DescribeImageScanFindingsRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  imageId: ImageIdentifier;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type ScanStatus =
  | "FAILED"
  | "UNSUPPORTED_IMAGE"
  | "ACTIVE"
  | "COMPLETE"
  | "PENDING"
  | "SCAN_ELIGIBILITY_EXPIRED"
  | "FINDINGS_UNAVAILABLE"
  | (string & {});
export type ScanStatusDescription = string;
export interface ImageScanStatus {
  status?: ScanStatus | undefined;
  description?: string | undefined;
}
export type ScanTimestamp = Date;
export type VulnerabilitySourceUpdateTimestamp = Date;
export type FindingSeverity =
  | "INFORMATIONAL"
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL"
  | "UNDEFINED"
  | (string & {});
export type SeverityCount = number;
export type FindingSeverityCounts = { [key in FindingSeverity]?: number | undefined };
export type FindingId = string;
export type FindingDescription = string;
export type BaseScore = number;
export type ScoringVector = string;
export type Source = string;
export type Version = string;
export interface CvssScore {
  baseScore?: number | undefined;
  scoringVector?: string | undefined;
  source?: string | undefined;
  version?: string | undefined;
}
export type CvssScoreList = CvssScore[];
export type ReferenceUrlsList = string[];
export type RelatedVulnerability = string;
export type RelatedVulnerabilitiesList = string[];
export type Severity = string;
export type VulnerabilityId = string;
export type Arch = string;
export type Epoch = number;
export type FilePath = string;
export type VulnerablePackageName = string;
export type PackageManager = string;
export type Release = string;
export type SourceLayerHash = string;
export type FixedInVersion = string;
export interface VulnerablePackage {
  arch?: string | undefined;
  epoch?: number | undefined;
  filePath?: string | undefined;
  name?: string | undefined;
  packageManager?: string | undefined;
  release?: string | undefined;
  sourceLayerHash?: string | undefined;
  version?: string | undefined;
  fixedInVersion?: string | undefined;
}
export type VulnerablePackagesList = VulnerablePackage[];
export interface PackageVulnerabilityDetails {
  cvss?: CvssScore[] | undefined;
  referenceUrls?: string[] | undefined;
  relatedVulnerabilities?: string[] | undefined;
  source?: string | undefined;
  sourceUrl?: string | undefined;
  vendorCreatedAt?: Date | undefined;
  vendorSeverity?: string | undefined;
  vendorUpdatedAt?: Date | undefined;
  vulnerabilityId?: string | undefined;
  vulnerablePackages?: VulnerablePackage[] | undefined;
}
export type RecommendationText = string;
export interface Recommendation {
  url?: string | undefined;
  text?: string | undefined;
}
export interface Remediation {
  recommendation?: Recommendation | undefined;
}
export type Author = string;
export type ImageTagsList = string[];
export type Platform = string;
export interface ContainerImageDetails {
  architecture?: string | undefined;
  author?: string | undefined;
  imageHash?: string | undefined;
  imageTags?: string[] | undefined;
  platform?: string | undefined;
  pushedAt?: Date | undefined;
  registry?: string | undefined;
  repositoryName?: string | undefined;
}
export interface ResourceDetails {
  containerImage?: ContainerImageDetails | undefined;
}
export type Type = string;
export interface Resource {
  details?: ResourceDetails | undefined;
  type?: string | undefined;
}
export type ResourceList = Resource[];
export type Score = number;
export type Metric = string;
export type Reason = string;
export interface CvssScoreAdjustment {
  metric?: string | undefined;
  reason?: string | undefined;
}
export type CvssScoreAdjustmentList = CvssScoreAdjustment[];
export interface CvssScoreDetails {
  adjustments?: CvssScoreAdjustment[] | undefined;
  score?: number | undefined;
  scoreSource?: string | undefined;
  scoringVector?: string | undefined;
  version?: string | undefined;
}
export interface ScoreDetails {
  cvss?: CvssScoreDetails | undefined;
}
export type Status = string;
export type Title = string;
export type FixAvailable = string;
export type ExploitAvailable = string;
export interface ImageScanFinding {
  awsAccountId?: string | undefined;
  findingId?: string | undefined;
  description?: string | undefined;
  firstObservedAt?: Date | undefined;
  lastObservedAt?: Date | undefined;
  packageVulnerabilityDetails?: PackageVulnerabilityDetails | undefined;
  remediation?: Remediation | undefined;
  resources?: Resource[] | undefined;
  score?: number | undefined;
  scoreDetails?: ScoreDetails | undefined;
  severity?: string | undefined;
  status?: string | undefined;
  title?: string | undefined;
  type?: string | undefined;
  updatedAt?: Date | undefined;
  fixAvailable?: string | undefined;
  exploitAvailable?: string | undefined;
}
export type ImageScanFindingList = ImageScanFinding[];
export interface ImageScanFindings {
  imageScanCompletedAt?: Date | undefined;
  vulnerabilitySourceUpdatedAt?: Date | undefined;
  findingSeverityCounts?: { [key: string]: number | undefined } | undefined;
  findings?: ImageScanFinding[] | undefined;
}
export interface DescribeImageScanFindingsResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  imageId?: ImageIdentifier | undefined;
  imageScanStatus: ImageScanStatus;
  imageScanFindings?: ImageScanFindings | undefined;
  nextToken?: string | undefined;
}
export interface DescribeImageTagsRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface ImageTagDetail {
  imageTag?: string | undefined;
  createdAt?: Date | undefined;
  imageDetail?: ReferencedImageDetail | undefined;
}
export type ImageTagDetailList = ImageTagDetail[];
export interface DescribeImageTagsResponse {
  imageTagDetails?: ImageTagDetail[] | undefined;
  nextToken?: string | undefined;
}
export type RepositoryNameList = string[];
export interface DescribePremiumRepositoriesRequest {
  registryId?: string | undefined;
  repositoryNames?: string[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type PremiumRepositoryList = PremiumRepository[];
export interface DescribePremiumRepositoriesResponse {
  repositories: PremiumRepository[];
  nextToken?: string | undefined;
}
export interface DescribeRegistriesRequest {
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type RegistryVerified = boolean;
export type RegistryAliasStatus = "ACTIVE" | "PENDING" | "REJECTED" | (string & {});
export type PrimaryRegistryAliasFlag = boolean;
export type DefaultRegistryAliasFlag = boolean;
export interface RegistryAlias {
  name: string;
  status: RegistryAliasStatus;
  primaryRegistryAlias: boolean;
  defaultRegistryAlias: boolean;
}
export type RegistryAliasList = RegistryAlias[];
export type RegistryPremiumStatus = "ENABLED" | "DISABLED" | (string & {});
export interface Registry {
  registryId: string;
  registryArn: string;
  registryUri: string;
  verified: boolean;
  aliases: RegistryAlias[];
  premiumStatus?: RegistryPremiumStatus | undefined;
  premiumRegistryUri?: string | undefined;
}
export type RegistryList = Registry[];
export interface DescribeRegistriesResponse {
  registries: Registry[];
  nextToken?: string | undefined;
}
export interface DescribeRepositoriesRequest {
  registryId?: string | undefined;
  repositoryNames?: string[] | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export type RepositoryList = Repository[];
export interface DescribeRepositoriesResponse {
  repositories?: Repository[] | undefined;
  nextToken?: string | undefined;
}
export interface DisassociateRepositoriesRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType: RepositoryType;
  associatedRepositoryName: string;
  associatedRepositoryType: RepositoryType;
}
export interface DisassociateRepositoriesResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  associatedRepositoryName?: string | undefined;
  associatedRepositoryType?: RepositoryType | undefined;
}
export interface GetAuthorizationTokenRequest {}
export type Base64 = string;
export type ExpirationTimestamp = Date;
export interface AuthorizationData {
  authorizationToken?: string | redacted.Redacted<string> | undefined;
  expiresAt?: Date | undefined;
}
export interface GetAuthorizationTokenResponse {
  authorizationData?: AuthorizationData | undefined;
}
export type PublisherReportId = string;
export interface GetDownloadUrlForPublisherReportRequest {
  reportId: string;
}
export interface GetDownloadUrlForPublisherReportResponse {
  reportId: string;
  downloadUrl: string;
}
export interface GetPremiumRepositoryCatalogDataRequest {
  registryId?: string | undefined;
  repositoryName: string;
}
export interface GetPremiumRepositoryCatalogDataResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  catalogData?: RepositoryCatalogData | undefined;
}
export interface GetPremiumRepositoryPolicyRequest {
  registryId?: string | undefined;
  repositoryName: string;
}
export interface GetPremiumRepositoryPolicyResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  policyText?: string | undefined;
}
export interface GetRegistryCatalogDataRequest {}
export type RegistryDescription = string;
export interface RegistryCatalogData {
  displayName?: string | undefined;
  description?: string | undefined;
  logoUrl?: string | undefined;
}
export interface GetRegistryCatalogDataResponse {
  registryCatalogData: RegistryCatalogData;
}
export interface GetRepositoryCatalogDataRequest {
  registryId?: string | undefined;
  repositoryName: string;
}
export interface GetRepositoryCatalogDataResponse {
  catalogData?: RepositoryCatalogData | undefined;
}
export interface GetRepositoryPolicyRequest {
  registryId?: string | undefined;
  repositoryName: string;
}
export interface GetRepositoryPolicyResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  policyText?: string | undefined;
}
export interface InitiateLayerUploadRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
}
export type PartSize = number;
export interface InitiateLayerUploadResponse {
  uploadId?: string | undefined;
  partSize?: number | undefined;
}
export type PublisherReportType = "SUMMARY" | "TRENDS" | (string & {});
export type PublisherReportGranularity = "WEEKLY" | "MONTHLY" | (string & {});
export interface ListPublisherReportsRequest {
  reportType?: PublisherReportType | undefined;
  granularity?: PublisherReportGranularity | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type PublisherReportDate = string;
export interface PublisherReportPeriod {
  startDate: string;
  endDate: string;
}
export type PublisherReportSizeInBytes = number;
export interface PublisherReport {
  reportId: string;
  reportType: PublisherReportType;
  granularity: PublisherReportGranularity;
  period: PublisherReportPeriod;
  sizeInBytes: number;
  createdAt: Date;
}
export type PublisherReportList = PublisherReport[];
export interface ListPublisherReportsResponse {
  reports: PublisherReport[];
  nextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags?: Tag[] | undefined;
}
export type ImageManifest = string;
export interface PutImageRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  imageManifest: string;
  imageManifestMediaType?: string | undefined;
  imageTag?: string | undefined;
  imageDigest?: string | undefined;
}
export interface Image {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  imageId?: ImageIdentifier | undefined;
  imageManifest?: string | undefined;
  imageManifestMediaType?: string | undefined;
  subjectManifestDigest?: string | undefined;
}
export interface PutImageResponse {
  image?: Image | undefined;
}
export interface PutPremiumRepositoryCatalogDataRequest {
  registryId?: string | undefined;
  repositoryName: string;
  catalogData: RepositoryCatalogDataInput;
}
export interface PutPremiumRepositoryCatalogDataResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  catalogData?: RepositoryCatalogData | undefined;
}
export interface PutPremiumRepositoryProductsRequest {
  registryId?: string | undefined;
  repositoryName: string;
  marketplaceProducts: string[];
}
export interface PutPremiumRepositoryProductsResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  marketplaceProducts?: string[] | undefined;
}
export interface PutRegistryCatalogDataRequest {
  displayName?: string | undefined;
  description?: string | undefined;
  logoImageBlob?: Uint8Array | undefined;
}
export interface PutRegistryCatalogDataResponse {
  registryCatalogData: RegistryCatalogData;
}
export interface PutRepositoryCatalogDataRequest {
  registryId?: string | undefined;
  repositoryName: string;
  catalogData: RepositoryCatalogDataInput;
}
export interface PutRepositoryCatalogDataResponse {
  catalogData?: RepositoryCatalogData | undefined;
}
export type DeprecationPeriodDays = number;
export interface SetImageStatusRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType: RepositoryType;
  imageId: ImageIdentifier;
  status: ImageStatus;
  deprecationPeriodDays?: number | undefined;
}
export interface SetImageStatusResponse {
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  imageId?: ImageIdentifier | undefined;
  status?: ImageStatus | undefined;
  scheduledDeletionAt?: Date | undefined;
}
export interface SetPremiumRepositoryPolicyRequest {
  registryId?: string | undefined;
  repositoryName: string;
  policyText: string;
  force?: boolean | undefined;
}
export interface SetPremiumRepositoryPolicyResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  policyText?: string | undefined;
}
export interface SetRepositoryPolicyRequest {
  registryId?: string | undefined;
  repositoryName: string;
  policyText: string;
  force?: boolean | undefined;
}
export interface SetRepositoryPolicyResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  policyText?: string | undefined;
}
export interface SetRepositoryStateRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType: RepositoryType;
  state: RepositoryState;
}
export interface SetRepositoryStateResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  state?: RepositoryState | undefined;
}
export interface TagResourceRequest {
  resourceArn: string;
  tags: Tag[];
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceResponse {}
export type LayerPartBlob = Uint8Array;
export interface UploadLayerPartRequest {
  registryId?: string | undefined;
  repositoryName: string;
  repositoryType?: RepositoryType | undefined;
  uploadId: string;
  partFirstByte: number;
  partLastByte: number;
  layerPartBlob: Uint8Array;
}
export interface UploadLayerPartResponse {
  registryId?: string | undefined;
  repositoryName?: string | undefined;
  repositoryType?: RepositoryType | undefined;
  uploadId?: string | undefined;
  lastByteReceived?: number | undefined;
}
export type ExceptionMessage = string;
export type AssociateRepositoriesError =
  | AssociationAlreadyExistsException
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Associates a repository with another repository of a different type in the same public
 * registry, so that the Amazon ECR Public Gallery shows them side by side. One repository must be
 * `FREE` and the other must be `PREMIUM`. Both repositories must
 * already exist, and each repository can have at most one associated repository.
 */
export const associateRepositories: API.OperationMethod<
  AssociateRepositoriesRequest & RegionInput,
  AssociateRepositoriesResponse,
  AssociateRepositoriesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AssociateRepositoriesRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<AssociateRepositoriesResponse>,
  errors: [
    AssociationAlreadyExistsException,
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateRepositories",
  telemetry: TELEMETRY,
  span: "AssociateRepositories",
}));

export type BatchCheckLayerAvailabilityError =
  | InvalidParameterException
  | RegistryNotFoundException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Checks the availability of one or more image layers that are within a repository in a
 * public registry. When an image is pushed to a repository, each image layer is checked to
 * verify if it has been uploaded before. If it has been uploaded, then the image layer is
 * skipped.
 *
 * This operation is used by the Amazon ECR proxy and is not generally used by customers for pulling and pushing images. In most cases, you should use the `docker` CLI to pull, tag, and push images.
 */
export const batchCheckLayerAvailability: API.OperationMethod<
  BatchCheckLayerAvailabilityRequest & RegionInput,
  BatchCheckLayerAvailabilityResponse,
  BatchCheckLayerAvailabilityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<BatchCheckLayerAvailabilityRequest>,
  output: __S(69, __c2, 5) as any as S.Schema<BatchCheckLayerAvailabilityResponse>,
  errors: [
    InvalidParameterException,
    RegistryNotFoundException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchCheckLayerAvailability",
  telemetry: TELEMETRY,
  span: "BatchCheckLayerAvailability",
}));

export type BatchDeleteImageError =
  | DeletionNotAllowedException
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Deletes a list of specified images that are within a repository in a public registry.
 * Images are specified with either an `imageTag` or
 * `imageDigest`.
 *
 * You can remove a tag from an image by specifying the image's tag in your request. When
 * you remove the last tag from an image, the image is deleted from your repository.
 *
 * You can completely delete an image (and all of its tags) by specifying the digest of the
 * image in your request.
 */
export const batchDeleteImage: API.OperationMethod<
  BatchDeleteImageRequest & RegionInput,
  BatchDeleteImageResponse,
  BatchDeleteImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<BatchDeleteImageRequest>,
  output: __S(131, __c4, 3) as any as S.Schema<BatchDeleteImageResponse>,
  errors: [
    DeletionNotAllowedException,
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDeleteImage",
  telemetry: TELEMETRY,
  span: "BatchDeleteImage",
}));

export type CompleteLayerUploadError =
  | EmptyUploadException
  | InvalidLayerException
  | InvalidParameterException
  | LayerAlreadyExistsException
  | LayerPartTooSmallException
  | RegistryNotFoundException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | UploadNotFoundException
  | CommonErrors;
/**
 * Informs Amazon ECR that the image layer upload is complete for a specified public registry,
 * repository name, and upload ID. You can optionally provide a `sha256` digest of
 * the image layer for data validation purposes.
 *
 * When an image is pushed, the CompleteLayerUpload API is called once for each new image
 * layer to verify that the upload is complete.
 *
 * This operation is used by the Amazon ECR proxy and is not generally used by customers for pulling and pushing images. In most cases, you should use the `docker` CLI to pull, tag, and push images.
 */
export const completeLayerUpload: API.OperationMethod<
  CompleteLayerUploadRequest & RegionInput,
  CompleteLayerUploadResponse,
  CompleteLayerUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<CompleteLayerUploadRequest>,
  output: __S(225, __c7, 1) as any as S.Schema<CompleteLayerUploadResponse>,
  errors: [
    EmptyUploadException,
    InvalidLayerException,
    InvalidParameterException,
    LayerAlreadyExistsException,
    LayerPartTooSmallException,
    RegistryNotFoundException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
    UploadNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CompleteLayerUpload",
  telemetry: TELEMETRY,
  span: "CompleteLayerUpload",
}));

export type CreatePremiumRepositoryError =
  | InvalidParameterException
  | InvalidTagParameterException
  | LimitExceededException
  | RepositoryAlreadyExistsException
  | ServerException
  | TooManyTagsException
  | UnsupportedCommandException
  | ValidationException
  | CommonErrors;
/**
 * Creates a premium repository in a public registry for paid content that's sold through
 * Amazon Web Services Marketplace. Your registry must be verified and have an approved custom registry alias;
 * otherwise, the request fails with `ValidationException`. The repository starts
 * in the `DRAFT` state, and you make it available with
 * `SetRepositoryState`.
 */
export const createPremiumRepository: API.OperationMethod<
  CreatePremiumRepositoryRequest & RegionInput,
  CreatePremiumRepositoryResponse,
  CreatePremiumRepositoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c8, 0) as any as S.Schema<CreatePremiumRepositoryRequest>,
  output: __S(257, __c8, 1) as any as S.Schema<CreatePremiumRepositoryResponse>,
  errors: [
    InvalidParameterException,
    InvalidTagParameterException,
    LimitExceededException,
    RepositoryAlreadyExistsException,
    ServerException,
    TooManyTagsException,
    UnsupportedCommandException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePremiumRepository",
  telemetry: TELEMETRY,
  span: "CreatePremiumRepository",
}));

export type CreateRepositoryError =
  | InvalidParameterException
  | InvalidTagParameterException
  | LimitExceededException
  | RepositoryAlreadyExistsException
  | ServerException
  | TooManyTagsException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Creates a repository in a public registry. For more information, see Public
 * repositories in the *Amazon Elastic Container Registry Public User Guide*.
 */
export const createRepository: API.OperationMethod<
  CreateRepositoryRequest & RegionInput,
  CreateRepositoryResponse,
  CreateRepositoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<CreateRepositoryRequest>,
  output: __S(449, __c14, 1) as any as S.Schema<CreateRepositoryResponse>,
  errors: [
    InvalidParameterException,
    InvalidTagParameterException,
    LimitExceededException,
    RepositoryAlreadyExistsException,
    ServerException,
    TooManyTagsException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRepository",
  telemetry: TELEMETRY,
  span: "CreateRepository",
}));

export type DeletePremiumRepositoryError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotEmptyException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Deletes a premium repository in a public registry. The repository must be empty before
 * you can delete it. While the repository is in the `DRAFT` state, you can remove
 * images with `BatchDeleteImage`; after it leaves the `DRAFT` state,
 * deprecate images with `SetImageStatus`.
 */
export const deletePremiumRepository: API.OperationMethod<
  DeletePremiumRepositoryRequest & RegionInput,
  DeletePremiumRepositoryResponse,
  DeletePremiumRepositoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c16, 0) as any as S.Schema<DeletePremiumRepositoryRequest>,
  output: __S(513, __c16, 1) as any as S.Schema<DeletePremiumRepositoryResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotEmptyException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePremiumRepository",
  telemetry: TELEMETRY,
  span: "DeletePremiumRepository",
}));

export type DeletePremiumRepositoryPolicyError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | RepositoryPolicyNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Deletes the repository policy that's associated with the specified premium
 * repository.
 */
export const deletePremiumRepositoryPolicy: API.OperationMethod<
  DeletePremiumRepositoryPolicyRequest & RegionInput,
  DeletePremiumRepositoryPolicyResponse,
  DeletePremiumRepositoryPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<DeletePremiumRepositoryPolicyRequest>,
  output: __S(576, __c18, 0) as any as S.Schema<DeletePremiumRepositoryPolicyResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    RepositoryPolicyNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePremiumRepositoryPolicy",
  telemetry: TELEMETRY,
  span: "DeletePremiumRepositoryPolicy",
}));

export type DeleteRepositoryError =
  | InvalidParameterException
  | RepositoryNotEmptyException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Deletes a repository in a public registry. If the repository contains images, you must
 * either manually delete all images in the repository or use the `force` option.
 * This option deletes all images on your behalf before deleting the repository.
 */
export const deleteRepository: API.OperationMethod<
  DeleteRepositoryRequest & RegionInput,
  DeleteRepositoryResponse,
  DeleteRepositoryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<DeleteRepositoryRequest>,
  output: __S(609, __c19, 1) as any as S.Schema<DeleteRepositoryResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotEmptyException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRepository",
  telemetry: TELEMETRY,
  span: "DeleteRepository",
}));

export type DeleteRepositoryPolicyError =
  | InvalidParameterException
  | RepositoryNotFoundException
  | RepositoryPolicyNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Deletes the repository policy that's associated with the specified repository.
 */
export const deleteRepositoryPolicy: API.OperationMethod<
  DeleteRepositoryPolicyRequest & RegionInput,
  DeleteRepositoryPolicyResponse,
  DeleteRepositoryPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<DeleteRepositoryPolicyRequest>,
  output: __S(576, __c18, 0) as any as S.Schema<DeleteRepositoryPolicyResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotFoundException,
    RepositoryPolicyNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRepositoryPolicy",
  telemetry: TELEMETRY,
  span: "DeleteRepositoryPolicy",
}));

export type DescribeEntitledImagesError =
  | EntitlementNotFoundException
  | ImageNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Returns metadata about the images in a premium repository that you're entitled to
 * through an Amazon Web Services Marketplace purchase.
 */
export const describeEntitledImages: API.PaginatedOperationMethod<
  DescribeEntitledImagesRequest & RegionInput,
  DescribeEntitledImagesResponse,
  DescribeEntitledImagesError,
  Credentials | HttpClient.HttpClient,
  EntitledImageDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(672, __c21, 0) as any as S.Schema<DescribeEntitledImagesRequest>,
  output: __S(675, __c21, 3) as any as S.Schema<DescribeEntitledImagesResponse>,
  errors: [
    EntitlementNotFoundException,
    ImageNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEntitledImages",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "imageDetails",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEntitledImages",
})) as any;

export type DescribeEntitledImageTagsError =
  | EntitlementNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Returns the image tag details for a premium repository that you're entitled to through
 * an Amazon Web Services Marketplace purchase.
 */
export const describeEntitledImageTags: API.PaginatedOperationMethod<
  DescribeEntitledImageTagsRequest & RegionInput,
  DescribeEntitledImageTagsResponse,
  DescribeEntitledImageTagsError,
  Credentials | HttpClient.HttpClient,
  EntitledImageTagDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<DescribeEntitledImageTagsRequest>,
  output: __S(705, __c22, 1) as any as S.Schema<DescribeEntitledImageTagsResponse>,
  errors: [
    EntitlementNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEntitledImageTags",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "imageTagDetails",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEntitledImageTags",
})) as any;

export type DescribeEntitledRepositoriesError =
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Returns the premium repositories that you're entitled to through your active Amazon Web Services Marketplace
 * purchases. Amazon ECR looks up your purchases by calling the Amazon Web Services Marketplace `SearchAgreements`
 * operation on your behalf, so you need permission for the
 * `aws-marketplace:SearchAgreements` action in addition to
 * `ecr-public:DescribeEntitledRepositories`.
 */
export const describeEntitledRepositories: API.PaginatedOperationMethod<
  DescribeEntitledRepositoriesRequest & RegionInput,
  DescribeEntitledRepositoriesResponse,
  DescribeEntitledRepositoriesError,
  Credentials | HttpClient.HttpClient,
  EntitledRepository
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<DescribeEntitledRepositoriesRequest>,
  output: __S(771, __c24, 3) as any as S.Schema<DescribeEntitledRepositoriesResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeEntitledRepositories",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "repositories",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeEntitledRepositories",
})) as any;

export type DescribeImagesError =
  | ImageNotFoundException
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Returns metadata that's related to the images in a repository in a public
 * registry.
 *
 * Beginning with Docker version 1.9, the Docker client compresses image layers before
 * pushing them to a V2 Docker registry. The output of the `docker images`
 * command shows the uncompressed image size. Therefore, it might return a larger image
 * size than the image sizes that are returned by `DescribeImages`.
 */
export const describeImages: API.PaginatedOperationMethod<
  DescribeImagesRequest & RegionInput,
  DescribeImagesResponse,
  DescribeImagesError,
  Credentials | HttpClient.HttpClient,
  ImageDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<DescribeImagesRequest>,
  output: __S(803, __c25, 3) as any as S.Schema<DescribeImagesResponse>,
  errors: [
    ImageNotFoundException,
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeImages",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "imageDetails",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeImages",
})) as any;

export type DescribeImageScanFindingsError =
  | ImageNotFoundException
  | InvalidParameterException
  | RepositoryNotFoundException
  | ScanNotFoundException
  | ServerException
  | ValidationException
  | CommonErrors;
/**
 * Returns the scan status and vulnerability findings for an image in a premium repository.
 * Images in premium repositories are scanned automatically when they're pushed, and are
 * rescanned as new vulnerabilities are published. Image scanning isn't currently supported
 * for free repositories.
 */
export const describeImageScanFindings: API.PaginatedOperationMethod<
  DescribeImageScanFindingsRequest & RegionInput,
  DescribeImageScanFindingsResponse,
  DescribeImageScanFindingsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<DescribeImageScanFindingsRequest>,
  output: __S(853, __c26, 21) as any as S.Schema<DescribeImageScanFindingsResponse>,
  errors: [
    ImageNotFoundException,
    InvalidParameterException,
    RepositoryNotFoundException,
    ScanNotFoundException,
    ServerException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeImageScanFindings",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "imageScanFindings.findings",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeImageScanFindings",
})) as any;

export type DescribeImageTagsError =
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Returns the image tag details for a repository in a public registry.
 */
export const describeImageTags: API.PaginatedOperationMethod<
  DescribeImageTagsRequest & RegionInput,
  DescribeImageTagsResponse,
  DescribeImageTagsError,
  Credentials | HttpClient.HttpClient,
  ImageTagDetail
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<DescribeImageTagsRequest>,
  output: __S(865, __c27, 1) as any as S.Schema<DescribeImageTagsResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeImageTags",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "imageTagDetails",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeImageTags",
})) as any;

export type DescribePremiumRepositoriesError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Describes the premium repositories in a public registry, including their Amazon Web Services Marketplace products,
 * associated repositories, and state. Repositories in the `DRAFT`,
 * `AVAILABLE`, and `HIDDEN` states are returned.
 */
export const describePremiumRepositories: API.PaginatedOperationMethod<
  DescribePremiumRepositoriesRequest & RegionInput,
  DescribePremiumRepositoriesResponse,
  DescribePremiumRepositoriesError,
  Credentials | HttpClient.HttpClient,
  PremiumRepository
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<DescribePremiumRepositoriesRequest>,
  output: __S(898, __c28, 2) as any as S.Schema<DescribePremiumRepositoriesResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribePremiumRepositories",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "repositories",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribePremiumRepositories",
})) as any;

export type DescribeRegistriesError =
  | InvalidParameterException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Returns details for a public registry.
 */
export const describeRegistries: API.PaginatedOperationMethod<
  DescribeRegistriesRequest & RegionInput,
  DescribeRegistriesResponse,
  DescribeRegistriesError,
  Credentials | HttpClient.HttpClient,
  Registry
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<DescribeRegistriesRequest>,
  output: __S(933, __c29, 5) as any as S.Schema<DescribeRegistriesResponse>,
  errors: [InvalidParameterException, ServerException, UnsupportedCommandException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeRegistries",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "registries",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeRegistries",
})) as any;

export type DescribeRepositoriesError =
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Describes repositories that are in a public registry.
 */
export const describeRepositories: API.PaginatedOperationMethod<
  DescribeRepositoriesRequest & RegionInput,
  DescribeRepositoriesResponse,
  DescribeRepositoriesError,
  Credentials | HttpClient.HttpClient,
  Repository
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<DescribeRepositoriesRequest>,
  output: __S(962, __c30, 2) as any as S.Schema<DescribeRepositoriesResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeRepositories",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "repositories",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "DescribeRepositories",
})) as any;

export type DisassociateRepositoriesError =
  | AssociationNotFoundException
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Removes the association between two repositories in a public registry. One repository
 * must be `FREE` and the other must be `PREMIUM`.
 */
export const disassociateRepositories: API.OperationMethod<
  DisassociateRepositoriesRequest & RegionInput,
  DisassociateRepositoriesResponse,
  DisassociateRepositoriesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(992, __c31, 0) as any as S.Schema<DisassociateRepositoriesRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DisassociateRepositoriesResponse>,
  errors: [
    AssociationNotFoundException,
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateRepositories",
  telemetry: TELEMETRY,
  span: "DisassociateRepositories",
}));

export type GetAuthorizationTokenError =
  | InvalidParameterException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Retrieves an authorization token. An authorization token represents your IAM
 * authentication credentials. You can use it to access any Amazon ECR registry that your IAM
 * principal has access to. The authorization token is valid for 12 hours. This API requires
 * the `ecr-public:GetAuthorizationToken` and
 * `sts:GetServiceBearerToken` permissions.
 */
export const getAuthorizationToken: API.OperationMethod<
  GetAuthorizationTokenRequest & RegionInput,
  GetAuthorizationTokenResponse,
  GetAuthorizationTokenError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<GetAuthorizationTokenRequest>,
  output: __S(1026, __c32, 2) as any as S.Schema<GetAuthorizationTokenResponse>,
  errors: [InvalidParameterException, ServerException, UnsupportedCommandException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetAuthorizationToken",
  telemetry: TELEMETRY,
  span: "GetAuthorizationToken",
}));

export type GetDownloadUrlForPublisherReportError =
  | InvalidParameterException
  | LimitExceededException
  | PublisherReportNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Returns a URL that you can use to download a publisher report as a compressed CSV file.
 * You can download only reports for your own account. Use `ListPublisherReports`
 * to get the report IDs.
 */
export const getDownloadUrlForPublisherReport: API.OperationMethod<
  GetDownloadUrlForPublisherReportRequest & RegionInput,
  GetDownloadUrlForPublisherReportResponse,
  GetDownloadUrlForPublisherReportError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<GetDownloadUrlForPublisherReportRequest>,
  output: __S(1057, __c33, 1) as any as S.Schema<GetDownloadUrlForPublisherReportResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    PublisherReportNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDownloadUrlForPublisherReport",
  telemetry: TELEMETRY,
  span: "GetDownloadUrlForPublisherReport",
}));

export type GetPremiumRepositoryCatalogDataError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryCatalogDataNotFoundException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Retrieves the catalog data that's associated with a premium repository.
 */
export const getPremiumRepositoryCatalogData: API.OperationMethod<
  GetPremiumRepositoryCatalogDataRequest & RegionInput,
  GetPremiumRepositoryCatalogDataResponse,
  GetPremiumRepositoryCatalogDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1088, __c34, 0) as any as S.Schema<GetPremiumRepositoryCatalogDataRequest>,
  output: __S(1120, __c35, 0) as any as S.Schema<GetPremiumRepositoryCatalogDataResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryCatalogDataNotFoundException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPremiumRepositoryCatalogData",
  telemetry: TELEMETRY,
  span: "GetPremiumRepositoryCatalogData",
}));

export type GetPremiumRepositoryPolicyError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | RepositoryPolicyNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Retrieves the repository policy for the specified premium repository.
 */
export const getPremiumRepositoryPolicy: API.OperationMethod<
  GetPremiumRepositoryPolicyRequest & RegionInput,
  GetPremiumRepositoryPolicyResponse,
  GetPremiumRepositoryPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<GetPremiumRepositoryPolicyRequest>,
  output: __S(576, __c18, 0) as any as S.Schema<GetPremiumRepositoryPolicyResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    RepositoryPolicyNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPremiumRepositoryPolicy",
  telemetry: TELEMETRY,
  span: "GetPremiumRepositoryPolicy",
}));

export type GetRegistryCatalogDataError =
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Retrieves catalog metadata for a public registry.
 */
export const getRegistryCatalogData: API.OperationMethod<
  GetRegistryCatalogDataRequest & RegionInput,
  GetRegistryCatalogDataResponse,
  GetRegistryCatalogDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1184, __c37, 0) as any as S.Schema<GetRegistryCatalogDataRequest>,
  output: __S(1217, __c38, 1) as any as S.Schema<GetRegistryCatalogDataResponse>,
  errors: [ServerException, UnsupportedCommandException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRegistryCatalogData",
  telemetry: TELEMETRY,
  span: "GetRegistryCatalogData",
}));

export type GetRepositoryCatalogDataError =
  | InvalidParameterException
  | RepositoryCatalogDataNotFoundException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Retrieve catalog metadata for a repository in a public registry. This metadata is
 * displayed publicly in the Amazon ECR Public Gallery.
 */
export const getRepositoryCatalogData: API.OperationMethod<
  GetRepositoryCatalogDataRequest & RegionInput,
  GetRepositoryCatalogDataResponse,
  GetRepositoryCatalogDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<GetRepositoryCatalogDataRequest>,
  output: __S(1280, __c40, 0) as any as S.Schema<GetRepositoryCatalogDataResponse>,
  errors: [
    InvalidParameterException,
    RepositoryCatalogDataNotFoundException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRepositoryCatalogData",
  telemetry: TELEMETRY,
  span: "GetRepositoryCatalogData",
}));

export type GetRepositoryPolicyError =
  | InvalidParameterException
  | RepositoryNotFoundException
  | RepositoryPolicyNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Retrieves the repository policy for the specified repository.
 */
export const getRepositoryPolicy: API.OperationMethod<
  GetRepositoryPolicyRequest & RegionInput,
  GetRepositoryPolicyResponse,
  GetRepositoryPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1312, __c41, 0) as any as S.Schema<GetRepositoryPolicyRequest>,
  output: __S(576, __c18, 0) as any as S.Schema<GetRepositoryPolicyResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotFoundException,
    RepositoryPolicyNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRepositoryPolicy",
  telemetry: TELEMETRY,
  span: "GetRepositoryPolicy",
}));

export type InitiateLayerUploadError =
  | InvalidParameterException
  | RegistryNotFoundException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Notifies Amazon ECR that you intend to upload an image layer.
 *
 * When an image is pushed, the InitiateLayerUpload API is called once for each image layer
 * that hasn't already been uploaded. Whether an image layer uploads is determined by the
 * BatchCheckLayerAvailability API action.
 *
 * This operation is used by the Amazon ECR proxy and is not generally used by customers for pulling and pushing images. In most cases, you should use the `docker` CLI to pull, tag, and push images.
 */
export const initiateLayerUpload: API.OperationMethod<
  InitiateLayerUploadRequest & RegionInput,
  InitiateLayerUploadResponse,
  InitiateLayerUploadError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<InitiateLayerUploadRequest>,
  output: __S(1345, __c42, 1) as any as S.Schema<InitiateLayerUploadResponse>,
  errors: [
    InvalidParameterException,
    RegistryNotFoundException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "InitiateLayerUpload",
  telemetry: TELEMETRY,
  span: "InitiateLayerUpload",
}));

export type ListPublisherReportsError =
  | InvalidParameterException
  | LimitExceededException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Lists the publisher reports for your public registry that were created in the last 365
 * days. Each report is a compressed CSV file. Reports include images in your premium
 * repositories and in free repositories that are associated with a premium repository.
 */
export const listPublisherReports: API.PaginatedOperationMethod<
  ListPublisherReportsRequest & RegionInput,
  ListPublisherReportsResponse,
  ListPublisherReportsError,
  Credentials | HttpClient.HttpClient,
  PublisherReport
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<ListPublisherReportsRequest>,
  output: __S(1380, __c43, 4) as any as S.Schema<ListPublisherReportsResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPublisherReports",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "reports",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPublisherReports",
})) as any;

export type ListTagsForResourceError =
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * List the tags for an Amazon ECR Public resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(1409, __c44, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type PutImageError =
  | ConflictException
  | ImageAlreadyExistsException
  | ImageDigestDoesNotMatchException
  | ImageTagAlreadyExistsException
  | InvalidParameterException
  | LayersNotFoundException
  | LimitExceededException
  | ReferencedImagesNotFoundException
  | RegistryNotFoundException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | ValidationException
  | CommonErrors;
/**
 * Creates or updates the image manifest and tags that are associated with an image.
 *
 * When an image is pushed and all new image layers have been uploaded, the PutImage API is
 * called once to create or update the image manifest and the tags that are associated with
 * the image.
 *
 * This operation is used by the Amazon ECR proxy and is not generally used by customers for pulling and pushing images. In most cases, you should use the `docker` CLI to pull, tag, and push images.
 */
export const putImage: API.OperationMethod<
  PutImageRequest & RegionInput,
  PutImageResponse,
  PutImageError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1440, __c45, 0) as any as S.Schema<PutImageRequest>,
  output: __S(1442, __c45, 2) as any as S.Schema<PutImageResponse>,
  errors: [
    ConflictException,
    ImageAlreadyExistsException,
    ImageDigestDoesNotMatchException,
    ImageTagAlreadyExistsException,
    InvalidParameterException,
    LayersNotFoundException,
    LimitExceededException,
    ReferencedImagesNotFoundException,
    RegistryNotFoundException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutImage",
  telemetry: TELEMETRY,
  span: "PutImage",
}));

export type PutPremiumRepositoryCatalogDataError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Updates the catalog data for a premium repository. Fields that you include replace the
 * stored values, and fields that you leave out aren't changed. A premium repository is listed
 * in the Amazon ECR Public Gallery when it's `AVAILABLE` and at least one of its Amazon Web Services Marketplace
 * products is public.
 */
export const putPremiumRepositoryCatalogData: API.OperationMethod<
  PutPremiumRepositoryCatalogDataRequest & RegionInput,
  PutPremiumRepositoryCatalogDataResponse,
  PutPremiumRepositoryCatalogDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1472, __c46, 0) as any as S.Schema<PutPremiumRepositoryCatalogDataRequest>,
  output: __S(1120, __c35, 0) as any as S.Schema<PutPremiumRepositoryCatalogDataResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutPremiumRepositoryCatalogData",
  telemetry: TELEMETRY,
  span: "PutPremiumRepositoryCatalogData",
}));

export type PutPremiumRepositoryProductsError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Replaces the list of Amazon Web Services Marketplace products for a premium repository. You must specify the full
 * list of products, from one to five. To add a product, include it with the existing
 * products.
 *
 * You can remove a product only while the repository is in the `DRAFT` state.
 * After the repository leaves the `DRAFT` state, you can only add products. A
 * request that leaves out an existing product fails with
 * `InvalidParameterException`.
 */
export const putPremiumRepositoryProducts: API.OperationMethod<
  PutPremiumRepositoryProductsRequest & RegionInput,
  PutPremiumRepositoryProductsResponse,
  PutPremiumRepositoryProductsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<PutPremiumRepositoryProductsRequest>,
  output: __S(1505, __c47, 1) as any as S.Schema<PutPremiumRepositoryProductsResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutPremiumRepositoryProducts",
  telemetry: TELEMETRY,
  span: "PutPremiumRepositoryProducts",
}));

export type PutRegistryCatalogDataError =
  | InvalidParameterException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Create or update the catalog data for a public registry.
 */
export const putRegistryCatalogData: API.OperationMethod<
  PutRegistryCatalogDataRequest & RegionInput,
  PutRegistryCatalogDataResponse,
  PutRegistryCatalogDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<PutRegistryCatalogDataRequest>,
  output: __S(1217, __c38, 1) as any as S.Schema<PutRegistryCatalogDataResponse>,
  errors: [InvalidParameterException, ServerException, UnsupportedCommandException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutRegistryCatalogData",
  telemetry: TELEMETRY,
  span: "PutRegistryCatalogData",
}));

export type PutRepositoryCatalogDataError =
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Creates or updates the catalog data for a repository in a public registry.
 */
export const putRepositoryCatalogData: API.OperationMethod<
  PutRepositoryCatalogDataRequest & RegionInput,
  PutRepositoryCatalogDataResponse,
  PutRepositoryCatalogDataError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<PutRepositoryCatalogDataRequest>,
  output: __S(1280, __c40, 0) as any as S.Schema<PutRepositoryCatalogDataResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutRepositoryCatalogData",
  telemetry: TELEMETRY,
  span: "PutRepositoryCatalogData",
}));

export type SetImageStatusError =
  | ConflictException
  | ImageNotFoundException
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | ValidationException
  | CommonErrors;
/**
 * Sets the status of an image in a premium repository to `ACTIVE` or
 * `DEPRECATED`. When you deprecate an image, Amazon ECR deletes it after the
 * deprecation period ends. You can't use this operation while the repository is in the
 * `DRAFT` state.
 */
export const setImageStatus: API.OperationMethod<
  SetImageStatusRequest & RegionInput,
  SetImageStatusResponse,
  SetImageStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c50, 0) as any as S.Schema<SetImageStatusRequest>,
  output: __S(1601, __c50, 1) as any as S.Schema<SetImageStatusResponse>,
  errors: [
    ConflictException,
    ImageNotFoundException,
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetImageStatus",
  telemetry: TELEMETRY,
  span: "SetImageStatus",
}));

export type SetPremiumRepositoryPolicyError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Applies a repository policy to the specified premium repository to control access
 * permissions. For more information, see Amazon ECR repository policies
 * in the *Amazon Elastic Container Registry Public User Guide*.
 */
export const setPremiumRepositoryPolicy: API.OperationMethod<
  SetPremiumRepositoryPolicyRequest & RegionInput,
  SetPremiumRepositoryPolicyResponse,
  SetPremiumRepositoryPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<SetPremiumRepositoryPolicyRequest>,
  output: __S(576, __c18, 0) as any as S.Schema<SetPremiumRepositoryPolicyResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetPremiumRepositoryPolicy",
  telemetry: TELEMETRY,
  span: "SetPremiumRepositoryPolicy",
}));

export type SetRepositoryPolicyError =
  | InvalidParameterException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Applies a repository policy to the specified public repository to control access
 * permissions. For more information, see Amazon ECR repository
 * policies in the *Amazon Elastic Container Registry Public User Guide*.
 */
export const setRepositoryPolicy: API.OperationMethod<
  SetRepositoryPolicyRequest & RegionInput,
  SetRepositoryPolicyResponse,
  SetRepositoryPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<SetRepositoryPolicyRequest>,
  output: __S(576, __c18, 0) as any as S.Schema<SetRepositoryPolicyResponse>,
  errors: [
    InvalidParameterException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetRepositoryPolicy",
  telemetry: TELEMETRY,
  span: "SetRepositoryPolicy",
}));

export type SetRepositoryStateError =
  | InvalidParameterException
  | LimitExceededException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Sets the state of a premium repository. Use the state to control whether the repository
 * is shown in the Amazon ECR Public Gallery. A premium repository is listed in the
 * Amazon ECR Public Gallery when it's `AVAILABLE` and at least one of its Amazon Web Services Marketplace
 * products is public.
 */
export const setRepositoryState: API.OperationMethod<
  SetRepositoryStateRequest & RegionInput,
  SetRepositoryStateResponse,
  SetRepositoryStateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1696, __c53, 0) as any as S.Schema<SetRepositoryStateRequest>,
  output: __S(1697, __c53, 1) as any as S.Schema<SetRepositoryStateResponse>,
  errors: [
    InvalidParameterException,
    LimitExceededException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "SetRepositoryState",
  telemetry: TELEMETRY,
  span: "SetRepositoryState",
}));

export type TagResourceError =
  | InvalidParameterException
  | InvalidTagParameterException
  | RepositoryNotFoundException
  | ServerException
  | TooManyTagsException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Associates the specified tags to a resource with the specified `resourceArn`.
 * If existing tags on a resource aren't specified in the request parameters, they aren't
 * changed. When a resource is deleted, the tags associated with that resource are also
 * deleted.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1728, __c54, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(1760, __c55, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    InvalidParameterException,
    InvalidTagParameterException,
    RepositoryNotFoundException,
    ServerException,
    TooManyTagsException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | InvalidParameterException
  | InvalidTagParameterException
  | RepositoryNotFoundException
  | ServerException
  | TooManyTagsException
  | UnsupportedCommandException
  | CommonErrors;
/**
 * Deletes specified tags from a resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(1760, __c55, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    InvalidParameterException,
    InvalidTagParameterException,
    RepositoryNotFoundException,
    ServerException,
    TooManyTagsException,
    UnsupportedCommandException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UploadLayerPartError =
  | InvalidLayerPartException
  | InvalidParameterException
  | LimitExceededException
  | RegistryNotFoundException
  | RepositoryNotFoundException
  | ServerException
  | UnsupportedCommandException
  | UploadNotFoundException
  | CommonErrors;
/**
 * Uploads an image layer part to Amazon ECR.
 *
 * When an image is pushed, each new image layer is uploaded in parts. The maximum size of
 * each image layer part can be 20971520 bytes (about 20MB). The UploadLayerPart API is called
 * once for each new image layer part.
 *
 * This operation is used by the Amazon ECR proxy and is not generally used by customers for pulling and pushing images. In most cases, you should use the `docker` CLI to pull, tag, and push images.
 */
export const uploadLayerPart: API.OperationMethod<
  UploadLayerPartRequest & RegionInput,
  UploadLayerPartResponse,
  UploadLayerPartError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<UploadLayerPartRequest>,
  output: __S(1825, __c57, 1) as any as S.Schema<UploadLayerPartResponse>,
  errors: [
    InvalidLayerPartException,
    InvalidParameterException,
    LimitExceededException,
    RegistryNotFoundException,
    RepositoryNotFoundException,
    ServerException,
    UnsupportedCommandException,
    UploadNotFoundException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UploadLayerPart",
  telemetry: TELEMETRY,
  span: "UploadLayerPart",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.String,
          associatedRepositoryName: S.String,
          associatedRepositoryType: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AssociateRepositoriesRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryType: S.optional(S.String),
          associatedRepositoryName: S.optional(S.String),
          associatedRepositoryType: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "AssociateRepositoriesResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          layerDigests: __S(96, __c3, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "BatchCheckLayerAvailabilityRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          layerDigest: S.optional(S.String),
          layerAvailability: S.optional(S.String),
          layerSize: S.optional(S.Number),
          mediaType: S.optional(S.String),
        }),
      ).annotate({ identifier: "Layer" });
    case 2:
      return S.Array(__S(65, __c2, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          layerDigest: S.optional(S.String),
          failureCode: S.optional(S.String),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "LayerFailure" });
    case 4:
      return S.Array(__S(67, __c2, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          layers: S.optional(__S(66, __c2, 2)),
          failures: S.optional(__S(68, __c2, 4)),
        }).pipe(ns),
      ).annotate({ identifier: "BatchCheckLayerAvailabilityResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          imageIds: __S(160, __c5, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "BatchDeleteImageRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          imageId: S.optional(__S(192, __c6, 0)),
          failureCode: S.optional(S.String),
          failureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "ImageFailure" });
    case 2:
      return S.Array(__S(129, __c4, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          imageIds: S.optional(__S(160, __c5, 0)),
          failures: S.optional(__S(130, __c4, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "BatchDeleteImageResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(192, __c6, 0));
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ imageDigest: S.optional(S.String), imageTag: S.optional(S.String) }),
      ).annotate({ identifier: "ImageIdentifier" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          uploadId: S.String,
          layerDigests: __S(96, __c3, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CompleteLayerUploadRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryType: S.optional(S.String),
          uploadId: S.optional(S.String),
          layerDigest: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "CompleteLayerUploadResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.String,
          catalogData: S.optional(__S(384, __c12, 0)),
          marketplaceProducts: __S(96, __c3, 0),
          tags: S.optional(__S(353, __c11, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreatePremiumRepositoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          premiumRepository: S.optional(__S(416, __c13, 0)),
          catalogData: S.optional(__S(321, __c10, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "CreatePremiumRepositoryResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ repositoryName: S.optional(S.String), repositoryType: S.optional(S.String) }),
      ).annotate({ identifier: "AssociatedRepository" });
    case 1:
      return S.Array(__S(288, __c9, 0));
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          description: S.optional(S.String),
          architectures: S.optional(__S(96, __c3, 0)),
          operatingSystems: S.optional(__S(96, __c3, 0)),
          logoUrl: S.optional(S.String),
          aboutText: S.optional(S.String),
          usageText: S.optional(S.String),
          marketplaceCertified: S.optional(S.Boolean),
          categories: S.optional(__S(320, __c10, 0)),
          badges: S.optional(__S(320, __c10, 0)),
          artifactTypes: S.optional(__S(320, __c10, 0)),
        }),
      ).annotate({ identifier: "RepositoryCatalogData" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Key: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "Tag" });
    case 1:
      return S.Array(__S(352, __c11, 0));
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          description: S.optional(S.String),
          architectures: S.optional(__S(96, __c3, 0)),
          operatingSystems: S.optional(__S(96, __c3, 0)),
          logoImageBlob: S.optional(T.Blob),
          aboutText: S.optional(S.String),
          usageText: S.optional(S.String),
          categories: S.optional(__S(320, __c10, 0)),
        }),
      ).annotate({ identifier: "RepositoryCatalogDataInput" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          repositoryArn: S.optional(S.String),
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryUri: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          marketplaceProducts: S.optional(__S(96, __c3, 0)),
          associatedRepositories: S.optional(__S(289, __c9, 1)),
          state: S.optional(S.String),
        }),
      ).annotate({ identifier: "PremiumRepository" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.String,
          catalogData: S.optional(__S(384, __c12, 0)),
          tags: S.optional(__S(353, __c11, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRepositoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          repository: S.optional(__S(480, __c15, 0)),
          catalogData: S.optional(__S(321, __c10, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "CreateRepositoryResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          repositoryArn: S.optional(S.String),
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryUri: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          associatedRepositories: S.optional(__S(289, __c9, 1)),
        }),
      ).annotate({ identifier: "Repository" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.optional(S.String), repositoryName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeletePremiumRepositoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ premiumRepository: S.optional(__S(416, __c13, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeletePremiumRepositoryResponse" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.optional(S.String), repositoryName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeletePremiumRepositoryPolicyRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          policyText: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DeletePremiumRepositoryPolicyResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          force: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteRepositoryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ repository: S.optional(__S(480, __c15, 0)) }).pipe(ns),
      ).annotate({ identifier: "DeleteRepositoryResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.optional(S.String), repositoryName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRepositoryPolicyRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.String,
          registryAlias: S.String,
          imageIds: S.optional(__S(160, __c5, 0)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEntitledImagesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.optional(S.String),
          imageDigest: S.optional(S.String),
          imageTags: S.optional(__S(96, __c3, 0)),
          imageSizeInBytes: S.optional(S.Number),
          imagePushedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          imageManifestMediaType: S.optional(S.String),
          artifactMediaType: S.optional(S.String),
          imageStatus: S.optional(S.String),
          scheduledDeletionAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "EntitledImageDetail" });
    case 2:
      return S.Array(__S(673, __c21, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.optional(S.String),
          registryAlias: S.optional(S.String),
          imageDetails: __S(674, __c21, 2),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeEntitledImagesResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.String,
          registryAlias: S.String,
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeEntitledImageTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.optional(S.String),
          registryAlias: S.optional(S.String),
          imageTagDetails: __S(738, __c23, 2),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeEntitledImageTagsResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          imageDigest: S.optional(S.String),
          imageSizeInBytes: S.optional(S.Number),
          imagePushedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          imageManifestMediaType: S.optional(S.String),
          artifactMediaType: S.optional(S.String),
          imageStatus: S.optional(S.String),
          scheduledDeletionAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ReferencedImageDetail" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          imageTag: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          imageDetail: S.optional(__S(736, __c23, 0)),
        }),
      ).annotate({ identifier: "EntitledImageTagDetail" });
    case 2:
      return S.Array(__S(737, __c23, 1));
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeEntitledRepositoriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryAlias: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryArn: S.optional(S.String),
          repositoryUri: S.optional(S.String),
          state: S.optional(S.String),
          entitledViaProductId: S.optional(S.String),
          registryDisplayName: S.optional(S.String),
        }),
      ).annotate({ identifier: "EntitledRepository" });
    case 2:
      return S.Array(__S(769, __c24, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ repositories: __S(770, __c24, 2), nextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DescribeEntitledRepositoriesResponse" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          imageIds: S.optional(__S(160, __c5, 0)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeImagesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryType: S.optional(S.String),
          imageDigest: S.optional(S.String),
          imageTags: S.optional(__S(96, __c3, 0)),
          imageSizeInBytes: S.optional(S.Number),
          imagePushedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          imageManifestMediaType: S.optional(S.String),
          artifactMediaType: S.optional(S.String),
          subjectManifestDigest: S.optional(S.String),
          imageStatus: S.optional(S.String),
          scheduledDeletionAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ImageDetail" });
    case 2:
      return S.Array(__S(801, __c25, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          imageDetails: S.optional(__S(802, __c25, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeImagesResponse" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          imageId: __S(192, __c6, 0),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeImageScanFindingsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ status: S.optional(S.String), description: S.optional(S.String) }),
      ).annotate({ identifier: "ImageScanStatus" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ S.Number.pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          baseScore: S.optional(S.Number),
          scoringVector: S.optional(S.String),
          source: S.optional(S.String),
          version: S.optional(S.String),
        }),
      ).annotate({ identifier: "CvssScore" });
    case 4:
      return S.Array(__S(835, __c26, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          arch: S.optional(S.String),
          epoch: S.optional(S.Number),
          filePath: S.optional(S.String),
          name: S.optional(S.String),
          packageManager: S.optional(S.String),
          release: S.optional(S.String),
          sourceLayerHash: S.optional(S.String),
          version: S.optional(S.String),
          fixedInVersion: S.optional(S.String),
        }),
      ).annotate({ identifier: "VulnerablePackage" });
    case 6:
      return S.Array(__S(837, __c26, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          cvss: S.optional(__S(836, __c26, 4)),
          referenceUrls: S.optional(__S(96, __c3, 0)),
          relatedVulnerabilities: S.optional(__S(96, __c3, 0)),
          source: S.optional(S.String),
          sourceUrl: S.optional(S.String),
          vendorCreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          vendorSeverity: S.optional(S.String),
          vendorUpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          vulnerabilityId: S.optional(S.String),
          vulnerablePackages: S.optional(__S(838, __c26, 6)),
        }),
      ).annotate({ identifier: "PackageVulnerabilityDetails" });
    case 8:
      return S.suspend(() =>
        S.Struct({ url: S.optional(S.String), text: S.optional(S.String) }),
      ).annotate({ identifier: "Recommendation" });
    case 9:
      return S.suspend(() => S.Struct({ recommendation: S.optional(__S(840, __c26, 8)) })).annotate(
        { identifier: "Remediation" },
      );
    case 10:
      return S.suspend(() =>
        S.Struct({
          architecture: S.optional(S.String),
          author: S.optional(S.String),
          imageHash: S.optional(S.String),
          imageTags: S.optional(__S(96, __c3, 0)),
          platform: S.optional(S.String),
          pushedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          registry: S.optional(S.String),
          repositoryName: S.optional(S.String),
        }),
      ).annotate({ identifier: "ContainerImageDetails" });
    case 11:
      return S.suspend(() =>
        S.Struct({ containerImage: S.optional(__S(842, __c26, 10)) }),
      ).annotate({ identifier: "ResourceDetails" });
    case 12:
      return S.suspend(() =>
        S.Struct({ details: S.optional(__S(843, __c26, 11)), type: S.optional(S.String) }),
      ).annotate({ identifier: "Resource" });
    case 13:
      return S.Array(__S(844, __c26, 12));
    case 14:
      return S.suspend(() =>
        S.Struct({ metric: S.optional(S.String), reason: S.optional(S.String) }),
      ).annotate({ identifier: "CvssScoreAdjustment" });
    case 15:
      return S.Array(__S(846, __c26, 14));
    case 16:
      return S.suspend(() =>
        S.Struct({
          adjustments: S.optional(__S(847, __c26, 15)),
          score: S.optional(S.Number),
          scoreSource: S.optional(S.String),
          scoringVector: S.optional(S.String),
          version: S.optional(S.String),
        }),
      ).annotate({ identifier: "CvssScoreDetails" });
    case 17:
      return S.suspend(() => S.Struct({ cvss: S.optional(__S(848, __c26, 16)) })).annotate({
        identifier: "ScoreDetails",
      });
    case 18:
      return S.suspend(() =>
        S.Struct({
          awsAccountId: S.optional(S.String),
          findingId: S.optional(S.String),
          description: S.optional(S.String),
          firstObservedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          lastObservedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          packageVulnerabilityDetails: S.optional(__S(839, __c26, 7)),
          remediation: S.optional(__S(841, __c26, 9)),
          resources: S.optional(__S(845, __c26, 13)),
          score: S.optional(S.Number),
          scoreDetails: S.optional(__S(849, __c26, 17)),
          severity: S.optional(S.String),
          status: S.optional(S.String),
          title: S.optional(S.String),
          type: S.optional(S.String),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          fixAvailable: S.optional(S.String),
          exploitAvailable: S.optional(S.String),
        }),
      ).annotate({ identifier: "ImageScanFinding" });
    case 19:
      return S.Array(__S(850, __c26, 18));
    case 20:
      return S.suspend(() =>
        S.Struct({
          imageScanCompletedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          vulnerabilitySourceUpdatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          findingSeverityCounts: S.optional(__S(834, __c26, 2)),
          findings: S.optional(__S(851, __c26, 19)),
        }),
      ).annotate({ identifier: "ImageScanFindings" });
    case 21:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          imageId: S.optional(__S(192, __c6, 0)),
          imageScanStatus: __S(833, __c26, 1),
          imageScanFindings: S.optional(__S(852, __c26, 20)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeImageScanFindingsResponse" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeImageTagsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          imageTagDetails: S.optional(__S(738, __c23, 2)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeImageTagsResponse" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryNames: S.optional(__S(96, __c3, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribePremiumRepositoriesRequest" });
    case 1:
      return S.Array(__S(416, __c13, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ repositories: __S(897, __c28, 1), nextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DescribePremiumRepositoriesResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), maxResults: S.optional(S.Number) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeRegistriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          status: S.String,
          primaryRegistryAlias: S.Boolean,
          defaultRegistryAlias: S.Boolean,
        }),
      ).annotate({ identifier: "RegistryAlias" });
    case 2:
      return S.Array(__S(929, __c29, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          registryId: S.String,
          registryArn: S.String,
          registryUri: S.String,
          verified: S.Boolean,
          aliases: __S(930, __c29, 2),
          premiumStatus: S.optional(S.String),
          premiumRegistryUri: S.optional(S.String),
        }),
      ).annotate({ identifier: "Registry" });
    case 4:
      return S.Array(__S(931, __c29, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ registries: __S(932, __c29, 4), nextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DescribeRegistriesResponse" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryNames: S.optional(__S(96, __c3, 0)),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeRepositoriesRequest" });
    case 1:
      return S.Array(__S(480, __c15, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          repositories: S.optional(__S(961, __c30, 1)),
          nextToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeRepositoriesResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.String,
          associatedRepositoryName: S.String,
          associatedRepositoryType: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DisassociateRepositoriesRequest" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetAuthorizationTokenRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          authorizationToken: S.optional(SensitiveString),
          expiresAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "AuthorizationData" });
    case 2:
      return S.suspend(() =>
        S.Struct({ authorizationData: S.optional(__S(1025, __c32, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetAuthorizationTokenResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ reportId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDownloadUrlForPublisherReportRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ reportId: S.String, downloadUrl: S.String }).pipe(ns),
      ).annotate({ identifier: "GetDownloadUrlForPublisherReportResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.optional(S.String), repositoryName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPremiumRepositoryCatalogDataRequest" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          catalogData: S.optional(__S(321, __c10, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "GetPremiumRepositoryCatalogDataResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.optional(S.String), repositoryName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPremiumRepositoryPolicyRequest" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRegistryCatalogDataRequest" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          displayName: S.optional(S.String),
          description: S.optional(S.String),
          logoUrl: S.optional(S.String),
        }),
      ).annotate({ identifier: "RegistryCatalogData" });
    case 1:
      return S.suspend(() =>
        S.Struct({ registryCatalogData: __S(1216, __c38, 0) }).pipe(ns),
      ).annotate({ identifier: "GetRegistryCatalogDataResponse" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.optional(S.String), repositoryName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRepositoryCatalogDataRequest" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ catalogData: S.optional(__S(321, __c10, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetRepositoryCatalogDataResponse" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ registryId: S.optional(S.String), repositoryName: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRepositoryPolicyRequest" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "InitiateLayerUploadRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ uploadId: S.optional(S.String), partSize: S.optional(S.Number) }).pipe(ns),
      ).annotate({ identifier: "InitiateLayerUploadResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          reportType: S.optional(S.String),
          granularity: S.optional(S.String),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListPublisherReportsRequest" });
    case 1:
      return S.suspend(() => S.Struct({ startDate: S.String, endDate: S.String })).annotate({
        identifier: "PublisherReportPeriod",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          reportId: S.String,
          reportType: S.String,
          granularity: S.String,
          period: __S(1377, __c43, 1),
          sizeInBytes: S.Number,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "PublisherReport" });
    case 3:
      return S.Array(__S(1378, __c43, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ reports: __S(1379, __c43, 3), nextToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListPublisherReportsResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(353, __c11, 1)) }).pipe(ns)).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          imageManifest: S.String,
          imageManifestMediaType: S.optional(S.String),
          imageTag: S.optional(S.String),
          imageDigest: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutImageRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryType: S.optional(S.String),
          imageId: S.optional(__S(192, __c6, 0)),
          imageManifest: S.optional(S.String),
          imageManifestMediaType: S.optional(S.String),
          subjectManifestDigest: S.optional(S.String),
        }),
      ).annotate({ identifier: "Image" });
    case 2:
      return S.suspend(() =>
        S.Struct({ image: S.optional(__S(1441, __c45, 1)) }).pipe(ns),
      ).annotate({ identifier: "PutImageResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          catalogData: __S(384, __c12, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutPremiumRepositoryCatalogDataRequest" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          marketplaceProducts: __S(96, __c3, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutPremiumRepositoryProductsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          marketplaceProducts: S.optional(__S(96, __c3, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "PutPremiumRepositoryProductsResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          displayName: S.optional(S.String),
          description: S.optional(S.String),
          logoImageBlob: S.optional(T.Blob),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutRegistryCatalogDataRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          catalogData: __S(384, __c12, 0),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutRepositoryCatalogDataRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.String,
          imageId: __S(192, __c6, 0),
          status: S.String,
          deprecationPeriodDays: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetImageStatusRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          repositoryName: S.optional(S.String),
          repositoryType: S.optional(S.String),
          imageId: S.optional(__S(192, __c6, 0)),
          status: S.optional(S.String),
          scheduledDeletionAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "SetImageStatusResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          policyText: S.String,
          force: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetPremiumRepositoryPolicyRequest" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          policyText: S.String,
          force: S.optional(S.Boolean),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetRepositoryPolicyRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.String,
          state: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "SetRepositoryStateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryType: S.optional(S.String),
          state: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "SetRepositoryStateResponse" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tags: __S(353, __c11, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({ identifier: "TagResourceResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tagKeys: __S(96, __c3, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.String,
          repositoryType: S.optional(S.String),
          uploadId: S.String,
          partFirstByte: S.Number,
          partLastByte: S.Number,
          layerPartBlob: T.Blob,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UploadLayerPartRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registryId: S.optional(S.String),
          repositoryName: S.optional(S.String),
          repositoryType: S.optional(S.String),
          uploadId: S.optional(S.String),
          lastByteReceived: S.optional(S.Number),
        }).pipe(ns),
      ).annotate({ identifier: "UploadLayerPartResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
