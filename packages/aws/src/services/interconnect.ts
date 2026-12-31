import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import type * as redacted from "effect/Redacted";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { awsServiceErrorsWith } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import { SensitiveString } from "../sensitive.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Interconnect",
  serviceShapeName: "Interconnect",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "interconnect" });
const ver = /*@__PURE__*/ T.ServiceVersion("2022-07-26");
const proto = /*@__PURE__*/ T.AwsProtocolsAwsJson1_0();
const rules = /*@__PURE__*/ T.EndpointResolver(
  (p, _) => {
    const { UseFIPS = false, Endpoint, Region } = p;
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
      return e(Endpoint);
    }
    if (Region != null) {
      {
        const PartitionResult = _.partition(Region);
        if (PartitionResult != null && PartitionResult !== false) {
          if (UseFIPS === true) {
            return e(
              `https://interconnect-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://interconnect.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://interconnect.{R}.api.aws","properties":{},"headers":{}}',
  [
    "cn-north-1",
    "cn-northwest-1",
    "aws-cn-global",
    "us-iso-east-1",
    "us-iso-west-1",
    "aws-iso-global",
    "us-isob-east-1",
    "aws-iso-b-global",
    "aws-iso-f-global",
    "us-isof-east-1",
    "us-isof-south-1",
    "eusc-de-east-1",
  ],
);

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "Interconnect",
  service: "Interconnect",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InterconnectClientException
  extends /*@__PURE__*/ S.TaggedError<InterconnectClientException>()(
    "InterconnectClientException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class InterconnectServerException
  extends /*@__PURE__*/ S.TaggedError<InterconnectServerException>()(
    "InterconnectServerException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class InterconnectValidationException
  extends /*@__PURE__*/ S.TaggedError<InterconnectValidationException>()(
    "InterconnectValidationException",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export type DirectConnectGatewayAttachPoint = string;
export type AmazonResourceName = string;
export type AttachPoint =
  | { directConnectGateway: string; arn?: undefined }
  | { directConnectGateway?: undefined; arn: string };
export type ActivationKey = redacted.Redacted<string>;
export type ConnectionDescription = string;
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export interface AcceptConnectionProposalRequest {
  attachPoint: AttachPoint;
  activationKey: redacted.Redacted<string>;
  description?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export type ConnectionId = string;
export type ConnectionBandwidth = string;
export type EnvironmentId = string;
export type CloudServiceProvider = string;
export type LastMileProvider = string;
export type Provider =
  | { cloudServiceProvider: string; lastMileProvider?: undefined }
  | { cloudServiceProvider?: undefined; lastMileProvider: string };
export type Location = string;
export type ProductType = string;
export type ConnectionState =
  | "available"
  | "requested"
  | "pending"
  | "down"
  | "deleting"
  | "deleted"
  | "failed"
  | "updating"
  | (string & {});
export type ConnectionSharedId = string;
export type BillingTier = number;
export type OwnerAccountId = string;
export interface Connection {
  id: string;
  arn: string;
  description: string;
  bandwidth: string;
  attachPoint: AttachPoint;
  environmentId: string;
  provider: Provider;
  location: string;
  type: string;
  state: ConnectionState;
  sharedId: string;
  billingTier?: number | undefined;
  ownerAccount: string;
  activationKey: redacted.Redacted<string>;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface AcceptConnectionProposalResponse {
  connection?: Connection | undefined;
}
export type RemoteOwnerAccount = string;
export type RemoteAccountIdentifier = { identifier: string };
export interface CreateConnectionRequest {
  description?: string | undefined;
  bandwidth: string;
  attachPoint: AttachPoint;
  environmentId: string;
  remoteAccount?: RemoteAccountIdentifier | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
  clientToken?: string | undefined;
}
export interface CreateConnectionResponse {
  connection?: Connection | undefined;
}
export interface DeleteConnectionRequest {
  identifier: string;
  clientToken?: string | undefined;
}
export interface DeleteConnectionResponse {
  connection: Connection;
}
export interface DescribeConnectionProposalRequest {
  activationKey: redacted.Redacted<string>;
}
export interface DescribeConnectionProposalResponse {
  bandwidth: string;
  environmentId: string;
  provider: Provider;
  location: string;
}
export interface GetConnectionRequest {
  identifier: string;
}
export interface GetConnectionResponse {
  connection?: Connection | undefined;
}
export interface GetEnvironmentRequest {
  id: string;
}
export type EnvironmentState = "available" | "limited" | "unavailable" | (string & {});
export type BandwidthList = string[];
export interface Bandwidths {
  available?: string[] | undefined;
  supported?: string[] | undefined;
}
export type RemoteAccountIdentifierType = "account" | "email" | (string & {});
export interface Environment {
  provider: Provider;
  location: string;
  environmentId: string;
  state: EnvironmentState;
  bandwidths: Bandwidths;
  type: string;
  activationPageUrl?: string | undefined;
  remoteIdentifierType?: RemoteAccountIdentifierType | undefined;
}
export interface GetEnvironmentResponse {
  environment: Environment;
}
export type SearchIdentifier = string;
export interface GetPartnerAvailabilitySearchRequest {
  searchIdentifier: string;
}
export type SearchStatus = "PENDING" | "PARTIAL" | "COMPLETE" | "FAILED" | (string & {});
export interface Address {
  street: redacted.Redacted<string>;
  addressNumber?: redacted.Redacted<string> | undefined;
  locality: redacted.Redacted<string>;
  region: redacted.Redacted<string>;
  postalCode: redacted.Redacted<string>;
  country: redacted.Redacted<string>;
}
export interface PartnerAvailabilitySearchMetadata {
  id: string;
  status: SearchStatus;
  createdAt: Date;
  updatedAt: Date;
  address: Address;
}
export type EstimatedInstallationTimeUnit =
  | "CALENDAR_DAYS"
  | "BUSINESS_DAYS"
  | "WEEKS"
  | (string & {});
export interface EstimatedInstallationTime {
  min: number;
  max: number;
  unit: EstimatedInstallationTimeUnit;
}
export type PortType = string;
export type PortTypeList = string[];
export interface PartnerAvailabilitySearchResult {
  partnerId: string;
  partnerName: string;
  canonicalAddress: Address;
  availableBandwidths: string[];
  status: string;
  estimatedInstallationTime?: EstimatedInstallationTime | undefined;
  portTypes?: string[] | undefined;
  sla?: number | undefined;
  partnerPortal?: string | undefined;
  moreInformationUri?: string | undefined;
}
export type PartnerAvailabilitySearchResultList = PartnerAvailabilitySearchResult[];
export interface GetPartnerAvailabilitySearchResponse {
  metadata: PartnerAvailabilitySearchMetadata;
  results: PartnerAvailabilitySearchResult[];
}
export type MaxResults = number;
export type NextToken = string;
export interface ListAttachPointsRequest {
  environmentId: string;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type AttachPointType = "DirectConnectGateway" | (string & {});
export interface AttachPointDescriptor {
  type: AttachPointType;
  identifier: string;
  name: string;
}
export type AttachPointDescriptorList = AttachPointDescriptor[];
export interface ListAttachPointsResponse {
  attachPoints: AttachPointDescriptor[];
  nextToken?: string | undefined;
}
export interface ListConnectionsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  state?: ConnectionState | undefined;
  environmentId?: string | undefined;
  provider?: Provider | undefined;
  attachPoint?: AttachPoint | undefined;
}
export interface ConnectionSummary {
  id: string;
  arn: string;
  description: string;
  bandwidth: string;
  attachPoint: AttachPoint;
  environmentId: string;
  provider: Provider;
  location: string;
  type: string;
  state: ConnectionState;
  sharedId: string;
  billingTier?: number | undefined;
}
export type ConnectionSummariesList = ConnectionSummary[];
export interface ListConnectionsResponse {
  connections?: ConnectionSummary[] | undefined;
  nextToken?: string | undefined;
}
export interface ListEnvironmentsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
  provider?: Provider | undefined;
  location?: string | undefined;
}
export type EnvironmentList = Environment[];
export interface ListEnvironmentsResponse {
  environments: Environment[];
  nextToken?: string | undefined;
}
export interface ListPartnerAvailabilitySearchesRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface PartnerAvailabilitySearchSummary {
  id: string;
  status: SearchStatus;
  createdAt: Date;
  updatedAt: Date;
}
export type PartnerAvailabilitySearchSummaryList = PartnerAvailabilitySearchSummary[];
export interface ListPartnerAvailabilitySearchesResponse {
  items: PartnerAvailabilitySearchSummary[];
  nextToken?: string | undefined;
}
export interface ListTagsForResourceRequest {
  arn: string;
}
export interface ListTagsForResourceResponse {
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface StartPartnerAvailabilitySearchRequest {
  address: Address;
  bandwidth?: string | undefined;
  clientToken?: string | undefined;
}
export interface StartPartnerAvailabilitySearchResponse {
  id: string;
  canonicalAddress: Address;
}
export interface TagResourceRequest {
  arn: string;
  tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  arn: string;
  tagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateConnectionRequest {
  identifier: string;
  description?: string | undefined;
  bandwidth?: string | undefined;
  clientToken?: string | undefined;
}
export interface UpdateConnectionResponse {
  connection?: Connection | undefined;
}
export type AcceptConnectionProposalError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Accepts a connection proposal which was generated at a supported partner's portal.
 *
 * The proposal contains the Environment and bandwidth that were chosen on the partner's portal and cannot be modified.
 *
 * Upon accepting the proposal a connection will be made between the Amazon Web Services network as accessed via the selected AttachPoint and the network previously selected network on the partner's portal.
 */
export const acceptConnectionProposal: API.OperationMethod<
  AcceptConnectionProposalRequest & RegionInput,
  AcceptConnectionProposalResponse,
  AcceptConnectionProposalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c18, 0) as any as S.Schema<AcceptConnectionProposalRequest>,
  output: __S(184, __c23, 0) as any as S.Schema<AcceptConnectionProposalResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AcceptConnectionProposal",
  telemetry: TELEMETRY,
  span: "AcceptConnectionProposal",
}));

export type CreateConnectionError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Initiates the process to create a Connection across the specified Environment.
 *
 * The Environment dictates the specified partner and location to which the other end of the connection should attach. You can see a list of the available Environments by calling ListEnvironments
 *
 * The AttachPoint specifies where within the Amazon Web Services Network your connection will logically connect.
 *
 * After a successful call to this method, the resulting Connection will return an Activation Key which will need to be brought to the specific partner's portal to confirm the Connection on both sides. (See Environment$activationPageUrl for a direct link to the partner portal).
 */
export const createConnection: API.OperationMethod<
  CreateConnectionRequest & RegionInput,
  CreateConnectionResponse,
  CreateConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(193, __c24, 1) as any as S.Schema<CreateConnectionRequest>,
  output: __S(184, __c23, 0) as any as S.Schema<CreateConnectionResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateConnection",
  telemetry: TELEMETRY,
  span: "CreateConnection",
}));

export type DeleteConnectionError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Deletes an existing Connection with the supplied identifier.
 *
 * This operation will also inform the remote partner of your intention to delete your connection. Note, the partner may still require you to delete to fully clean up resources, but the network connectivity provided by the Connection will cease to exist.
 */
export const deleteConnection: API.OperationMethod<
  DeleteConnectionRequest & RegionInput,
  DeleteConnectionResponse,
  DeleteConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DeleteConnectionRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<DeleteConnectionResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteConnection",
  telemetry: TELEMETRY,
  span: "DeleteConnection",
}));

export type DescribeConnectionProposalError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Describes the details of a connection proposal generated at a partner's portal. This proposal is delivered in the form of an Activation Key.
 */
export const describeConnectionProposal: API.OperationMethod<
  DescribeConnectionProposalRequest & RegionInput,
  DescribeConnectionProposalResponse,
  DescribeConnectionProposalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(8, __c1, 0) as any as S.Schema<DescribeConnectionProposalRequest>,
  output: __S(9, __c1, 1) as any as S.Schema<DescribeConnectionProposalResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeConnectionProposal",
  telemetry: TELEMETRY,
  span: "DescribeConnectionProposal",
}));

export type GetConnectionError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Describes the current state of a Connection resource as specified by the identifier.
 */
export const getConnection: API.OperationMethod<
  GetConnectionRequest & RegionInput,
  GetConnectionResponse,
  GetConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c2, 0) as any as S.Schema<GetConnectionRequest>,
  output: __S(184, __c23, 0) as any as S.Schema<GetConnectionResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetConnection",
  telemetry: TELEMETRY,
  span: "GetConnection",
}));

export type GetEnvironmentError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Describes a specific Environment
 */
export const getEnvironment: API.OperationMethod<
  GetEnvironmentRequest & RegionInput,
  GetEnvironmentResponse,
  GetEnvironmentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(24, __c3, 0) as any as S.Schema<GetEnvironmentRequest>,
  output: __S(25, __c3, 1) as any as S.Schema<GetEnvironmentResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEnvironment",
  telemetry: TELEMETRY,
  span: "GetEnvironment",
}));

export type GetPartnerAvailabilitySearchError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Retrieves the status and results of a partner availability search started with StartPartnerAvailabilitySearch.
 *
 * Partners add results as they respond. While the search is still running, the response contains the results received so far.
 *
 * The search and its results remain available for 24 hours after the search starts.
 */
export const getPartnerAvailabilitySearch: API.OperationMethod<
  GetPartnerAvailabilitySearchRequest & RegionInput,
  GetPartnerAvailabilitySearchResponse,
  GetPartnerAvailabilitySearchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c6, 0) as any as S.Schema<GetPartnerAvailabilitySearchRequest>,
  output: __S(53, __c6, 5) as any as S.Schema<GetPartnerAvailabilitySearchResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPartnerAvailabilitySearch",
  telemetry: TELEMETRY,
  span: "GetPartnerAvailabilitySearch",
}));

export type ListAttachPointsError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists all AttachPoint options the caller has access to that are valid for the specified Environment.
 */
export const listAttachPoints: API.PaginatedOperationMethod<
  ListAttachPointsRequest & RegionInput,
  ListAttachPointsResponse,
  ListAttachPointsError,
  Credentials | HttpClient.HttpClient,
  AttachPointDescriptor
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(64, __c8, 0) as any as S.Schema<ListAttachPointsRequest>,
  output: __S(67, __c8, 3) as any as S.Schema<ListAttachPointsResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAttachPoints",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "attachPoints",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAttachPoints",
})) as any;

export type ListConnectionsError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists all connection objects to which the caller has access.
 *
 * Allows for optional filtering by the following properties:
 *
 * - `state`
 *
 * - `environmentId`
 *
 * - `provider`
 *
 * - `attach point`
 *
 * Only Connection objects matching all filters will be returned.
 */
export const listConnections: API.PaginatedOperationMethod<
  ListConnectionsRequest & RegionInput,
  ListConnectionsResponse,
  ListConnectionsError,
  Credentials | HttpClient.HttpClient,
  ConnectionSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(72, __c9, 0) as any as S.Schema<ListConnectionsRequest>,
  output: __S(75, __c9, 3) as any as S.Schema<ListConnectionsResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListConnections",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "connections",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListConnections",
})) as any;

export type ListEnvironmentsError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Provides the list of all Environment objects known to the service.
 *
 * When creating a Connection, the selected Environment is used to determine the partner and location the resulting connectivity provides access to.
 */
export const listEnvironments: API.PaginatedOperationMethod<
  ListEnvironmentsRequest & RegionInput,
  ListEnvironmentsResponse,
  ListEnvironmentsError,
  Credentials | HttpClient.HttpClient,
  Environment
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(80, __c10, 0) as any as S.Schema<ListEnvironmentsRequest>,
  output: __S(82, __c10, 2) as any as S.Schema<ListEnvironmentsResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEnvironments",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "environments",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListEnvironments",
})) as any;

export type ListPartnerAvailabilitySearchesError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Lists the partner availability searches that you started in the last 24 hours. Each item is a summary that doesn't include the searched address. For more information about the address and the partner results, see GetPartnerAvailabilitySearch.
 *
 * We recommend using pagination to ensure that the operation returns quickly and successfully.
 */
export const listPartnerAvailabilitySearches: API.PaginatedOperationMethod<
  ListPartnerAvailabilitySearchesRequest & RegionInput,
  ListPartnerAvailabilitySearchesResponse,
  ListPartnerAvailabilitySearchesError,
  Credentials | HttpClient.HttpClient,
  PartnerAvailabilitySearchSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(88, __c11, 0) as any as S.Schema<ListPartnerAvailabilitySearchesRequest>,
  output: __S(91, __c11, 3) as any as S.Schema<ListPartnerAvailabilitySearchesResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListPartnerAvailabilitySearches",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListPartnerAvailabilitySearches",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * List all current tags on the specified resource.
 *
 * Currently this only supports Connection resources.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c12, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(97, __c12, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type StartPartnerAvailabilitySearchError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Starts a search for Last Mile partners that can provide connectivity at the specified address.
 *
 * The search runs in the background. Use GetPartnerAvailabilitySearch with the returned identifier to get the results.
 *
 * By calling `StartPartnerAvailabilitySearch`, you authorize Amazon Web Services to share the address, Amazon Web Services Region, and bandwidth in your request with the partners that Amazon Web Services queries for availability. You certify that you have the authority to share this information. Providing the partner with your information might involve transferring it to another country or region.
 */
export const startPartnerAvailabilitySearch: API.OperationMethod<
  StartPartnerAvailabilitySearchRequest & RegionInput,
  StartPartnerAvailabilitySearchResponse,
  StartPartnerAvailabilitySearchError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(104, __c13, 0) as any as S.Schema<StartPartnerAvailabilitySearchRequest>,
  output: __S(105, __c13, 1) as any as S.Schema<StartPartnerAvailabilitySearchResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartPartnerAvailabilitySearch",
  telemetry: TELEMETRY,
  span: "StartPartnerAvailabilitySearch",
}));

export type TagResourceError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Add new tags to the specified resource.
 *
 * Currently this only supports Connection resources.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c14, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(120, __c15, 0) as any as S.Schema<TagResourceResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Removes tags from the specified resource.
 *
 * Currently this only supports Connection resources.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c16, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(120, __c15, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateConnectionError =
  | AccessDeniedException
  | ConflictException
  | InterconnectClientException
  | InterconnectServerException
  | InterconnectValidationException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | CommonErrors;
/**
 * Modifies an existing connection. Currently we support modifications to the connection's description and/or bandwidth.
 */
export const updateConnection: API.OperationMethod<
  UpdateConnectionRequest & RegionInput,
  UpdateConnectionResponse,
  UpdateConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(136, __c17, 0) as any as S.Schema<UpdateConnectionRequest>,
  output: __S(184, __c23, 0) as any as S.Schema<UpdateConnectionResponse>,
  errors: [],
  serviceErrors: awsServiceErrorsWith(
    AccessDeniedException,
    ConflictException,
    InterconnectClientException,
    InterconnectServerException,
    InterconnectValidationException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
  ),
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateConnection",
  telemetry: TELEMETRY,
  span: "UpdateConnection",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteConnectionRequest" });
    case 1:
      return S.suspend(() => S.Struct({ connection: __S(176, __c22, 0) })).annotate({
        identifier: "DeleteConnectionResponse",
      });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ activationKey: SensitiveString }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeConnectionProposalRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          bandwidth: S.String,
          environmentId: S.String,
          provider: __S(152, __c19, 0),
          location: S.String,
        }),
      ).annotate({ identifier: "DescribeConnectionProposalResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ identifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetConnectionRequest" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ id: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetEnvironmentRequest" });
    case 1:
      return S.suspend(() => S.Struct({ environment: __S(41, __c5, 1) })).annotate({
        identifier: "GetEnvironmentResponse",
      });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          available: S.optional(__S(32, __c4, 0)),
          supported: S.optional(__S(32, __c4, 0)),
        }),
      ).annotate({ identifier: "Bandwidths" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          provider: __S(152, __c19, 0),
          location: S.String,
          environmentId: S.String,
          state: S.String,
          bandwidths: __S(40, __c5, 0),
          type: S.String,
          activationPageUrl: S.optional(S.String),
          remoteIdentifierType: S.optional(S.String),
        }),
      ).annotate({ identifier: "Environment" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ searchIdentifier: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPartnerAvailabilitySearchRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          address: __S(56, __c7, 0),
        }),
      ).annotate({ identifier: "PartnerAvailabilitySearchMetadata" });
    case 2:
      return S.suspend(() => S.Struct({ min: S.Number, max: S.Number, unit: S.String })).annotate({
        identifier: "EstimatedInstallationTime",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          partnerId: S.String,
          partnerName: S.String,
          canonicalAddress: __S(56, __c7, 0),
          availableBandwidths: __S(32, __c4, 0),
          status: S.String,
          estimatedInstallationTime: S.optional(__S(50, __c6, 2)),
          portTypes: S.optional(__S(32, __c4, 0)),
          sla: S.optional(S.Number),
          partnerPortal: S.optional(S.String),
          moreInformationUri: S.optional(S.String),
        }),
      ).annotate({ identifier: "PartnerAvailabilitySearchResult" });
    case 4:
      return S.Array(__S(51, __c6, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ metadata: __S(49, __c6, 1), results: __S(52, __c6, 4) }),
      ).annotate({ identifier: "GetPartnerAvailabilitySearchResponse" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          street: SensitiveString,
          addressNumber: S.optional(SensitiveString),
          locality: SensitiveString,
          region: SensitiveString,
          postalCode: SensitiveString,
          country: SensitiveString,
        }),
      ).annotate({ identifier: "Address" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          environmentId: S.String,
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAttachPointsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ type: S.String, identifier: S.String, name: S.String }),
      ).annotate({ identifier: "AttachPointDescriptor" });
    case 2:
      return S.Array(__S(65, __c8, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ attachPoints: __S(66, __c8, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAttachPointsResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          state: S.optional(S.String),
          environmentId: S.optional(S.String),
          provider: S.optional(__S(152, __c19, 0)),
          attachPoint: S.optional(__S(160, __c20, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListConnectionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          description: S.String,
          bandwidth: S.String,
          attachPoint: __S(160, __c20, 0),
          environmentId: S.String,
          provider: __S(152, __c19, 0),
          location: S.String,
          type: S.String,
          state: S.String,
          sharedId: S.String,
          billingTier: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ConnectionSummary" });
    case 2:
      return S.Array(__S(73, __c9, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ connections: S.optional(__S(74, __c9, 2)), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListConnectionsResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
          provider: S.optional(__S(152, __c19, 0)),
          location: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListEnvironmentsRequest" });
    case 1:
      return S.Array(__S(41, __c5, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ environments: __S(81, __c10, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListEnvironmentsResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListPartnerAvailabilitySearchesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          status: S.String,
          createdAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          updatedAt: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "PartnerAvailabilitySearchSummary" });
    case 2:
      return S.Array(__S(89, __c11, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(90, __c11, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListPartnerAvailabilitySearchesResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ arn: S.String }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(168, __c21, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          address: __S(56, __c7, 0),
          bandwidth: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "StartPartnerAvailabilitySearchRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ id: S.String, canonicalAddress: __S(56, __c7, 0) }),
      ).annotate({ identifier: "StartPartnerAvailabilitySearchResponse" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ arn: S.String, tags: __S(168, __c21, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "TagResourceResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ arn: S.String, tagKeys: __S(32, __c4, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          identifier: S.String,
          description: S.optional(S.String),
          bandwidth: S.optional(S.String),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateConnectionRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          attachPoint: __S(160, __c20, 0),
          activationKey: SensitiveString,
          description: S.optional(S.String),
          tags: S.optional(__S(168, __c21, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "AcceptConnectionProposalRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ cloudServiceProvider: S.String }),
        /*@__PURE__*/ S.Struct({ lastMileProvider: S.String }),
      ]);
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ directConnectGateway: S.String }),
        /*@__PURE__*/ S.Struct({ arn: S.String }),
      ]);
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          id: S.String,
          arn: S.String,
          description: S.String,
          bandwidth: S.String,
          attachPoint: __S(160, __c20, 0),
          environmentId: S.String,
          provider: __S(152, __c19, 0),
          location: S.String,
          type: S.String,
          state: S.String,
          sharedId: S.String,
          billingTier: S.optional(S.Number),
          ownerAccount: S.String,
          activationKey: SensitiveString,
          tags: S.optional(__S(168, __c21, 0)),
        }),
      ).annotate({ identifier: "Connection" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ connection: S.optional(__S(176, __c22, 0)) })).annotate({
        identifier: "AcceptConnectionProposalResponse",
      });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.Union([/*@__PURE__*/ S.Struct({ identifier: S.String })]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          description: S.optional(S.String),
          bandwidth: S.String,
          attachPoint: __S(160, __c20, 0),
          environmentId: S.String,
          remoteAccount: S.optional(__S(192, __c24, 0)),
          tags: S.optional(__S(168, __c21, 0)),
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateConnectionRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
