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
const svc = /*@__PURE__*/ T.AwsApiService({
  sdkId: "Outposts",
  serviceShapeName: "OutpostsOlafService",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "outposts" });
const ver = /*@__PURE__*/ T.ServiceVersion("2019-12-03");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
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
              `https://outposts-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            if (_.getAttr(PartitionResult, "name") === "aws-us-gov") {
              return e(`https://outposts.${Region}.amazonaws.com`);
            }
            return e(`https://outposts-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://outposts.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://outposts.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://outposts.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "Outposts",
  service: "Outposts",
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
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      ResourceId: /*@__PURE__*/ S.optional(S.String),
      ResourceType: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ResourceType" }),
      ),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class NotFoundException
  extends /*@__PURE__*/ S.TaggedError<NotFoundException>()(
    "NotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type CapacityTaskId = string;
export type OutpostIdentifier = string;
export interface CancelCapacityTaskInput {
  CapacityTaskId: string;
  OutpostIdentifier: string;
}
export interface CancelCapacityTaskOutput {}
export type OrderId = string;
export interface CancelOrderInput {
  OrderId: string;
}
export interface CancelOrderOutput {}
export type QuoteIdentifier = string;
export type QuoteOptionIdentifier = string;
export type SkuCode = string;
export type LineItemQuantity = number;
export interface LineItemRequest {
  CatalogItemId?: string | undefined;
  Quantity?: number | undefined;
}
export type LineItemRequestListDefinition = LineItemRequest[];
export type PaymentOption = "ALL_UPFRONT" | "NO_UPFRONT" | "PARTIAL_UPFRONT" | (string & {});
export type PaymentTerm = "THREE_YEARS" | "ONE_YEAR" | "FIVE_YEARS" | (string & {});
export interface CreateOrderInput {
  OutpostIdentifier: string;
  QuoteIdentifier?: string | undefined;
  QuoteOptionIdentifier?: string | undefined;
  LineItems?: LineItemRequest[] | undefined;
  PaymentOption: PaymentOption;
  PaymentTerm?: PaymentTerm | undefined;
}
export type OutpostIdOnly = string;
export type OrderStatus =
  | "RECEIVED"
  | "PENDING"
  | "PROCESSING"
  | "INSTALLING"
  | "FULFILLED"
  | "CANCELLED"
  | "PREPARING"
  | "IN_PROGRESS"
  | "DELIVERED"
  | "COMPLETED"
  | "ERROR"
  | (string & {});
export type LineItemId = string;
export type LineItemStatus =
  | "PREPARING"
  | "BUILDING"
  | "SHIPPED"
  | "DELIVERED"
  | "INSTALLING"
  | "INSTALLED"
  | "ERROR"
  | "CANCELLED"
  | "REPLACED"
  | (string & {});
export type TrackingId = string;
export type ShipmentCarrier = "DHL" | "DBS" | "FEDEX" | "UPS" | "EXPEDITORS" | (string & {});
export interface ShipmentInformation {
  ShipmentTrackingNumber?: string | undefined;
  ShipmentCarrier?: ShipmentCarrier | undefined;
}
export type AssetId = string;
export type MacAddress = string;
export type MacAddressList = string[];
export interface LineItemAssetInformation {
  AssetId?: string | undefined;
  MacAddressList?: string[] | undefined;
}
export type LineItemAssetInformationList = LineItemAssetInformation[];
export interface LineItem {
  CatalogItemId?: string | undefined;
  LineItemId?: string | undefined;
  Quantity?: number | undefined;
  Status?: LineItemStatus | undefined;
  ShipmentInformation?: ShipmentInformation | undefined;
  AssetInformationList?: LineItemAssetInformation[] | undefined;
  PreviousLineItemId?: string | undefined;
  PreviousOrderId?: string | undefined;
}
export type LineItemListDefinition = LineItem[];
export type ISO8601Timestamp = Date;
export type OrderType = "OUTPOST" | "REPLACEMENT" | (string & {});
export interface Order {
  OutpostId?: string | undefined;
  QuoteIdentifier?: string | undefined;
  QuoteOptionIdentifier?: string | undefined;
  OrderId?: string | undefined;
  Status?: OrderStatus | undefined;
  LineItems?: LineItem[] | undefined;
  PaymentOption?: PaymentOption | undefined;
  OrderSubmissionDate?: Date | undefined;
  OrderFulfilledDate?: Date | undefined;
  PaymentTerm?: PaymentTerm | undefined;
  OrderType?: OrderType | undefined;
}
export interface CreateOrderOutput {
  Order?: Order | undefined;
}
export type OutpostName = string;
export type OutpostDescription = string;
export type SiteId = string;
export type AvailabilityZone = string;
export type AvailabilityZoneId = string;
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export type SupportedHardwareType = "RACK" | "SERVER" | (string & {});
export interface CreateOutpostInput {
  Name: string;
  Description?: string | undefined;
  SiteId: string;
  AvailabilityZone?: string | undefined;
  AvailabilityZoneId?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  SupportedHardwareType?: SupportedHardwareType | undefined;
}
export type OutpostId = string;
export type OwnerId = string;
export type OutpostArn = string;
export type LifeCycleStatus = string;
export type SiteArn = string;
export type OutpostGeneration = "GENERATION_2" | "GENERATION_1" | (string & {});
export type RackScalingType = "SINGLE_RACK" | "MULTI_RACK" | (string & {});
export interface Outpost {
  OutpostId?: string | undefined;
  OwnerId?: string | undefined;
  OutpostArn?: string | undefined;
  SiteId?: string | undefined;
  Name?: string | undefined;
  Description?: string | undefined;
  LifeCycleStatus?: string | undefined;
  AvailabilityZone?: string | undefined;
  AvailabilityZoneId?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  SiteArn?: string | undefined;
  SupportedHardwareType?: SupportedHardwareType | undefined;
  Generation?: OutpostGeneration | undefined;
  RackScalingType?: RackScalingType | undefined;
}
export interface CreateOutpostOutput {
  Outpost?: Outpost | undefined;
}
export type VpcId = string;
export type SubnetId = string;
export type SubnetIds = string[];
export type VpcEndpointId = string;
export interface VpcInformation {
  VpcId?: string | undefined;
  SubnetIds?: string[] | undefined;
  VpcEndpointId?: string | undefined;
}
export type VpcInformationList = VpcInformation[];
export interface CreatePrivateConnectivityConfigInput {
  OutpostId: string;
  VpcInformationList: VpcInformation[];
}
export type RoleArn = string;
export type PrivateConnectivityStatus = "ENABLED" | "DISABLED" | (string & {});
export interface PrivateConnectivityConfig {
  RoleArn?: string | undefined;
  PrivateConnectivityStatus?: PrivateConnectivityStatus | undefined;
  VpcInformationList?: VpcInformation[] | undefined;
  ProvisioningRoleArn?: string | undefined;
}
export interface CreatePrivateConnectivityConfigOutput {
  PrivateConnectivityConfig?: PrivateConnectivityConfig | undefined;
  OutpostId?: string | undefined;
}
export type CountryCode = string;
export type QuoteCapacityType = "EC2" | "EBS" | "S3" | (string & {});
export interface QuoteCapacity {
  QuoteCapacityType?: QuoteCapacityType | undefined;
  Unit?: string | undefined;
  Quantity?: number | undefined;
}
export type QuoteCapacityList = QuoteCapacity[];
export type QuoteConstraintType =
  | "RACK_MAXIMUM"
  | "RACK_MAX_POWER_KVA"
  | "RACK_MAX_WEIGHT_LBS"
  | "RACK_SPACE_CONSTRAINED"
  | (string & {});
export type ConstraintValue = string;
export interface QuoteConstraint {
  QuoteConstraintType?: QuoteConstraintType | undefined;
  Value?: string | undefined;
}
export type QuoteConstraintList = QuoteConstraint[];
export type PaymentOptionList = PaymentOption[];
export type PaymentTermList = PaymentTerm[];
export type QuoteDescription = redacted.Redacted<string>;
export interface CreateQuoteInput {
  OutpostIdentifier?: string | undefined;
  CountryCode: string;
  RequestedCapacities: QuoteCapacity[];
  RequestedConstraints?: QuoteConstraint[] | undefined;
  RequestedPaymentOptions?: PaymentOption[] | undefined;
  RequestedPaymentTerms?: PaymentTerm[] | undefined;
  Description?: redacted.Redacted<string> | undefined;
}
export type QuoteId = string;
export type AccountId = string;
export type QuoteStatus = "CREATED" | "ORDER_SUBMITTED" | "EXPIRED" | (string & {});
export type StatusMessage = string;
export interface CapacitySummary {
  ExistingCapacities?: QuoteCapacity[] | undefined;
  FinalCapacities?: QuoteCapacity[] | undefined;
  CapacityChange?: QuoteCapacity[] | undefined;
}
export type QuoteSpecificationType =
  | "UPDATED_RACK"
  | "NEW_RACK"
  | "EXISTING_RACK"
  | "SERVER"
  | (string & {});
export type RackId = string;
export type QuoteRackUseType = "NETWORKING" | "COMPUTE" | (string & {});
export type RackUnitHeight = "HEIGHT_42U" | "HEIGHT_2U" | "HEIGHT_1U" | (string & {});
export type Family = string;
export type MaxSize = string;
export type Quantity = string;
export interface EC2Capacity {
  Family?: string | undefined;
  MaxSize?: string | undefined;
  Quantity?: string | undefined;
}
export type EC2CapacityListDefinition = EC2Capacity[];
export interface RackSpecificationDetails {
  RackId?: string | undefined;
  RackUse?: QuoteRackUseType | undefined;
  RackPowerDrawKva?: number | undefined;
  RackWeightLbs?: number | undefined;
  RackHeightInches?: number | undefined;
  RackWidthInches?: number | undefined;
  RackDepthInches?: number | undefined;
  RackUnitHeight?: RackUnitHeight | undefined;
  EC2Capacities?: EC2Capacity[] | undefined;
}
export interface ServerSpecificationDetails {
  ServerPowerDrawKva?: number | undefined;
  ServerWeightLbs?: number | undefined;
  ServerHeightInches?: number | undefined;
  ServerWidthInches?: number | undefined;
  ServerDepthInches?: number | undefined;
  RackUnitHeight?: RackUnitHeight | undefined;
  EC2Capacities?: EC2Capacity[] | undefined;
}
export interface QuoteSpecification {
  QuoteSpecificationType?: QuoteSpecificationType | undefined;
  ExistingRackSpecificationDetails?: RackSpecificationDetails | undefined;
  FinalRackSpecificationDetails?: RackSpecificationDetails | undefined;
  ServerSpecificationDetails?: ServerSpecificationDetails | undefined;
}
export type QuoteSpecificationList = QuoteSpecification[];
export type QuotePricingType = "SUBSCRIPTION" | (string & {});
export type CurrencyCode = "USD" | (string & {});
export interface SubscriptionPricingDetails {
  PaymentOption?: PaymentOption | undefined;
  PaymentTerm?: PaymentTerm | undefined;
  UpfrontPrice?: number | undefined;
  MonthlyRecurringPrice?: number | undefined;
  Currency?: CurrencyCode | undefined;
}
export interface PricingOption {
  PricingType?: QuotePricingType | undefined;
  SubscriptionPricingDetails?: SubscriptionPricingDetails | undefined;
}
export type PricingOptionList = PricingOption[];
export interface QuoteOption {
  QuoteOptionIdentifier?: string | undefined;
  Capacities?: QuoteCapacity[] | undefined;
  CapacitySummary?: CapacitySummary | undefined;
  Specifications?: QuoteSpecification[] | undefined;
  PricingOptions?: PricingOption[] | undefined;
}
export type QuoteOptionList = QuoteOption[];
export type OrderingRequirementType =
  | "OUTPOST_ACTIVE_CHECK_ERROR"
  | "MAXIMUM_ALLOWED_ORDERS_CHECK_ERROR"
  | "VALID_ZIP_CODE_CHECK_ERROR"
  | "RACK_PHYSICAL_PROPERTIES_CHECK_ERROR"
  | "OPERATING_ADDRESS_EXISTENCE_CHECK_ERROR"
  | "SHIPPING_ADDRESS_EXISTENCE_CHECK_ERROR"
  | "COUNTRY_CODE_MISMATCH_CHECK_ERROR"
  | "OUTPOST_GENERATION_MISMATCH_ERROR"
  | "UNSUPPORTED"
  | "OUTPOST_ID_MISSING_ON_QUOTE_ERROR"
  | "ENTERPRISE_SUPPORT_ERROR"
  | "SHIPPING_ADDRESS_MISSING_CONTACT_NAME_ERROR"
  | "SHIPPING_ADDRESS_MISSING_CONTACT_NUMBER_ERROR"
  | "SHIPPING_ADDRESS_MISSING_CONTACT_INFO_ERROR"
  | "OUTPOST_STATE_CHANGED_ERROR"
  | "OUTPOST_NOT_FOUND_ERROR"
  | "OUTPOST_RENEWAL_REQUIRED_ERROR"
  | (string & {});
export type OrderingRequirementStatus = "PASS" | "FAIL" | "EXEMPT" | (string & {});
export interface OrderingRequirement {
  StatusMessage?: string | undefined;
  OrderingRequirementType?: OrderingRequirementType | undefined;
  Status?: OrderingRequirementStatus | undefined;
}
export type OrderingRequirementList = OrderingRequirement[];
export type OrderIdentifier = string;
export interface Quote {
  QuoteId?: string | undefined;
  AccountId?: string | undefined;
  QuoteStatus?: QuoteStatus | undefined;
  StatusMessage?: string | undefined;
  OutpostArn?: string | undefined;
  CountryCode?: string | undefined;
  RequestedCapacities?: QuoteCapacity[] | undefined;
  RequestedConstraints?: QuoteConstraint[] | undefined;
  RequestedPaymentOptions?: PaymentOption[] | undefined;
  RequestedPaymentTerms?: PaymentTerm[] | undefined;
  QuoteOptions?: QuoteOption[] | undefined;
  OrderingRequirements?: OrderingRequirement[] | undefined;
  SubmittedOrderId?: string | undefined;
  CreatedDate?: Date | undefined;
  ExpirationDate?: Date | undefined;
  Description?: redacted.Redacted<string> | undefined;
}
export interface CreateQuoteOutput {
  Quote?: Quote | undefined;
}
export type AutoFillIdempotencyToken = string;
export interface CreateRenewalInput {
  PaymentOption: PaymentOption;
  PaymentTerm: PaymentTerm;
  OutpostIdentifier: string;
  ClientToken?: string | undefined;
}
export interface CreateRenewalOutput {
  PaymentOption?: PaymentOption | undefined;
  PaymentTerm?: PaymentTerm | undefined;
  OutpostId?: string | undefined;
  UpfrontPrice?: number | undefined;
  MonthlyRecurringPrice?: number | undefined;
  Currency?: CurrencyCode | undefined;
}
export type SiteName = string;
export type SiteDescription = string;
export type SiteNotes = string;
export type ContactName = string;
export type ContactPhoneNumber = string;
export type AddressLine1 = string;
export type AddressLine2 = string;
export type AddressLine3 = string;
export type City = string;
export type StateOrRegion = string;
export type DistrictOrCounty = string;
export type PostalCode = string;
export type Municipality = string;
export interface Address {
  ContactName: redacted.Redacted<string>;
  ContactPhoneNumber: redacted.Redacted<string>;
  AddressLine1: redacted.Redacted<string>;
  AddressLine2?: redacted.Redacted<string> | undefined;
  AddressLine3?: redacted.Redacted<string> | undefined;
  City: redacted.Redacted<string>;
  StateOrRegion: redacted.Redacted<string>;
  DistrictOrCounty?: redacted.Redacted<string> | undefined;
  PostalCode: redacted.Redacted<string>;
  CountryCode: redacted.Redacted<string>;
  Municipality?: redacted.Redacted<string> | undefined;
}
export type PowerDrawKva =
  | "POWER_5_KVA"
  | "POWER_10_KVA"
  | "POWER_15_KVA"
  | "POWER_30_KVA"
  | (string & {});
export type PowerPhase = "SINGLE_PHASE" | "THREE_PHASE" | (string & {});
export type PowerConnector =
  | "L6_30P"
  | "IEC309"
  | "AH530P7W"
  | "AH532P6W"
  | "CS8365C"
  | (string & {});
export type PowerFeedDrop = "ABOVE_RACK" | "BELOW_RACK" | (string & {});
export type UplinkGbps = "UPLINK_1G" | "UPLINK_10G" | "UPLINK_40G" | "UPLINK_100G" | (string & {});
export type UplinkCount =
  | "UPLINK_COUNT_1"
  | "UPLINK_COUNT_2"
  | "UPLINK_COUNT_3"
  | "UPLINK_COUNT_4"
  | "UPLINK_COUNT_5"
  | "UPLINK_COUNT_6"
  | "UPLINK_COUNT_7"
  | "UPLINK_COUNT_8"
  | "UPLINK_COUNT_12"
  | "UPLINK_COUNT_16"
  | (string & {});
export type FiberOpticCableType = "SINGLE_MODE" | "MULTI_MODE" | (string & {});
export type OpticalStandard =
  | "OPTIC_10GBASE_SR"
  | "OPTIC_10GBASE_IR"
  | "OPTIC_10GBASE_LR"
  | "OPTIC_40GBASE_SR"
  | "OPTIC_40GBASE_ESR"
  | "OPTIC_40GBASE_IR4_LR4L"
  | "OPTIC_40GBASE_LR4"
  | "OPTIC_100GBASE_SR4"
  | "OPTIC_100GBASE_CWDM4"
  | "OPTIC_100GBASE_LR4"
  | "OPTIC_100G_PSM4_MSA"
  | "OPTIC_1000BASE_LX"
  | "OPTIC_1000BASE_SX"
  | (string & {});
export type MaximumSupportedWeightLbs =
  | "NO_LIMIT"
  | "MAX_1400_LBS"
  | "MAX_1600_LBS"
  | "MAX_1800_LBS"
  | "MAX_2000_LBS"
  | (string & {});
export interface RackPhysicalProperties {
  PowerDrawKva?: PowerDrawKva | undefined;
  PowerPhase?: PowerPhase | undefined;
  PowerConnector?: PowerConnector | undefined;
  PowerFeedDrop?: PowerFeedDrop | undefined;
  UplinkGbps?: UplinkGbps | undefined;
  UplinkCount?: UplinkCount | undefined;
  FiberOpticCableType?: FiberOpticCableType | undefined;
  OpticalStandard?: OpticalStandard | undefined;
  MaximumSupportedWeightLbs?: MaximumSupportedWeightLbs | undefined;
}
export interface CreateSiteInput {
  Name: string;
  Description?: string | undefined;
  Notes?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  OperatingAddress?: Address | undefined;
  ShippingAddress?: Address | undefined;
  RackPhysicalProperties?: RackPhysicalProperties | undefined;
}
export interface Site {
  SiteId?: string | undefined;
  AccountId?: string | undefined;
  Name?: string | undefined;
  Description?: string | undefined;
  Tags?: { [key: string]: string | undefined } | undefined;
  SiteArn?: string | undefined;
  Notes?: string | undefined;
  OperatingAddressCountryCode?: string | undefined;
  OperatingAddressStateOrRegion?: string | undefined;
  OperatingAddressCity?: string | undefined;
  RackPhysicalProperties?: RackPhysicalProperties | undefined;
}
export interface CreateSiteOutput {
  Site?: Site | undefined;
}
export interface DeleteOutpostInput {
  OutpostId: string;
}
export interface DeleteOutpostOutput {}
export interface DeleteQuoteInput {
  QuoteIdentifier: string;
}
export interface DeleteQuoteOutput {}
export interface DeleteSiteInput {
  SiteId: string;
}
export interface DeleteSiteOutput {}
export interface GetCapacityTaskInput {
  CapacityTaskId: string;
  OutpostIdentifier: string;
}
export type InstanceTypeName = string;
export type InstanceTypeCount = number;
export interface InstanceTypeCapacity {
  InstanceType: string;
  Count: number;
}
export type RequestedInstancePools = InstanceTypeCapacity[];
export type InstanceId = string;
export type InstanceIdList = string[];
export type AccountIdList = string[];
export type AWSServiceName =
  | "AWS"
  | "EC2"
  | "EKS"
  | "ELASTICACHE"
  | "ELB"
  | "RDS"
  | "ROUTE53"
  | (string & {});
export type AWSServiceNameList = AWSServiceName[];
export interface InstancesToExclude {
  Instances?: string[] | undefined;
  AccountIds?: string[] | undefined;
  Services?: AWSServiceName[] | undefined;
}
export type DryRun = boolean;
export type CapacityTaskStatus =
  | "REQUESTED"
  | "IN_PROGRESS"
  | "FAILED"
  | "COMPLETED"
  | "WAITING_FOR_EVACUATION"
  | "CANCELLATION_IN_PROGRESS"
  | "CANCELLED"
  | (string & {});
export type CapacityTaskStatusReason = string;
export type CapacityTaskFailureType =
  | "UNSUPPORTED_CAPACITY_CONFIGURATION"
  | "UNEXPECTED_ASSET_STATE"
  | "BLOCKING_INSTANCES_NOT_EVACUATED"
  | "INTERNAL_SERVER_ERROR"
  | "RESOURCE_NOT_FOUND"
  | (string & {});
export interface CapacityTaskFailure {
  Reason: string;
  Type?: CapacityTaskFailureType | undefined;
}
export type TaskActionOnBlockingInstances = "WAIT_FOR_EVACUATION" | "FAIL_TASK" | (string & {});
export interface GetCapacityTaskOutput {
  CapacityTaskId?: string | undefined;
  OutpostId?: string | undefined;
  OrderId?: string | undefined;
  AssetId?: string | undefined;
  RequestedInstancePools?: InstanceTypeCapacity[] | undefined;
  InstancesToExclude?: InstancesToExclude | undefined;
  DryRun?: boolean | undefined;
  CapacityTaskStatus?: CapacityTaskStatus | undefined;
  Failed?: CapacityTaskFailure | undefined;
  CreationDate?: Date | undefined;
  CompletionDate?: Date | undefined;
  LastModifiedDate?: Date | undefined;
  TaskActionOnBlockingInstances?: TaskActionOnBlockingInstances | undefined;
}
export interface GetCatalogItemInput {
  CatalogItemId: string;
}
export type CatalogItemStatus = "AVAILABLE" | "DISCONTINUED" | (string & {});
export type CatalogItemPowerKva = number;
export type CatalogItemWeightLbs = number;
export type SupportedUplinkGbps = number;
export type SupportedUplinkGbpsListDefinition = number[];
export type SupportedStorageEnum = "EBS" | "S3" | (string & {});
export type SupportedStorageList = SupportedStorageEnum[];
export interface CatalogItem {
  CatalogItemId?: string | undefined;
  ItemStatus?: CatalogItemStatus | undefined;
  EC2Capacities?: EC2Capacity[] | undefined;
  PowerKva?: number | undefined;
  WeightLbs?: number | undefined;
  SupportedUplinkGbps?: number[] | undefined;
  SupportedStorage?: SupportedStorageEnum[] | undefined;
  RackScalingType?: RackScalingType | undefined;
}
export interface GetCatalogItemOutput {
  CatalogItem?: CatalogItem | undefined;
}
export type ConnectionId = string;
export interface GetConnectionRequest {
  ConnectionId: string;
}
export type WireGuardPublicKey = string;
export type ServerEndpoint = string;
export type CIDR = string;
export type CIDRList = string[];
export interface ConnectionDetails {
  ClientPublicKey?: string | undefined;
  ServerPublicKey?: string | undefined;
  ServerEndpoint?: string | undefined;
  ClientTunnelAddress?: string | undefined;
  ServerTunnelAddress?: string | undefined;
  AllowedIps?: string[] | undefined;
}
export interface GetConnectionResponse {
  ConnectionId?: string | undefined;
  ConnectionDetails?: ConnectionDetails | undefined;
}
export interface GetOrderInput {
  OrderId: string;
}
export interface GetOrderOutput {
  Order?: Order | undefined;
}
export interface GetOutpostInput {
  OutpostId: string;
}
export interface GetOutpostOutput {
  Outpost?: Outpost | undefined;
}
export type Token = string;
export type MaxResults1000 = number;
export interface GetOutpostBillingInformationInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  OutpostIdentifier: string;
}
export type SubscriptionType = "ORIGINAL" | "RENEWAL" | "CAPACITY_INCREASE" | (string & {});
export type SubscriptionStatus = "ACTIVE" | "PENDING" | "INACTIVE" | "CANCELLED" | (string & {});
export type OrderIdList = string[];
export interface Subscription {
  SubscriptionId?: string | undefined;
  SubscriptionType?: SubscriptionType | undefined;
  SubscriptionStatus?: SubscriptionStatus | undefined;
  OrderIds?: string[] | undefined;
  BeginDate?: Date | undefined;
  EndDate?: Date | undefined;
  Currency?: CurrencyCode | undefined;
  MonthlyRecurringPrice?: number | undefined;
  UpfrontPrice?: number | undefined;
}
export type SubscriptionList = Subscription[];
export interface GetOutpostBillingInformationOutput {
  NextToken?: string | undefined;
  Subscriptions?: Subscription[] | undefined;
  ContractEndDate?: string | undefined;
  PaymentTerm?: PaymentTerm | undefined;
  PaymentOption?: PaymentOption | undefined;
}
export interface GetOutpostInstanceTypesInput {
  OutpostId: string;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type InstanceType = string;
export type VCPUCount = number;
export interface InstanceTypeItem {
  InstanceType?: string | undefined;
  VCPUs?: number | undefined;
}
export type InstanceTypeListDefinition = InstanceTypeItem[];
export interface GetOutpostInstanceTypesOutput {
  InstanceTypes?: InstanceTypeItem[] | undefined;
  NextToken?: string | undefined;
  OutpostId?: string | undefined;
  OutpostArn?: string | undefined;
}
export type AssetIdInput = string;
export interface GetOutpostSupportedInstanceTypesInput {
  OutpostIdentifier: string;
  OrderId?: string | undefined;
  AssetId?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface GetOutpostSupportedInstanceTypesOutput {
  InstanceTypes?: InstanceTypeItem[] | undefined;
  NextToken?: string | undefined;
}
export interface GetPrivateConnectivityConfigInput {
  OutpostId: string;
}
export interface GetPrivateConnectivityConfigOutput {
  PrivateConnectivityConfig?: PrivateConnectivityConfig | undefined;
}
export interface GetQuoteInput {
  QuoteIdentifier: string;
}
export interface GetQuoteOutput {
  Quote?: Quote | undefined;
}
export interface GetRenewalPricingInput {
  OutpostIdentifier: string;
}
export type PricingResult = "PRICED" | "UNABLE_TO_PRICE" | (string & {});
export interface GetRenewalPricingOutput {
  PricingResult?: PricingResult | undefined;
  PricingOptions?: PricingOption[] | undefined;
}
export interface GetSiteInput {
  SiteId: string;
}
export interface GetSiteOutput {
  Site?: Site | undefined;
}
export type AddressType = "SHIPPING_ADDRESS" | "OPERATING_ADDRESS" | (string & {});
export interface GetSiteAddressInput {
  SiteId: string;
  AddressType: AddressType;
}
export interface GetSiteAddressOutput {
  SiteId?: string | undefined;
  AddressType?: AddressType | undefined;
  Address?: Address | undefined;
}
export type AssetIdList = string[];
export type OutpostInstanceType = string;
export type OutpostInstanceTypeList = string[];
export interface ListAssetInstancesInput {
  OutpostIdentifier: string;
  AssetIdFilter?: string[] | undefined;
  InstanceTypeFilter?: string[] | undefined;
  AccountIdFilter?: string[] | undefined;
  AwsServiceFilter?: AWSServiceName[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface AssetInstance {
  InstanceId?: string | undefined;
  InstanceType?: string | undefined;
  AssetId?: string | undefined;
  AccountId?: string | undefined;
  AwsServiceName?: AWSServiceName | undefined;
}
export type AssetInstanceList = AssetInstance[];
export interface ListAssetInstancesOutput {
  AssetInstances?: AssetInstance[] | undefined;
  NextToken?: string | undefined;
}
export type HostId = string;
export type HostIdList = string[];
export type AssetState = "ACTIVE" | "RETIRING" | "ISOLATED" | "INSTALLING" | (string & {});
export type StatusList = AssetState[];
export type AssetType =
  | "COMPUTE"
  | "STORAGE"
  | "POWERSHELF"
  | "SWITCH"
  | "NETWORKING"
  | (string & {});
export type AssetTypeList = AssetType[];
export interface ListAssetsInput {
  OutpostIdentifier: string;
  HostIdFilter?: string[] | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  StatusFilter?: AssetState[] | undefined;
  AssetTypeFilter?: AssetType[] | undefined;
}
export type ComputeAssetState = "ACTIVE" | "ISOLATED" | "RETIRING" | "INSTALLING" | (string & {});
export type InstanceFamilyName = string;
export type InstanceFamilies = string[];
export interface AssetInstanceTypeCapacity {
  InstanceType: string;
  Count: number;
}
export type AssetInstanceCapacityList = AssetInstanceTypeCapacity[];
export interface ComputeAttributes {
  HostId?: string | undefined;
  State?: ComputeAssetState | undefined;
  InstanceFamilies?: string[] | undefined;
  InstanceTypeCapacities?: AssetInstanceTypeCapacity[] | undefined;
  MaxVcpus?: number | undefined;
}
export type RackElevation = number;
export interface AssetLocation {
  RackElevation?: number | undefined;
}
export interface AssetInfo {
  AssetId?: string | undefined;
  RackId?: string | undefined;
  AssetType?: AssetType | undefined;
  ComputeAttributes?: ComputeAttributes | undefined;
  AssetLocation?: AssetLocation | undefined;
}
export type AssetListDefinition = AssetInfo[];
export interface ListAssetsOutput {
  Assets?: AssetInfo[] | undefined;
  NextToken?: string | undefined;
}
export interface ListBlockingInstancesForCapacityTaskInput {
  OutpostIdentifier: string;
  CapacityTaskId: string;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export interface BlockingInstance {
  InstanceId?: string | undefined;
  AccountId?: string | undefined;
  AwsServiceName?: AWSServiceName | undefined;
}
export type BlockingInstancesList = BlockingInstance[];
export interface ListBlockingInstancesForCapacityTaskOutput {
  BlockingInstances?: BlockingInstance[] | undefined;
  NextToken?: string | undefined;
}
export type CapacityTaskStatusList = CapacityTaskStatus[];
export interface ListCapacityTasksInput {
  OutpostIdentifierFilter?: string | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
  CapacityTaskStatusFilter?: CapacityTaskStatus[] | undefined;
}
export interface CapacityTaskSummary {
  CapacityTaskId?: string | undefined;
  OutpostId?: string | undefined;
  OrderId?: string | undefined;
  AssetId?: string | undefined;
  CapacityTaskStatus?: CapacityTaskStatus | undefined;
  CreationDate?: Date | undefined;
  CompletionDate?: Date | undefined;
  LastModifiedDate?: Date | undefined;
}
export type CapacityTaskList = CapacityTaskSummary[];
export interface ListCapacityTasksOutput {
  CapacityTasks?: CapacityTaskSummary[] | undefined;
  NextToken?: string | undefined;
}
export type CatalogItemClass = "RACK" | "SERVER" | (string & {});
export type CatalogItemClassList = CatalogItemClass[];
export type EC2FamilyList = string[];
export interface ListCatalogItemsInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  ItemClassFilter?: CatalogItemClass[] | undefined;
  SupportedStorageFilter?: SupportedStorageEnum[] | undefined;
  EC2FamilyFilter?: string[] | undefined;
}
export type CatalogItemListDefinition = CatalogItem[];
export interface ListCatalogItemsOutput {
  CatalogItems?: CatalogItem[] | undefined;
  NextToken?: string | undefined;
}
export interface ListOrderableInstanceTypesInput {
  OutpostGenerationFilter?: OutpostGeneration | undefined;
  MaxResults?: number | undefined;
  NextToken?: string | undefined;
}
export type MemoryInMib = number;
export type NetworkPerformance = string;
export type FormFactor = "RACK" | "SERVER" | (string & {});
export interface FormFactorConfig {
  FormFactor?: FormFactor | undefined;
  OutpostGeneration?: OutpostGeneration | undefined;
}
export type FormFactorConfigList = FormFactorConfig[];
export interface DetailedInstanceTypeItem {
  InstanceType?: string | undefined;
  VCPUs?: number | undefined;
  MemoryInMib?: number | undefined;
  NetworkPerformance?: string | undefined;
  FormFactorConfigs?: FormFactorConfig[] | undefined;
}
export type DetailedInstanceTypeListDefinition = DetailedInstanceTypeItem[];
export interface ListOrderableInstanceTypesOutput {
  InstanceTypes?: DetailedInstanceTypeItem[] | undefined;
  NextToken?: string | undefined;
}
export interface ListOrdersInput {
  OutpostIdentifierFilter?: string | undefined;
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export type LineItemStatusCounts = { [key in LineItemStatus]?: number | undefined };
export interface OrderSummary {
  OutpostId?: string | undefined;
  OrderId?: string | undefined;
  OrderType?: OrderType | undefined;
  Status?: OrderStatus | undefined;
  LineItemCountsByStatus?: { [key: string]: number | undefined } | undefined;
  OrderSubmissionDate?: Date | undefined;
  OrderFulfilledDate?: Date | undefined;
}
export type OrderSummaryListDefinition = OrderSummary[];
export interface ListOrdersOutput {
  Orders?: OrderSummary[] | undefined;
  NextToken?: string | undefined;
}
export type LifeCycleStatusList = string[];
export type AvailabilityZoneList = string[];
export type AvailabilityZoneIdList = string[];
export interface ListOutpostsInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  LifeCycleStatusFilter?: string[] | undefined;
  AvailabilityZoneFilter?: string[] | undefined;
  AvailabilityZoneIdFilter?: string[] | undefined;
}
export type OutpostListDefinition = Outpost[];
export interface ListOutpostsOutput {
  Outposts?: Outpost[] | undefined;
  NextToken?: string | undefined;
}
export interface ListQuotesInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
}
export interface QuoteSummary {
  QuoteId?: string | undefined;
  AccountId?: string | undefined;
  QuoteStatus?: QuoteStatus | undefined;
  StatusMessage?: string | undefined;
  OutpostArn?: string | undefined;
  CountryCode?: string | undefined;
  RequestedCapacities?: QuoteCapacity[] | undefined;
  RequestedConstraints?: QuoteConstraint[] | undefined;
  RequestedPaymentOptions?: PaymentOption[] | undefined;
  RequestedPaymentTerms?: PaymentTerm[] | undefined;
  QuoteOptions?: QuoteOption[] | undefined;
  SubmittedOrderId?: string | undefined;
  CreatedDate?: Date | undefined;
  ExpirationDate?: Date | undefined;
  Description?: redacted.Redacted<string> | undefined;
}
export type QuoteSummaryListDefinition = QuoteSummary[];
export interface ListQuotesOutput {
  Quotes?: QuoteSummary[] | undefined;
  NextToken?: string | undefined;
}
export type CountryCodeList = string[];
export type StateOrRegionList = string[];
export type CityList = string[];
export interface ListSitesInput {
  NextToken?: string | undefined;
  MaxResults?: number | undefined;
  OperatingAddressCountryCodeFilter?: string[] | undefined;
  OperatingAddressStateOrRegionFilter?: string[] | undefined;
  OperatingAddressCityFilter?: string[] | undefined;
}
export type SiteListDefinition = Site[];
export interface ListSitesOutput {
  Sites?: Site[] | undefined;
  NextToken?: string | undefined;
}
export type Arn = string;
export interface ListTagsForResourceRequest {
  ResourceArn: string;
}
export interface ListTagsForResourceResponse {
  Tags?: { [key: string]: string | undefined } | undefined;
}
export interface StartCapacityTaskInput {
  OutpostIdentifier: string;
  OrderId?: string | undefined;
  AssetId?: string | undefined;
  InstancePools: InstanceTypeCapacity[];
  InstancesToExclude?: InstancesToExclude | undefined;
  DryRun?: boolean | undefined;
  TaskActionOnBlockingInstances?: TaskActionOnBlockingInstances | undefined;
}
export interface StartCapacityTaskOutput {
  CapacityTaskId?: string | undefined;
  OutpostId?: string | undefined;
  OrderId?: string | undefined;
  AssetId?: string | undefined;
  RequestedInstancePools?: InstanceTypeCapacity[] | undefined;
  InstancesToExclude?: InstancesToExclude | undefined;
  DryRun?: boolean | undefined;
  CapacityTaskStatus?: CapacityTaskStatus | undefined;
  Failed?: CapacityTaskFailure | undefined;
  CreationDate?: Date | undefined;
  CompletionDate?: Date | undefined;
  LastModifiedDate?: Date | undefined;
  TaskActionOnBlockingInstances?: TaskActionOnBlockingInstances | undefined;
}
export type DeviceSerialNumber = string;
export type NetworkInterfaceDeviceIndex = number;
export interface StartConnectionRequest {
  DeviceSerialNumber?: string | undefined;
  AssetId: string;
  ClientPublicKey: string;
  NetworkInterfaceDeviceIndex: number;
}
export type UnderlayIpAddress = string;
export interface StartConnectionResponse {
  ConnectionId?: string | undefined;
  UnderlayIpAddress?: string | undefined;
}
export type ValidateOnly = boolean;
export interface StartOutpostDecommissionInput {
  OutpostIdentifier: string;
  ValidateOnly?: boolean | undefined;
}
export type DecommissionRequestStatus = "SKIPPED" | "BLOCKED" | "REQUESTED" | (string & {});
export type BlockingResourceType =
  | "EC2_INSTANCE"
  | "OUTPOST_RAM_SHARE"
  | "LGW_ROUTING_DOMAIN"
  | "LGW_ROUTE_TABLE"
  | "LGW_VIRTUAL_INTERFACE_GROUP"
  | "OUTPOST_ORDER_CANCELLABLE"
  | "OUTPOST_ORDER_INTERVENTION_REQUIRED"
  | (string & {});
export type BlockingResourceTypeList = BlockingResourceType[];
export interface StartOutpostDecommissionOutput {
  Status?: DecommissionRequestStatus | undefined;
  BlockingResourceTypes?: BlockingResourceType[] | undefined;
}
export interface TagResourceRequest {
  ResourceArn: string;
  Tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  ResourceArn: string;
  TagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateOutpostInput {
  OutpostId: string;
  Name?: string | undefined;
  Description?: string | undefined;
  SupportedHardwareType?: SupportedHardwareType | undefined;
}
export interface UpdateOutpostOutput {
  Outpost?: Outpost | undefined;
}
export type OutpostIdentifierOrEmpty = string;
export interface UpdateQuoteInput {
  QuoteIdentifier: string;
  OutpostIdentifier?: string | undefined;
  CountryCode?: string | undefined;
  RequestedCapacities?: QuoteCapacity[] | undefined;
  RequestedConstraints?: QuoteConstraint[] | undefined;
  RequestedPaymentOptions?: PaymentOption[] | undefined;
  RequestedPaymentTerms?: PaymentTerm[] | undefined;
  Description?: redacted.Redacted<string> | undefined;
}
export interface UpdateQuoteOutput {
  Quote?: Quote | undefined;
}
export interface UpdateSiteInput {
  SiteId: string;
  Name?: string | undefined;
  Description?: string | undefined;
  Notes?: string | undefined;
}
export interface UpdateSiteOutput {
  Site?: Site | undefined;
}
export interface UpdateSiteAddressInput {
  SiteId: string;
  AddressType: AddressType;
  Address: Address;
}
export interface UpdateSiteAddressOutput {
  AddressType?: AddressType | undefined;
  Address?: Address | undefined;
}
export interface UpdateSiteRackPhysicalPropertiesInput {
  SiteId: string;
  PowerDrawKva?: PowerDrawKva | undefined;
  PowerPhase?: PowerPhase | undefined;
  PowerConnector?: PowerConnector | undefined;
  PowerFeedDrop?: PowerFeedDrop | undefined;
  UplinkGbps?: UplinkGbps | undefined;
  UplinkCount?: UplinkCount | undefined;
  FiberOpticCableType?: FiberOpticCableType | undefined;
  OpticalStandard?: OpticalStandard | undefined;
  MaximumSupportedWeightLbs?: MaximumSupportedWeightLbs | undefined;
}
export interface UpdateSiteRackPhysicalPropertiesOutput {
  Site?: Site | undefined;
}
export type ErrorMessage = string;
export type ResourceType = "OUTPOST" | "ORDER" | (string & {});
export type CancelCapacityTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Cancels the capacity task.
 */
export const cancelCapacityTask: API.OperationMethod<
  CancelCapacityTaskInput & RegionInput,
  CancelCapacityTaskOutput,
  CancelCapacityTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<CancelCapacityTaskInput>,
  output: __S(880, __c55, 0) as any as S.Schema<CancelCapacityTaskOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelCapacityTask",
  telemetry: TELEMETRY,
  span: "CancelCapacityTask",
}));

export type CancelOrderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Cancels the specified order for an Outpost.
 */
export const cancelOrder: API.OperationMethod<
  CancelOrderInput & RegionInput,
  CancelOrderOutput,
  CancelOrderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c56, 0) as any as S.Schema<CancelOrderInput>,
  output: __S(880, __c55, 0) as any as S.Schema<CancelOrderOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CancelOrder",
  telemetry: TELEMETRY,
  span: "CancelOrder",
}));

export type CreateOrderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates an order for an Outpost.
 */
export const createOrder: API.OperationMethod<
  CreateOrderInput & RegionInput,
  CreateOrderOutput,
  CreateOrderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(914, __c57, 2) as any as S.Schema<CreateOrderInput>,
  output: __S(950, __c59, 6) as any as S.Schema<CreateOrderOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOrder",
  telemetry: TELEMETRY,
  span: "CreateOrder",
}));

export type CreateOutpostError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates an Outpost.
 *
 * You can specify either an Availability one or an AZ ID.
 */
export const createOutpost: API.OperationMethod<
  CreateOutpostInput & RegionInput,
  CreateOutpostOutput,
  CreateOutpostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c60, 0) as any as S.Schema<CreateOutpostInput>,
  output: __S(1008, __c63, 0) as any as S.Schema<CreateOutpostOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateOutpost",
  telemetry: TELEMETRY,
  span: "CreateOutpost",
}));

export type CreatePrivateConnectivityConfigError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Creates the private connectivity configuration for the specified Outpost. Private
 * connectivity establishes a service link VPN connection between the Outpost and its home
 * Amazon Web Services Region using a VPC and subnet that you specify, which allows the service link traffic
 * to flow through your VPC and minimizes public internet exposure.
 */
export const createPrivateConnectivityConfig: API.OperationMethod<
  CreatePrivateConnectivityConfigInput & RegionInput,
  CreatePrivateConnectivityConfigOutput,
  CreatePrivateConnectivityConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<CreatePrivateConnectivityConfigInput>,
  output: __S(1, __c0, 1) as any as S.Schema<CreatePrivateConnectivityConfigOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreatePrivateConnectivityConfig",
  telemetry: TELEMETRY,
  span: "CreatePrivateConnectivityConfig",
}));

export type CreateQuoteError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Creates a quote for an Outpost. A quote provides pricing and configuration options based
 * on the requested capacity. You can optionally associate the quote with an existing Outpost or
 * create a standalone quote by specifying only the country code and requested capacities.
 */
export const createQuote: API.OperationMethod<
  CreateQuoteInput & RegionInput,
  CreateQuoteOutput,
  CreateQuoteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<CreateQuoteInput>,
  output: __S(115, __c7, 3) as any as S.Schema<CreateQuoteOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateQuote",
  telemetry: TELEMETRY,
  span: "CreateQuote",
}));

export type CreateRenewalError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Creates a renewal contract for the specified Outpost.
 */
export const createRenewal: API.OperationMethod<
  CreateRenewalInput & RegionInput,
  CreateRenewalOutput,
  CreateRenewalError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c8, 0) as any as S.Schema<CreateRenewalInput>,
  output: __S(129, __c8, 1) as any as S.Schema<CreateRenewalOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRenewal",
  telemetry: TELEMETRY,
  span: "CreateRenewal",
}));

export type CreateSiteError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ValidationException
  | CommonErrors;
/**
 * Creates a site for an Outpost.
 */
export const createSite: API.OperationMethod<
  CreateSiteInput & RegionInput,
  CreateSiteOutput,
  CreateSiteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(144, __c9, 0) as any as S.Schema<CreateSiteInput>,
  output: __S(176, __c11, 0) as any as S.Schema<CreateSiteOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSite",
  telemetry: TELEMETRY,
  span: "CreateSite",
}));

export type DeleteOutpostError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified Outpost.
 */
export const deleteOutpost: API.OperationMethod<
  DeleteOutpostInput & RegionInput,
  DeleteOutpostOutput,
  DeleteOutpostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<DeleteOutpostInput>,
  output: __S(880, __c55, 0) as any as S.Schema<DeleteOutpostOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteOutpost",
  telemetry: TELEMETRY,
  span: "DeleteOutpost",
}));

export type DeleteQuoteError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified quote.
 */
export const deleteQuote: API.OperationMethod<
  DeleteQuoteInput & RegionInput,
  DeleteQuoteOutput,
  DeleteQuoteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<DeleteQuoteInput>,
  output: __S(880, __c55, 0) as any as S.Schema<DeleteQuoteOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteQuote",
  telemetry: TELEMETRY,
  span: "DeleteQuote",
}));

export type DeleteSiteError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes the specified site.
 */
export const deleteSite: API.OperationMethod<
  DeleteSiteInput & RegionInput,
  DeleteSiteOutput,
  DeleteSiteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<DeleteSiteInput>,
  output: __S(880, __c55, 0) as any as S.Schema<DeleteSiteOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSite",
  telemetry: TELEMETRY,
  span: "DeleteSite",
}));

export type GetCapacityTaskError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets details of the specified capacity task.
 */
export const getCapacityTask: API.OperationMethod<
  GetCapacityTaskInput & RegionInput,
  GetCapacityTaskOutput,
  GetCapacityTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<GetCapacityTaskInput>,
  output: __S(290, __c18, 2) as any as S.Schema<GetCapacityTaskOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCapacityTask",
  telemetry: TELEMETRY,
  span: "GetCapacityTask",
}));

export type GetCatalogItemError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about the specified catalog item.
 */
export const getCatalogItem: API.OperationMethod<
  GetCatalogItemInput & RegionInput,
  GetCatalogItemOutput,
  GetCatalogItemError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<GetCatalogItemInput>,
  output: __S(305, __c19, 1) as any as S.Schema<GetCatalogItemOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCatalogItem",
  telemetry: TELEMETRY,
  span: "GetCatalogItem",
}));

export type GetConnectionError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services uses this action to install Outpost servers.
 *
 * Gets information about the specified connection.
 *
 * Use CloudTrail to monitor this action or Amazon Web Services managed policy for Amazon Web Services Outposts to secure it. For
 * more information, see
 * Amazon Web Services managed policies for Amazon Web Services Outposts and
 * Logging Amazon Web Services Outposts API calls with Amazon Web Services CloudTrail in the *Amazon Web Services Outposts User Guide*.
 */
export const getConnection: API.OperationMethod<
  GetConnectionRequest & RegionInput,
  GetConnectionResponse,
  GetConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<GetConnectionRequest>,
  output: __S(338, __c21, 2) as any as S.Schema<GetConnectionResponse>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetConnection",
  telemetry: TELEMETRY,
  span: "GetConnection",
}));

export type GetOrderError =
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about the specified order.
 */
export const getOrder: API.OperationMethod<
  GetOrderInput & RegionInput,
  GetOrderOutput,
  GetOrderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c22, 0) as any as S.Schema<GetOrderInput>,
  output: __S(950, __c59, 6) as any as S.Schema<GetOrderOutput>,
  errors: [InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOrder",
  telemetry: TELEMETRY,
  span: "GetOrder",
}));

export type GetOutpostError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about the specified Outpost.
 */
export const getOutpost: API.OperationMethod<
  GetOutpostInput & RegionInput,
  GetOutpostOutput,
  GetOutpostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<GetOutpostInput>,
  output: __S(1008, __c63, 0) as any as S.Schema<GetOutpostOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOutpost",
  telemetry: TELEMETRY,
  span: "GetOutpost",
}));

export type GetOutpostBillingInformationError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | CommonErrors;
/**
 * Gets current and historical billing information about the specified Outpost.
 */
export const getOutpostBillingInformation: API.PaginatedOperationMethod<
  GetOutpostBillingInformationInput & RegionInput,
  GetOutpostBillingInformationOutput,
  GetOutpostBillingInformationError,
  Credentials | HttpClient.HttpClient,
  Subscription
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(384, __c24, 0) as any as S.Schema<GetOutpostBillingInformationInput>,
  output: __S(387, __c24, 3) as any as S.Schema<GetOutpostBillingInformationOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOutpostBillingInformation",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Subscriptions",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetOutpostBillingInformation",
})) as any;

export type GetOutpostInstanceTypesError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets the instance types for the specified Outpost.
 */
export const getOutpostInstanceTypes: API.PaginatedOperationMethod<
  GetOutpostInstanceTypesInput & RegionInput,
  GetOutpostInstanceTypesOutput,
  GetOutpostInstanceTypesError,
  Credentials | HttpClient.HttpClient,
  InstanceTypeItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<GetOutpostInstanceTypesInput>,
  output: __S(401, __c25, 1) as any as S.Schema<GetOutpostInstanceTypesOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOutpostInstanceTypes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "InstanceTypes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetOutpostInstanceTypes",
})) as any;

export type GetOutpostSupportedInstanceTypesError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets the instance types that an Outpost can support in `InstanceTypeCapacity`.
 * This will generally include instance types that are not currently configured and therefore
 * cannot be launched with the current Outpost capacity configuration.
 */
export const getOutpostSupportedInstanceTypes: API.PaginatedOperationMethod<
  GetOutpostSupportedInstanceTypesInput & RegionInput,
  GetOutpostSupportedInstanceTypesOutput,
  GetOutpostSupportedInstanceTypesError,
  Credentials | HttpClient.HttpClient,
  InstanceTypeItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<GetOutpostSupportedInstanceTypesInput>,
  output: __S(433, __c27, 1) as any as S.Schema<GetOutpostSupportedInstanceTypesOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOutpostSupportedInstanceTypes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "InstanceTypes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "GetOutpostSupportedInstanceTypes",
})) as any;

export type GetPrivateConnectivityConfigError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets the private connectivity configuration for the specified Outpost.
 */
export const getPrivateConnectivityConfig: API.OperationMethod<
  GetPrivateConnectivityConfigInput & RegionInput,
  GetPrivateConnectivityConfigOutput,
  GetPrivateConnectivityConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c28, 0) as any as S.Schema<GetPrivateConnectivityConfigInput>,
  output: __S(449, __c28, 1) as any as S.Schema<GetPrivateConnectivityConfigOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPrivateConnectivityConfig",
  telemetry: TELEMETRY,
  span: "GetPrivateConnectivityConfig",
}));

export type GetQuoteError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about the specified quote.
 */
export const getQuote: API.OperationMethod<
  GetQuoteInput & RegionInput,
  GetQuoteOutput,
  GetQuoteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<GetQuoteInput>,
  output: __S(115, __c7, 3) as any as S.Schema<GetQuoteOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetQuote",
  telemetry: TELEMETRY,
  span: "GetQuote",
}));

export type GetRenewalPricingError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets all available renewal pricing options for the specified Outpost.
 */
export const getRenewalPricing: API.OperationMethod<
  GetRenewalPricingInput & RegionInput,
  GetRenewalPricingOutput,
  GetRenewalPricingError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<GetRenewalPricingInput>,
  output: __S(481, __c30, 1) as any as S.Schema<GetRenewalPricingOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRenewalPricing",
  telemetry: TELEMETRY,
  span: "GetRenewalPricing",
}));

export type GetSiteError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets information about the specified Outpost site.
 */
export const getSite: API.OperationMethod<
  GetSiteInput & RegionInput,
  GetSiteOutput,
  GetSiteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<GetSiteInput>,
  output: __S(176, __c11, 0) as any as S.Schema<GetSiteOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSite",
  telemetry: TELEMETRY,
  span: "GetSite",
}));

export type GetSiteAddressError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Gets the site address of the specified site.
 */
export const getSiteAddress: API.OperationMethod<
  GetSiteAddressInput & RegionInput,
  GetSiteAddressOutput,
  GetSiteAddressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<GetSiteAddressInput>,
  output: __S(513, __c32, 1) as any as S.Schema<GetSiteAddressOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSiteAddress",
  telemetry: TELEMETRY,
  span: "GetSiteAddress",
}));

export type ListAssetInstancesError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * A list of Amazon EC2 instances, belonging to all accounts, running on the specified Outpost.
 * Does not include Amazon EBS or Amazon S3 instances.
 */
export const listAssetInstances: API.PaginatedOperationMethod<
  ListAssetInstancesInput & RegionInput,
  ListAssetInstancesOutput,
  ListAssetInstancesError,
  Credentials | HttpClient.HttpClient,
  AssetInstance
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<ListAssetInstancesInput>,
  output: __S(531, __c33, 3) as any as S.Schema<ListAssetInstancesOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssetInstances",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "AssetInstances",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssetInstances",
})) as any;

export type ListAssetsError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the hardware assets for the specified Outpost.
 *
 * Use filters to return specific results. If you specify multiple filters, the results include only the resources that match
 * all of the specified filters. For a filter where you can specify multiple values, the results include
 * items that match any of the values that you specify for the filter.
 */
export const listAssets: API.PaginatedOperationMethod<
  ListAssetsInput & RegionInput,
  ListAssetsOutput,
  ListAssetsError,
  Credentials | HttpClient.HttpClient,
  AssetInfo
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<ListAssetsInput>,
  output: __S(549, __c34, 5) as any as S.Schema<ListAssetsOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAssets",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Assets",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListAssets",
})) as any;

export type ListBlockingInstancesForCapacityTaskError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * A list of Amazon EC2 instances running on the Outpost and belonging to the account that
 * initiated the capacity task. Use this list to specify the instances you cannot stop to free up
 * capacity to run the capacity task.
 */
export const listBlockingInstancesForCapacityTask: API.PaginatedOperationMethod<
  ListBlockingInstancesForCapacityTaskInput & RegionInput,
  ListBlockingInstancesForCapacityTaskOutput,
  ListBlockingInstancesForCapacityTaskError,
  Credentials | HttpClient.HttpClient,
  BlockingInstance
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<ListBlockingInstancesForCapacityTaskInput>,
  output: __S(563, __c35, 3) as any as S.Schema<ListBlockingInstancesForCapacityTaskOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBlockingInstancesForCapacityTask",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "BlockingInstances",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBlockingInstancesForCapacityTask",
})) as any;

export type ListCapacityTasksError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the capacity tasks for your Amazon Web Services account.
 *
 * Use filters to return specific results. If you specify multiple filters, the results include only the resources that match
 * all of the specified filters. For a filter where you can specify multiple values, the results include
 * items that match any of the values that you specify for the filter.
 */
export const listCapacityTasks: API.PaginatedOperationMethod<
  ListCapacityTasksInput & RegionInput,
  ListCapacityTasksOutput,
  ListCapacityTasksError,
  Credentials | HttpClient.HttpClient,
  CapacityTaskSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<ListCapacityTasksInput>,
  output: __S(579, __c36, 3) as any as S.Schema<ListCapacityTasksOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCapacityTasks",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CapacityTasks",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCapacityTasks",
})) as any;

export type ListCatalogItemsError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the items in the catalog.
 *
 * Use filters to return specific results. If you specify multiple filters, the results include only the resources that match
 * all of the specified filters. For a filter where you can specify multiple values, the results include
 * items that match any of the values that you specify for the filter.
 */
export const listCatalogItems: API.PaginatedOperationMethod<
  ListCatalogItemsInput & RegionInput,
  ListCatalogItemsOutput,
  ListCatalogItemsError,
  Credentials | HttpClient.HttpClient,
  CatalogItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<ListCatalogItemsInput>,
  output: __S(594, __c37, 2) as any as S.Schema<ListCatalogItemsOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCatalogItems",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "CatalogItems",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCatalogItems",
})) as any;

export type ListOrderableInstanceTypesError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the instance types that can be ordered for an Outpost. You can filter the results
 * by Outpost generation.
 */
export const listOrderableInstanceTypes: API.PaginatedOperationMethod<
  ListOrderableInstanceTypesInput & RegionInput,
  ListOrderableInstanceTypesOutput,
  ListOrderableInstanceTypesError,
  Credentials | HttpClient.HttpClient,
  DetailedInstanceTypeItem
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<ListOrderableInstanceTypesInput>,
  output: __S(613, __c38, 5) as any as S.Schema<ListOrderableInstanceTypesOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOrderableInstanceTypes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "InstanceTypes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOrderableInstanceTypes",
})) as any;

export type ListOrdersError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Outpost orders for your Amazon Web Services account.
 */
export const listOrders: API.PaginatedOperationMethod<
  ListOrdersInput & RegionInput,
  ListOrdersOutput,
  ListOrdersError,
  Credentials | HttpClient.HttpClient,
  OrderSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<ListOrdersInput>,
  output: __S(628, __c39, 4) as any as S.Schema<ListOrdersOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOrders",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Orders",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOrders",
})) as any;

export type ListOutpostsError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Outposts for your Amazon Web Services account.
 *
 * Use filters to return specific results. If you specify multiple filters, the results include only the resources that match
 * all of the specified filters. For a filter where you can specify multiple values, the results include
 * items that match any of the values that you specify for the filter.
 */
export const listOutposts: API.PaginatedOperationMethod<
  ListOutpostsInput & RegionInput,
  ListOutpostsOutput,
  ListOutpostsError,
  Credentials | HttpClient.HttpClient,
  Outpost
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(640, __c40, 0) as any as S.Schema<ListOutpostsInput>,
  output: __S(642, __c40, 2) as any as S.Schema<ListOutpostsOutput>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListOutposts",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Outposts",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListOutposts",
})) as any;

export type ListQuotesError = AccessDeniedException | InternalServerException | CommonErrors;
/**
 * Lists the quotes for your Amazon Web Services account.
 */
export const listQuotes: API.PaginatedOperationMethod<
  ListQuotesInput & RegionInput,
  ListQuotesOutput,
  ListQuotesError,
  Credentials | HttpClient.HttpClient,
  QuoteSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<ListQuotesInput>,
  output: __S(659, __c41, 3) as any as S.Schema<ListQuotesOutput>,
  errors: [AccessDeniedException, InternalServerException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListQuotes",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Quotes",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListQuotes",
})) as any;

export type ListSitesError =
  | AccessDeniedException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Lists the Outpost sites for your Amazon Web Services account. Use filters to return specific
 * results.
 *
 * Use filters to return specific results. If you specify multiple filters, the results include only the resources that match
 * all of the specified filters. For a filter where you can specify multiple values, the results include
 * items that match any of the values that you specify for the filter.
 */
export const listSites: API.PaginatedOperationMethod<
  ListSitesInput & RegionInput,
  ListSitesOutput,
  ListSitesError,
  Credentials | HttpClient.HttpClient,
  Site
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<ListSitesInput>,
  output: __S(674, __c42, 2) as any as S.Schema<ListSitesOutput>,
  errors: [AccessDeniedException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSites",
  pagination: {
    inputToken: "NextToken",
    outputToken: "NextToken",
    items: "Sites",
    pageSize: "MaxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSites",
})) as any;

export type ListTagsForResourceError =
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags for the specified resource.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(688, __c43, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(689, __c43, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type StartCapacityTaskError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Starts the specified capacity task. You can have one active capacity task for each order
 * and each Outpost.
 */
export const startCapacityTask: API.OperationMethod<
  StartCapacityTaskInput & RegionInput,
  StartCapacityTaskOutput,
  StartCapacityTaskError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c44, 0) as any as S.Schema<StartCapacityTaskInput>,
  output: __S(290, __c18, 2) as any as S.Schema<StartCapacityTaskOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartCapacityTask",
  telemetry: TELEMETRY,
  span: "StartCapacityTask",
}));

export type StartConnectionError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Amazon Web Services uses this action to install Outpost servers.
 *
 * Starts the connection required for Outpost server installation.
 *
 * Use CloudTrail to monitor this action or Amazon Web Services managed policy for Amazon Web Services Outposts to secure it. For
 * more information, see
 * Amazon Web Services managed policies for Amazon Web Services Outposts and
 * Logging Amazon Web Services Outposts API calls with Amazon Web Services CloudTrail in the *Amazon Web Services Outposts User Guide*.
 */
export const startConnection: API.OperationMethod<
  StartConnectionRequest & RegionInput,
  StartConnectionResponse,
  StartConnectionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c45, 0) as any as S.Schema<StartConnectionRequest>,
  output: __S(721, __c45, 1) as any as S.Schema<StartConnectionResponse>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartConnection",
  telemetry: TELEMETRY,
  span: "StartConnection",
}));

export type StartOutpostDecommissionError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Starts the decommission process to return the Outposts racks or servers.
 */
export const startOutpostDecommission: API.OperationMethod<
  StartOutpostDecommissionInput & RegionInput,
  StartOutpostDecommissionOutput,
  StartOutpostDecommissionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<StartOutpostDecommissionInput>,
  output: __S(737, __c46, 1) as any as S.Schema<StartOutpostDecommissionOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartOutpostDecommission",
  telemetry: TELEMETRY,
  span: "StartOutpostDecommission",
}));

export type TagResourceError =
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Adds tags to the specified resource.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(880, __c55, 0) as any as S.Schema<TagResourceResponse>,
  errors: [InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Removes tags from the specified resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(880, __c55, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateOutpostError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates an Outpost.
 */
export const updateOutpost: API.OperationMethod<
  UpdateOutpostInput & RegionInput,
  UpdateOutpostOutput,
  UpdateOutpostError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<UpdateOutpostInput>,
  output: __S(1008, __c63, 0) as any as S.Schema<UpdateOutpostOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateOutpost",
  telemetry: TELEMETRY,
  span: "UpdateOutpost",
}));

export type UpdateQuoteError =
  | AccessDeniedException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates the specified quote. You can modify the requested capacities, constraints,
 * payment options, payment terms, or Outpost association.
 */
export const updateQuote: API.OperationMethod<
  UpdateQuoteInput & RegionInput,
  UpdateQuoteOutput,
  UpdateQuoteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c50, 0) as any as S.Schema<UpdateQuoteInput>,
  output: __S(115, __c7, 3) as any as S.Schema<UpdateQuoteOutput>,
  errors: [AccessDeniedException, InternalServerException, NotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateQuote",
  telemetry: TELEMETRY,
  span: "UpdateQuote",
}));

export type UpdateSiteError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates the specified site.
 */
export const updateSite: API.OperationMethod<
  UpdateSiteInput & RegionInput,
  UpdateSiteOutput,
  UpdateSiteError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<UpdateSiteInput>,
  output: __S(176, __c11, 0) as any as S.Schema<UpdateSiteOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSite",
  telemetry: TELEMETRY,
  span: "UpdateSite",
}));

export type UpdateSiteAddressError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Updates the address of the specified site.
 *
 * You can't update a site address if there is an order in progress. You must wait for the
 * order to complete or cancel the order.
 *
 * You can update the operating address before you place an order at the site, or after all
 * Outposts that belong to the site have been deactivated.
 */
export const updateSiteAddress: API.OperationMethod<
  UpdateSiteAddressInput & RegionInput,
  UpdateSiteAddressOutput,
  UpdateSiteAddressError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<UpdateSiteAddressInput>,
  output: __S(833, __c52, 1) as any as S.Schema<UpdateSiteAddressOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSiteAddress",
  telemetry: TELEMETRY,
  span: "UpdateSiteAddress",
}));

export type UpdateSiteRackPhysicalPropertiesError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | NotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Update the physical and logistical details for a rack at a site. For more information
 * about hardware requirements for racks, see Network
 * readiness checklist in the Amazon Web Services Outposts User Guide.
 *
 * To update a rack at a site with an order of `IN_PROGRESS`, you must wait for
 * the order to complete or cancel the order.
 */
export const updateSiteRackPhysicalProperties: API.OperationMethod<
  UpdateSiteRackPhysicalPropertiesInput & RegionInput,
  UpdateSiteRackPhysicalPropertiesOutput,
  UpdateSiteRackPhysicalPropertiesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c53, 0) as any as S.Schema<UpdateSiteRackPhysicalPropertiesInput>,
  output: __S(176, __c11, 0) as any as S.Schema<UpdateSiteRackPhysicalPropertiesOutput>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    NotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSiteRackPhysicalProperties",
  telemetry: TELEMETRY,
  span: "UpdateSiteRackPhysicalProperties",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostId: S.String.pipe(T.HttpLabel("OutpostId")),
          VpcInformationList: __S(17, __c1, 1),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/outposts/{OutpostId}/privateConnectivity" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreatePrivateConnectivityConfigInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PrivateConnectivityConfig: S.optional(__S(18, __c1, 2)),
          OutpostId: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreatePrivateConnectivityConfigOutput" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VpcId: S.optional(S.String),
          SubnetIds: S.optional(__S(928, __c58, 0)),
          VpcEndpointId: S.optional(S.String),
        }),
      ).annotate({ identifier: "VpcInformation" });
    case 1:
      return S.Array(__S(16, __c1, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          RoleArn: S.optional(S.String),
          PrivateConnectivityStatus: S.optional(S.String),
          VpcInformationList: S.optional(__S(17, __c1, 1)),
          ProvisioningRoleArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "PrivateConnectivityConfig" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.optional(S.String),
          CountryCode: S.String,
          RequestedCapacities: __S(97, __c6, 1),
          RequestedConstraints: S.optional(__S(99, __c6, 3)),
          RequestedPaymentOptions: S.optional(__S(48, __c3, 0)),
          RequestedPaymentTerms: S.optional(__S(48, __c3, 0)),
          Description: S.optional(SensitiveString),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/quotes" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateQuoteInput" });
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
          Family: S.optional(S.String),
          MaxSize: S.optional(S.String),
          Quantity: S.optional(S.String),
        }),
      ).annotate({ identifier: "EC2Capacity" });
    case 1:
      return S.Array(__S(64, __c4, 0));
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PaymentOption: S.optional(S.String),
          PaymentTerm: S.optional(S.String),
          UpfrontPrice: S.optional(S.Number),
          MonthlyRecurringPrice: S.optional(S.Number),
          Currency: S.optional(S.String),
        }),
      ).annotate({ identifier: "SubscriptionPricingDetails" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PricingType: S.optional(S.String),
          SubscriptionPricingDetails: S.optional(__S(80, __c5, 0)),
        }),
      ).annotate({ identifier: "PricingOption" });
    case 2:
      return S.Array(__S(81, __c5, 1));
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          QuoteCapacityType: S.optional(S.String),
          Unit: S.optional(S.String),
          Quantity: S.optional(S.Number),
        }),
      ).annotate({ identifier: "QuoteCapacity" });
    case 1:
      return S.Array(__S(96, __c6, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ QuoteConstraintType: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "QuoteConstraint" });
    case 3:
      return S.Array(__S(98, __c6, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          ExistingCapacities: S.optional(__S(97, __c6, 1)),
          FinalCapacities: S.optional(__S(97, __c6, 1)),
          CapacityChange: S.optional(__S(97, __c6, 1)),
        }),
      ).annotate({ identifier: "CapacitySummary" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          RackId: S.optional(S.String),
          RackUse: S.optional(S.String),
          RackPowerDrawKva: S.optional(S.Number),
          RackWeightLbs: S.optional(S.Number),
          RackHeightInches: S.optional(S.Number),
          RackWidthInches: S.optional(S.Number),
          RackDepthInches: S.optional(S.Number),
          RackUnitHeight: S.optional(S.String),
          EC2Capacities: S.optional(__S(65, __c4, 1)),
        }),
      ).annotate({ identifier: "RackSpecificationDetails" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          ServerPowerDrawKva: S.optional(S.Number),
          ServerWeightLbs: S.optional(S.Number),
          ServerHeightInches: S.optional(S.Number),
          ServerWidthInches: S.optional(S.Number),
          ServerDepthInches: S.optional(S.Number),
          RackUnitHeight: S.optional(S.String),
          EC2Capacities: S.optional(__S(65, __c4, 1)),
        }),
      ).annotate({ identifier: "ServerSpecificationDetails" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          QuoteSpecificationType: S.optional(S.String),
          ExistingRackSpecificationDetails: S.optional(__S(101, __c6, 5)),
          FinalRackSpecificationDetails: S.optional(__S(101, __c6, 5)),
          ServerSpecificationDetails: S.optional(__S(102, __c6, 6)),
        }),
      ).annotate({ identifier: "QuoteSpecification" });
    case 8:
      return S.Array(__S(103, __c6, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({
          QuoteOptionIdentifier: S.optional(S.String),
          Capacities: S.optional(__S(97, __c6, 1)),
          CapacitySummary: S.optional(__S(100, __c6, 4)),
          Specifications: S.optional(__S(104, __c6, 8)),
          PricingOptions: S.optional(__S(82, __c5, 2)),
        }),
      ).annotate({ identifier: "QuoteOption" });
    case 10:
      return S.Array(__S(105, __c6, 9));
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StatusMessage: S.optional(S.String),
          OrderingRequirementType: S.optional(S.String),
          Status: S.optional(S.String),
        }),
      ).annotate({ identifier: "OrderingRequirement" });
    case 1:
      return S.Array(__S(112, __c7, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          QuoteId: S.optional(S.String),
          AccountId: S.optional(S.String),
          QuoteStatus: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          OutpostArn: S.optional(S.String),
          CountryCode: S.optional(S.String),
          RequestedCapacities: S.optional(__S(97, __c6, 1)),
          RequestedConstraints: S.optional(__S(99, __c6, 3)),
          RequestedPaymentOptions: S.optional(__S(48, __c3, 0)),
          RequestedPaymentTerms: S.optional(__S(48, __c3, 0)),
          QuoteOptions: S.optional(__S(106, __c6, 10)),
          OrderingRequirements: S.optional(__S(113, __c7, 1)),
          SubmittedOrderId: S.optional(S.String),
          CreatedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpirationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Description: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "Quote" });
    case 3:
      return S.suspend(() => S.Struct({ Quote: S.optional(__S(114, __c7, 2)) })).annotate({
        identifier: "CreateQuoteOutput",
      });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PaymentOption: S.String,
          PaymentTerm: S.String,
          OutpostIdentifier: S.String,
          ClientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/renewals" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRenewalInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PaymentOption: S.optional(S.String),
          PaymentTerm: S.optional(S.String),
          OutpostId: S.optional(S.String),
          UpfrontPrice: S.optional(S.Number),
          MonthlyRecurringPrice: S.optional(S.Number),
          Currency: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateRenewalOutput" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Description: S.optional(S.String),
          Notes: S.optional(S.String),
          Tags: S.optional(__S(976, __c61, 0)),
          OperatingAddress: S.optional(__S(192, __c12, 0)),
          ShippingAddress: S.optional(__S(192, __c12, 0)),
          RackPhysicalProperties: S.optional(__S(160, __c10, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/sites" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateSiteInput" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          PowerDrawKva: S.optional(S.String),
          PowerPhase: S.optional(S.String),
          PowerConnector: S.optional(S.String),
          PowerFeedDrop: S.optional(S.String),
          UplinkGbps: S.optional(S.String),
          UplinkCount: S.optional(S.String),
          FiberOpticCableType: S.optional(S.String),
          OpticalStandard: S.optional(S.String),
          MaximumSupportedWeightLbs: S.optional(S.String),
        }),
      ).annotate({ identifier: "RackPhysicalProperties" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SiteId: S.optional(S.String),
          AccountId: S.optional(S.String),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          Tags: S.optional(__S(976, __c61, 0)),
          SiteArn: S.optional(S.String),
          Notes: S.optional(S.String),
          OperatingAddressCountryCode: S.optional(S.String),
          OperatingAddressStateOrRegion: S.optional(S.String),
          OperatingAddressCity: S.optional(S.String),
          RackPhysicalProperties: S.optional(__S(160, __c10, 0)),
        }),
      ).annotate({ identifier: "Site" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Site: S.optional(__S(161, __c10, 1)) })).annotate({
        identifier: "CreateSiteOutput",
      });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ContactName: SensitiveString,
          ContactPhoneNumber: SensitiveString,
          AddressLine1: SensitiveString,
          AddressLine2: S.optional(SensitiveString),
          AddressLine3: S.optional(SensitiveString),
          City: SensitiveString,
          StateOrRegion: SensitiveString,
          DistrictOrCounty: S.optional(SensitiveString),
          PostalCode: SensitiveString,
          CountryCode: SensitiveString,
          Municipality: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "Address" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OutpostId: S.String.pipe(T.HttpLabel("OutpostId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/outposts/{OutpostId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteOutpostInput" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ QuoteIdentifier: S.String.pipe(T.HttpLabel("QuoteIdentifier")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/quotes/{QuoteIdentifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteQuoteInput" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SiteId: S.String.pipe(T.HttpLabel("SiteId")) }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/sites/{SiteId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteSiteInput" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CapacityTaskId: S.String.pipe(T.HttpLabel("CapacityTaskId")),
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/outposts/{OutpostIdentifier}/capacity/{CapacityTaskId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCapacityTaskInput" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ InstanceType: S.String, Count: S.Number })).annotate({
        identifier: "InstanceTypeCapacity",
      });
    case 1:
      return S.Array(__S(272, __c17, 0));
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Instances: S.optional(__S(928, __c58, 0)),
          AccountIds: S.optional(__S(928, __c58, 0)),
          Services: S.optional(__S(48, __c3, 0)),
        }),
      ).annotate({ identifier: "InstancesToExclude" });
    case 1:
      return S.suspend(() => S.Struct({ Reason: S.String, Type: S.optional(S.String) })).annotate({
        identifier: "CapacityTaskFailure",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          CapacityTaskId: S.optional(S.String),
          OutpostId: S.optional(S.String),
          OrderId: S.optional(S.String),
          AssetId: S.optional(S.String),
          RequestedInstancePools: S.optional(__S(273, __c17, 1)),
          InstancesToExclude: S.optional(__S(288, __c18, 0)),
          DryRun: S.optional(S.Boolean),
          CapacityTaskStatus: S.optional(S.String),
          Failed: S.optional(__S(289, __c18, 1)),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CompletionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          TaskActionOnBlockingInstances: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetCapacityTaskOutput" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogItemId: S.String.pipe(T.HttpLabel("CatalogItemId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/catalog/item/{CatalogItemId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCatalogItemInput" });
    case 1:
      return S.suspend(() => S.Struct({ CatalogItem: S.optional(__S(321, __c20, 1)) })).annotate({
        identifier: "GetCatalogItemOutput",
      });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.Number);
    case 1:
      return S.suspend(() =>
        S.Struct({
          CatalogItemId: S.optional(S.String),
          ItemStatus: S.optional(S.String),
          EC2Capacities: S.optional(__S(65, __c4, 1)),
          PowerKva: S.optional(S.Number),
          WeightLbs: S.optional(S.Number),
          SupportedUplinkGbps: S.optional(__S(320, __c20, 0)),
          SupportedStorage: S.optional(__S(48, __c3, 0)),
          RackScalingType: S.optional(S.String),
        }),
      ).annotate({ identifier: "CatalogItem" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.String.pipe(T.HttpLabel("ConnectionId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/connections/{ConnectionId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetConnectionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ClientPublicKey: S.optional(S.String),
          ServerPublicKey: S.optional(S.String),
          ServerEndpoint: S.optional(S.String),
          ClientTunnelAddress: S.optional(S.String),
          ServerTunnelAddress: S.optional(S.String),
          AllowedIps: S.optional(__S(928, __c58, 0)),
        }),
      ).annotate({ identifier: "ConnectionDetails" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ConnectionId: S.optional(S.String),
          ConnectionDetails: S.optional(__S(337, __c21, 1)),
        }),
      ).annotate({ identifier: "GetConnectionResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OrderId: S.String.pipe(T.HttpLabel("OrderId")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/orders/{OrderId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetOrderInput" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OutpostId: S.String.pipe(T.HttpLabel("OutpostId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outposts/{OutpostId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOutpostInput" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outpost/{OutpostIdentifier}/billing-information" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOutpostBillingInformationInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SubscriptionId: S.optional(S.String),
          SubscriptionType: S.optional(S.String),
          SubscriptionStatus: S.optional(S.String),
          OrderIds: S.optional(__S(928, __c58, 0)),
          BeginDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Currency: S.optional(S.String),
          MonthlyRecurringPrice: S.optional(S.Number),
          UpfrontPrice: S.optional(S.Number),
        }),
      ).annotate({ identifier: "Subscription" });
    case 2:
      return S.Array(__S(385, __c24, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String),
          Subscriptions: S.optional(__S(386, __c24, 2)),
          ContractEndDate: S.optional(S.String),
          PaymentTerm: S.optional(S.String),
          PaymentOption: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOutpostBillingInformationOutput" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostId: S.String.pipe(T.HttpLabel("OutpostId")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outposts/{OutpostId}/instanceTypes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOutpostInstanceTypesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstanceTypes: S.optional(__S(417, __c26, 1)),
          NextToken: S.optional(S.String),
          OutpostId: S.optional(S.String),
          OutpostArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOutpostInstanceTypesOutput" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ InstanceType: S.optional(S.String), VCPUs: S.optional(S.Number) }),
      ).annotate({ identifier: "InstanceTypeItem" });
    case 1:
      return S.Array(__S(416, __c26, 0));
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
          OrderId: S.optional(S.String).pipe(T.HttpQuery("OrderId")),
          AssetId: S.optional(S.String).pipe(T.HttpQuery("AssetId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outposts/{OutpostIdentifier}/supportedInstanceTypes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOutpostSupportedInstanceTypesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstanceTypes: S.optional(__S(417, __c26, 1)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetOutpostSupportedInstanceTypesOutput" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OutpostId: S.String.pipe(T.HttpLabel("OutpostId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outposts/{OutpostId}/privateConnectivity" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetPrivateConnectivityConfigInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ PrivateConnectivityConfig: S.optional(__S(18, __c1, 2)) }),
      ).annotate({ identifier: "GetPrivateConnectivityConfigOutput" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ QuoteIdentifier: S.String.pipe(T.HttpLabel("QuoteIdentifier")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/quotes/{QuoteIdentifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetQuoteInput" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outpost/{OutpostIdentifier}/renewal-pricing" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetRenewalPricingInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          PricingResult: S.optional(S.String),
          PricingOptions: S.optional(__S(82, __c5, 2)),
        }),
      ).annotate({ identifier: "GetRenewalPricingOutput" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ SiteId: S.String.pipe(T.HttpLabel("SiteId")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/sites/{SiteId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetSiteInput" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SiteId: S.String.pipe(T.HttpLabel("SiteId")),
          AddressType: S.String.pipe(T.HttpQuery("AddressType")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/sites/{SiteId}/address" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSiteAddressInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SiteId: S.optional(S.String),
          AddressType: S.optional(S.String),
          Address: S.optional(__S(192, __c12, 0)),
        }),
      ).annotate({ identifier: "GetSiteAddressOutput" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
          AssetIdFilter: S.optional(__S(928, __c58, 0)).pipe(T.HttpQuery("AssetIdFilter")),
          InstanceTypeFilter: S.optional(__S(928, __c58, 0)).pipe(
            T.HttpQuery("InstanceTypeFilter"),
          ),
          AccountIdFilter: S.optional(__S(928, __c58, 0)).pipe(T.HttpQuery("AccountIdFilter")),
          AwsServiceFilter: S.optional(__S(48, __c3, 0)).pipe(T.HttpQuery("AwsServiceFilter")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outposts/{OutpostIdentifier}/assetInstances" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetInstancesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstanceId: S.optional(S.String),
          InstanceType: S.optional(S.String),
          AssetId: S.optional(S.String),
          AccountId: S.optional(S.String),
          AwsServiceName: S.optional(S.String),
        }),
      ).annotate({ identifier: "AssetInstance" });
    case 2:
      return S.Array(__S(529, __c33, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          AssetInstances: S.optional(__S(530, __c33, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListAssetInstancesOutput" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
          HostIdFilter: S.optional(__S(928, __c58, 0)).pipe(T.HttpQuery("HostIdFilter")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          StatusFilter: S.optional(__S(48, __c3, 0)).pipe(T.HttpQuery("StatusFilter")),
          AssetTypeFilter: S.optional(__S(48, __c3, 0)).pipe(T.HttpQuery("AssetTypeFilter")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/outposts/{OutpostIdentifier}/assets" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListAssetsInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          HostId: S.optional(S.String),
          State: S.optional(S.String),
          InstanceFamilies: S.optional(__S(928, __c58, 0)),
          InstanceTypeCapacities: S.optional(__S(273, __c17, 1)),
          MaxVcpus: S.optional(S.Number),
        }),
      ).annotate({ identifier: "ComputeAttributes" });
    case 2:
      return S.suspend(() => S.Struct({ RackElevation: S.optional(S.Number) })).annotate({
        identifier: "AssetLocation",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          AssetId: S.optional(S.String),
          RackId: S.optional(S.String),
          AssetType: S.optional(S.String),
          ComputeAttributes: S.optional(__S(545, __c34, 1)),
          AssetLocation: S.optional(__S(546, __c34, 2)),
        }),
      ).annotate({ identifier: "AssetInfo" });
    case 4:
      return S.Array(__S(547, __c34, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ Assets: S.optional(__S(548, __c34, 4)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListAssetsOutput" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
          CapacityTaskId: S.String.pipe(T.HttpLabel("CapacityTaskId")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/outposts/{OutpostIdentifier}/capacity/{CapacityTaskId}/blockingInstances",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListBlockingInstancesForCapacityTaskInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          InstanceId: S.optional(S.String),
          AccountId: S.optional(S.String),
          AwsServiceName: S.optional(S.String),
        }),
      ).annotate({ identifier: "BlockingInstance" });
    case 2:
      return S.Array(__S(561, __c35, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          BlockingInstances: S.optional(__S(562, __c35, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListBlockingInstancesForCapacityTaskOutput" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifierFilter: S.optional(S.String).pipe(
            T.HttpQuery("OutpostIdentifierFilter"),
          ),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          CapacityTaskStatusFilter: S.optional(__S(48, __c3, 0)).pipe(
            T.HttpQuery("CapacityTaskStatusFilter"),
          ),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/capacity/tasks" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListCapacityTasksInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          CapacityTaskId: S.optional(S.String),
          OutpostId: S.optional(S.String),
          OrderId: S.optional(S.String),
          AssetId: S.optional(S.String),
          CapacityTaskStatus: S.optional(S.String),
          CreationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          CompletionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastModifiedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CapacityTaskSummary" });
    case 2:
      return S.Array(__S(577, __c36, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          CapacityTasks: S.optional(__S(578, __c36, 2)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListCapacityTasksOutput" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          ItemClassFilter: S.optional(__S(48, __c3, 0)).pipe(T.HttpQuery("ItemClassFilter")),
          SupportedStorageFilter: S.optional(__S(48, __c3, 0)).pipe(
            T.HttpQuery("SupportedStorageFilter"),
          ),
          EC2FamilyFilter: S.optional(__S(928, __c58, 0)).pipe(T.HttpQuery("EC2FamilyFilter")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/catalog/items" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListCatalogItemsInput" });
    case 1:
      return S.Array(__S(321, __c20, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ CatalogItems: S.optional(__S(593, __c37, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCatalogItemsOutput" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostGenerationFilter: S.optional(S.String).pipe(
            T.HttpQuery("OutpostGenerationFilter"),
          ),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/instanceTypes" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListOrderableInstanceTypesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ FormFactor: S.optional(S.String), OutpostGeneration: S.optional(S.String) }),
      ).annotate({ identifier: "FormFactorConfig" });
    case 2:
      return S.Array(__S(609, __c38, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          InstanceType: S.optional(S.String),
          VCPUs: S.optional(S.Number),
          MemoryInMib: S.optional(S.Number),
          NetworkPerformance: S.optional(S.String),
          FormFactorConfigs: S.optional(__S(610, __c38, 2)),
        }),
      ).annotate({ identifier: "DetailedInstanceTypeItem" });
    case 4:
      return S.Array(__S(611, __c38, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          InstanceTypes: S.optional(__S(612, __c38, 4)),
          NextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListOrderableInstanceTypesOutput" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifierFilter: S.optional(S.String).pipe(
            T.HttpQuery("OutpostIdentifierFilter"),
          ),
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
        }).pipe(
          T.all(T.Http({ method: "GET", uri: "/list-orders" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListOrdersInput" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ S.Number.pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          OutpostId: S.optional(S.String),
          OrderId: S.optional(S.String),
          OrderType: S.optional(S.String),
          Status: S.optional(S.String),
          LineItemCountsByStatus: S.optional(__S(625, __c39, 1)),
          OrderSubmissionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          OrderFulfilledDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "OrderSummary" });
    case 3:
      return S.Array(__S(626, __c39, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ Orders: S.optional(__S(627, __c39, 3)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListOrdersOutput" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          LifeCycleStatusFilter: S.optional(__S(928, __c58, 0)).pipe(
            T.HttpQuery("LifeCycleStatusFilter"),
          ),
          AvailabilityZoneFilter: S.optional(__S(928, __c58, 0)).pipe(
            T.HttpQuery("AvailabilityZoneFilter"),
          ),
          AvailabilityZoneIdFilter: S.optional(__S(928, __c58, 0)).pipe(
            T.HttpQuery("AvailabilityZoneIdFilter"),
          ),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/outposts" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListOutpostsInput" });
    case 1:
      return S.Array(__S(992, __c62, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ Outposts: S.optional(__S(641, __c40, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListOutpostsOutput" });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/quotes" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListQuotesInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          QuoteId: S.optional(S.String),
          AccountId: S.optional(S.String),
          QuoteStatus: S.optional(S.String),
          StatusMessage: S.optional(S.String),
          OutpostArn: S.optional(S.String),
          CountryCode: S.optional(S.String),
          RequestedCapacities: S.optional(__S(97, __c6, 1)),
          RequestedConstraints: S.optional(__S(99, __c6, 3)),
          RequestedPaymentOptions: S.optional(__S(48, __c3, 0)),
          RequestedPaymentTerms: S.optional(__S(48, __c3, 0)),
          QuoteOptions: S.optional(__S(106, __c6, 10)),
          SubmittedOrderId: S.optional(S.String),
          CreatedDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpirationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Description: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "QuoteSummary" });
    case 2:
      return S.Array(__S(657, __c41, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ Quotes: S.optional(__S(658, __c41, 2)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListQuotesOutput" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextToken: S.optional(S.String).pipe(T.HttpQuery("NextToken")),
          MaxResults: S.optional(S.Number).pipe(T.HttpQuery("MaxResults")),
          OperatingAddressCountryCodeFilter: S.optional(__S(928, __c58, 0)).pipe(
            T.HttpQuery("OperatingAddressCountryCodeFilter"),
          ),
          OperatingAddressStateOrRegionFilter: S.optional(__S(928, __c58, 0)).pipe(
            T.HttpQuery("OperatingAddressStateOrRegionFilter"),
          ),
          OperatingAddressCityFilter: S.optional(__S(928, __c58, 0)).pipe(
            T.HttpQuery("OperatingAddressCityFilter"),
          ),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/sites" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListSitesInput" });
    case 1:
      return S.Array(__S(161, __c10, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ Sites: S.optional(__S(673, __c42, 1)), NextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSitesOutput" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/tags/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Tags: S.optional(__S(976, __c61, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
          OrderId: S.optional(S.String),
          AssetId: S.optional(S.String),
          InstancePools: __S(273, __c17, 1),
          InstancesToExclude: S.optional(__S(288, __c18, 0)),
          DryRun: S.optional(S.Boolean),
          TaskActionOnBlockingInstances: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/outposts/{OutpostIdentifier}/capacity" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartCapacityTaskInput" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          DeviceSerialNumber: S.optional(S.String),
          AssetId: S.String,
          ClientPublicKey: S.String,
          NetworkInterfaceDeviceIndex: S.Number,
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/connections" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "StartConnectionRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ConnectionId: S.optional(S.String), UnderlayIpAddress: S.optional(S.String) }),
      ).annotate({ identifier: "StartConnectionResponse" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
          ValidateOnly: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/outposts/{OutpostIdentifier}/decommission" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartOutpostDecommissionInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Status: S.optional(S.String),
          BlockingResourceTypes: S.optional(__S(48, __c3, 0)),
        }),
      ).annotate({ identifier: "StartOutpostDecommissionOutput" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          Tags: __S(976, __c61, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/tags/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String.pipe(T.HttpLabel("ResourceArn")),
          TagKeys: __S(928, __c58, 0).pipe(T.HttpQuery("tagKeys")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/tags/{ResourceArn}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostId: S.String.pipe(T.HttpLabel("OutpostId")),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          SupportedHardwareType: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/outposts/{OutpostId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateOutpostInput" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          QuoteIdentifier: S.String.pipe(T.HttpLabel("QuoteIdentifier")),
          OutpostIdentifier: S.optional(S.String),
          CountryCode: S.optional(S.String),
          RequestedCapacities: S.optional(__S(97, __c6, 1)),
          RequestedConstraints: S.optional(__S(99, __c6, 3)),
          RequestedPaymentOptions: S.optional(__S(48, __c3, 0)),
          RequestedPaymentTerms: S.optional(__S(48, __c3, 0)),
          Description: S.optional(SensitiveString),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/quotes/{QuoteIdentifier}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateQuoteInput" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SiteId: S.String.pipe(T.HttpLabel("SiteId")),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          Notes: S.optional(S.String),
        }).pipe(
          T.all(T.Http({ method: "PATCH", uri: "/sites/{SiteId}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UpdateSiteInput" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SiteId: S.String.pipe(T.HttpLabel("SiteId")),
          AddressType: S.String,
          Address: __S(192, __c12, 0),
        }).pipe(
          T.all(
            T.Http({ method: "PUT", uri: "/sites/{SiteId}/address" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSiteAddressInput" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AddressType: S.optional(S.String), Address: S.optional(__S(192, __c12, 0)) }),
      ).annotate({ identifier: "UpdateSiteAddressOutput" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          SiteId: S.String.pipe(T.HttpLabel("SiteId")),
          PowerDrawKva: S.optional(S.String),
          PowerPhase: S.optional(S.String),
          PowerConnector: S.optional(S.String),
          PowerFeedDrop: S.optional(S.String),
          UplinkGbps: S.optional(S.String),
          UplinkCount: S.optional(S.String),
          FiberOpticCableType: S.optional(S.String),
          OpticalStandard: S.optional(S.String),
          MaximumSupportedWeightLbs: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/sites/{SiteId}/rackPhysicalProperties" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSiteRackPhysicalPropertiesInput" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          CapacityTaskId: S.String.pipe(T.HttpLabel("CapacityTaskId")),
          OutpostIdentifier: S.String.pipe(T.HttpLabel("OutpostIdentifier")),
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/outposts/{OutpostIdentifier}/capacity/{CapacityTaskId}",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelCapacityTaskInput" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "CancelCapacityTaskOutput" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ OrderId: S.String.pipe(T.HttpLabel("OrderId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/orders/{OrderId}/cancel" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CancelOrderInput" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ CatalogItemId: S.optional(S.String), Quantity: S.optional(S.Number) }),
      ).annotate({ identifier: "LineItemRequest" });
    case 1:
      return S.Array(__S(912, __c57, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          OutpostIdentifier: S.String,
          QuoteIdentifier: S.optional(S.String),
          QuoteOptionIdentifier: S.optional(S.String),
          LineItems: S.optional(__S(913, __c57, 1)),
          PaymentOption: S.String,
          PaymentTerm: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/orders" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOrderInput" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ShipmentTrackingNumber: S.optional(S.String),
          ShipmentCarrier: S.optional(S.String),
        }),
      ).annotate({ identifier: "ShipmentInformation" });
    case 1:
      return S.suspend(() =>
        S.Struct({ AssetId: S.optional(S.String), MacAddressList: S.optional(__S(928, __c58, 0)) }),
      ).annotate({ identifier: "LineItemAssetInformation" });
    case 2:
      return S.Array(__S(945, __c59, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          CatalogItemId: S.optional(S.String),
          LineItemId: S.optional(S.String),
          Quantity: S.optional(S.Number),
          Status: S.optional(S.String),
          ShipmentInformation: S.optional(__S(944, __c59, 0)),
          AssetInformationList: S.optional(__S(946, __c59, 2)),
          PreviousLineItemId: S.optional(S.String),
          PreviousOrderId: S.optional(S.String),
        }),
      ).annotate({ identifier: "LineItem" });
    case 4:
      return S.Array(__S(947, __c59, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          OutpostId: S.optional(S.String),
          QuoteIdentifier: S.optional(S.String),
          QuoteOptionIdentifier: S.optional(S.String),
          OrderId: S.optional(S.String),
          Status: S.optional(S.String),
          LineItems: S.optional(__S(948, __c59, 4)),
          PaymentOption: S.optional(S.String),
          OrderSubmissionDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          OrderFulfilledDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          PaymentTerm: S.optional(S.String),
          OrderType: S.optional(S.String),
        }),
      ).annotate({ identifier: "Order" });
    case 6:
      return S.suspend(() => S.Struct({ Order: S.optional(__S(949, __c59, 5)) })).annotate({
        identifier: "CreateOrderOutput",
      });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Description: S.optional(S.String),
          SiteId: S.String,
          AvailabilityZone: S.optional(S.String),
          AvailabilityZoneId: S.optional(S.String),
          Tags: S.optional(__S(976, __c61, 0)),
          SupportedHardwareType: S.optional(S.String),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/outposts" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateOutpostInput" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          OutpostId: S.optional(S.String),
          OwnerId: S.optional(S.String),
          OutpostArn: S.optional(S.String),
          SiteId: S.optional(S.String),
          Name: S.optional(S.String),
          Description: S.optional(S.String),
          LifeCycleStatus: S.optional(S.String),
          AvailabilityZone: S.optional(S.String),
          AvailabilityZoneId: S.optional(S.String),
          Tags: S.optional(__S(976, __c61, 0)),
          SiteArn: S.optional(S.String),
          SupportedHardwareType: S.optional(S.String),
          Generation: S.optional(S.String),
          RackScalingType: S.optional(S.String),
        }),
      ).annotate({ identifier: "Outpost" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Outpost: S.optional(__S(992, __c62, 0)) })).annotate({
        identifier: "CreateOutpostOutput",
      });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
