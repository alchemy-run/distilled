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
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "Wickr", serviceShapeName: "WickrAdminApi" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "wickr" });
const ver = /*@__PURE__*/ T.ServiceVersion("2024-02-01");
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
              `https://admin.wickr-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(
              `https://admin.wickr-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            );
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(
              `https://admin.wickr.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://admin.wickr.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://admin.wickr.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "Wickr",
  service: "Wickr",
  propagate: TxXray.propagate,
} as const;

export class BadRequestError
  extends /*@__PURE__*/ S.TaggedError<BadRequestError>()(
    "BadRequestError",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class ForbiddenError
  extends /*@__PURE__*/ S.TaggedError<ForbiddenError>()(
    "ForbiddenError",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class InternalServerError
  extends /*@__PURE__*/ S.TaggedError<InternalServerError>()(
    "InternalServerError",
    { message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class RateLimitError
  extends /*@__PURE__*/ S.TaggedError<RateLimitError>()(
    "RateLimitError",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(429),
  ).pipe(C.withThrottlingError) {}
export class ResourceNotFoundError
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundError>()(
    "ResourceNotFoundError",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class UnauthorizedError
  extends /*@__PURE__*/ S.TaggedError<UnauthorizedError>()(
    "UnauthorizedError",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(401),
  ).pipe(C.withAuthError) {}
export class ValidationError
  extends /*@__PURE__*/ S.TaggedError<ValidationError>()(
    "ValidationError",
    {
      reasons: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(945, __c59, 1)).annotate({
          identifier: "ErrorDetailList",
        }),
      ),
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    },
    /*@__PURE__*/ T.HttpError(422),
  ).pipe(C.withBadRequestError) {}
export type NetworkId = string;
export type SensitiveString = string | redacted.Redacted<string>;
export type SecurityGroupId = string;
export type SecurityGroupIdList = string[];
export interface BatchCreateUserRequestItem {
  firstName?: string | redacted.Redacted<string> | undefined;
  lastName?: string | redacted.Redacted<string> | undefined;
  securityGroupIds: string[];
  username: string;
  inviteCode?: string | undefined;
  inviteCodeTtl?: number | undefined;
  codeValidation?: boolean | undefined;
}
export type BatchCreateUserRequestItems = BatchCreateUserRequestItem[];
export type ClientToken = string | redacted.Redacted<string>;
export interface BatchCreateUserRequest {
  networkId: string;
  users: BatchCreateUserRequestItem[];
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export type UserId = string;
export interface User {
  userId?: string | undefined;
  firstName?: string | redacted.Redacted<string> | undefined;
  lastName?: string | redacted.Redacted<string> | undefined;
  username?: string | undefined;
  securityGroups?: string[] | undefined;
  isAdmin?: boolean | undefined;
  suspended?: boolean | undefined;
  status?: number | undefined;
  otpEnabled?: boolean | undefined;
  scimId?: string | undefined;
  type?: string | undefined;
  cell?: string | undefined;
  countryCode?: string | undefined;
  challengeFailures?: number | undefined;
  isInviteExpired?: boolean | undefined;
  isUser?: boolean | undefined;
  inviteCode?: string | undefined;
  codeValidation?: boolean | undefined;
  uname?: string | undefined;
}
export type Users = User[];
export interface BatchUserErrorResponseItem {
  field?: string | undefined;
  reason?: string | undefined;
  userId: string;
}
export type BatchUserErrorResponseItems = BatchUserErrorResponseItem[];
export interface BatchCreateUserResponse {
  message?: string | undefined;
  successful?: User[] | undefined;
  failed?: BatchUserErrorResponseItem[] | undefined;
}
export type UserIds = string[];
export interface BatchDeleteUserRequest {
  networkId: string;
  userIds: string[];
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface BatchUserSuccessResponseItem {
  userId: string;
}
export type BatchUserSuccessResponseItems = BatchUserSuccessResponseItem[];
export interface BatchDeleteUserResponse {
  message?: string | undefined;
  successful?: BatchUserSuccessResponseItem[] | undefined;
  failed?: BatchUserErrorResponseItem[] | undefined;
}
export type Unames = string[];
export interface BatchLookupUserUnameRequest {
  networkId: string;
  unames: string[];
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export type Uname = string;
export interface BatchUnameSuccessResponseItem {
  uname: string;
  username: string;
}
export type BatchUnameSuccessResponseItems = BatchUnameSuccessResponseItem[];
export interface BatchUnameErrorResponseItem {
  field?: string | undefined;
  reason?: string | undefined;
  uname: string;
}
export type BatchUnameErrorResponseItems = BatchUnameErrorResponseItem[];
export interface BatchLookupUserUnameResponse {
  message?: string | undefined;
  successful?: BatchUnameSuccessResponseItem[] | undefined;
  failed?: BatchUnameErrorResponseItem[] | undefined;
}
export interface BatchReinviteUserRequest {
  networkId: string;
  userIds: string[];
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface BatchReinviteUserResponse {
  message?: string | undefined;
  successful?: BatchUserSuccessResponseItem[] | undefined;
  failed?: BatchUserErrorResponseItem[] | undefined;
}
export type AppIds = string[];
export interface BatchResetDevicesForUserRequest {
  networkId: string;
  userId: string;
  appIds: string[];
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface BatchDeviceSuccessResponseItem {
  appId: string;
}
export type BatchDeviceSuccessResponseItems = BatchDeviceSuccessResponseItem[];
export interface BatchDeviceErrorResponseItem {
  field?: string | undefined;
  reason?: string | undefined;
  appId: string;
}
export type BatchDeviceErrorResponseItems = BatchDeviceErrorResponseItem[];
export interface BatchResetDevicesForUserResponse {
  message?: string | undefined;
  successful?: BatchDeviceSuccessResponseItem[] | undefined;
  failed?: BatchDeviceErrorResponseItem[] | undefined;
}
export interface BatchToggleUserSuspendStatusRequest {
  networkId: string;
  suspend: boolean;
  userIds: string[];
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface BatchToggleUserSuspendStatusResponse {
  message?: string | undefined;
  successful?: BatchUserSuccessResponseItem[] | undefined;
  failed?: BatchUserErrorResponseItem[] | undefined;
}
export interface CreateBotRequest {
  networkId: string;
  username: string;
  displayName?: string | undefined;
  groupId: string;
  challenge: string | redacted.Redacted<string>;
}
export type BotId = string;
export interface CreateBotResponse {
  message?: string | undefined;
  botId: string;
  networkId?: string | undefined;
  username?: string | undefined;
  displayName?: string | undefined;
  groupId?: string | undefined;
}
export interface CreateDataRetentionBotRequest {
  networkId: string;
}
export interface CreateDataRetentionBotResponse {
  message?: string | undefined;
}
export interface CreateDataRetentionBotChallengeRequest {
  networkId: string;
}
export interface CreateDataRetentionBotChallengeResponse {
  challenge: string | redacted.Redacted<string>;
}
export type AccessLevel = "STANDARD" | "PREMIUM" | (string & {});
export type TagKey = string;
export type TagValue = string;
export type NetworkTags = { [key: string]: string | undefined };
export interface CreateNetworkRequest {
  networkName: string;
  accessLevel: AccessLevel;
  enablePremiumFreeTrial?: boolean | undefined;
  clientToken?: string | redacted.Redacted<string> | undefined;
  encryptionKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface CreateNetworkResponse {
  networkId?: string | undefined;
  networkName?: string | undefined;
  encryptionKeyArn?: string | undefined;
}
export type PermittedNetworksList = string[];
export interface WickrAwsNetworks {
  region: string;
  networkId: string;
}
export type WickrAwsNetworksList = WickrAwsNetworks[];
export interface PermittedWickrEnterpriseNetwork {
  domain: string;
  networkId: string;
}
export type PermittedWickrEnterpriseNetworksList = PermittedWickrEnterpriseNetwork[];
export interface SecurityGroupSettingsRequest {
  lockoutThreshold?: number | undefined;
  permittedNetworks?: string[] | undefined;
  enableGuestFederation?: boolean | undefined;
  globalFederation?: boolean | undefined;
  federationMode?: number | undefined;
  enableRestrictedGlobalFederation?: boolean | undefined;
  permittedWickrAwsNetworks?: WickrAwsNetworks[] | undefined;
  permittedWickrEnterpriseNetworks?: PermittedWickrEnterpriseNetwork[] | undefined;
}
export interface CreateSecurityGroupRequest {
  networkId: string;
  name: string;
  securityGroupSettings: SecurityGroupSettingsRequest;
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export type SecurityGroupStringList = string[];
export interface CallingSettings {
  canStart11Call?: boolean | undefined;
  canVideoCall?: boolean | undefined;
  forceTcpCall?: boolean | undefined;
}
export interface PasswordRequirements {
  lowercase?: number | undefined;
  minLength?: number | undefined;
  numbers?: number | undefined;
  symbols?: number | undefined;
  uppercase?: number | undefined;
}
export interface ShredderSettings {
  canProcessManually?: boolean | undefined;
  intensity?: number | undefined;
}
export interface SecurityGroupSettings {
  alwaysReauthenticate?: boolean | undefined;
  atakPackageValues?: string[] | undefined;
  calling?: CallingSettings | undefined;
  checkForUpdates?: boolean | undefined;
  enableAtak?: boolean | undefined;
  enableCrashReports?: boolean | undefined;
  enableFileDownload?: boolean | undefined;
  enableGuestFederation?: boolean | undefined;
  enableNotificationPreview?: boolean | undefined;
  enableOpenAccessOption?: boolean | undefined;
  enableRestrictedGlobalFederation?: boolean | undefined;
  filesEnabled?: boolean | undefined;
  forceDeviceLockout?: number | undefined;
  forceOpenAccess?: boolean | undefined;
  forceReadReceipts?: boolean | undefined;
  globalFederation?: boolean | undefined;
  isAtoEnabled?: boolean | undefined;
  isLinkPreviewEnabled?: boolean | undefined;
  locationAllowMaps?: boolean | undefined;
  locationEnabled?: boolean | undefined;
  maxAutoDownloadSize?: number | undefined;
  maxBor?: number | undefined;
  maxTtl?: number | undefined;
  messageForwardingEnabled?: boolean | undefined;
  passwordRequirements?: PasswordRequirements | undefined;
  presenceEnabled?: boolean | undefined;
  quickResponses?: string[] | undefined;
  showMasterRecoveryKey?: boolean | undefined;
  shredder?: ShredderSettings | undefined;
  ssoMaxIdleMinutes?: number | undefined;
  maxNonSsoSessionMinutes?: number | undefined;
  federationMode?: number | undefined;
  lockoutThreshold?: number | undefined;
  permittedNetworks?: string[] | undefined;
  permittedWickrAwsNetworks?: WickrAwsNetworks[] | undefined;
  permittedWickrEnterpriseNetworks?: PermittedWickrEnterpriseNetwork[] | undefined;
}
export interface SecurityGroup {
  activeMembers: number;
  botMembers: number;
  activeDirectoryGuid?: string | undefined;
  id: string;
  isDefault: boolean;
  name: string;
  modified: number;
  securityGroupSettings: SecurityGroupSettings;
}
export interface CreateSecurityGroupResponse {
  securityGroup: SecurityGroup;
}
export interface DeleteBotRequest {
  networkId: string;
  botId: string;
}
export interface DeleteBotResponse {
  message?: string | undefined;
}
export interface DeleteDataRetentionBotRequest {
  networkId: string;
}
export interface DeleteDataRetentionBotResponse {
  message?: string | undefined;
}
export interface DeleteNetworkRequest {
  networkId: string;
  clientToken?: string | redacted.Redacted<string> | undefined;
}
export interface DeleteNetworkResponse {
  message?: string | undefined;
}
export interface DeleteSecurityGroupRequest {
  networkId: string;
  groupId: string;
}
export interface DeleteSecurityGroupResponse {
  message?: string | undefined;
  networkId?: string | undefined;
  groupId?: string | undefined;
}
export interface GetBotRequest {
  networkId: string;
  botId: string;
}
export type BotStatus = 1 | 2 | (number & {});
export interface GetBotResponse {
  botId?: string | undefined;
  displayName?: string | undefined;
  username?: string | undefined;
  uname?: string | undefined;
  pubkey?: string | undefined;
  status?: BotStatus | undefined;
  groupId?: string | undefined;
  hasChallenge?: boolean | undefined;
  suspended?: boolean | undefined;
  lastLogin?: string | undefined;
}
export interface GetBotsCountRequest {
  networkId: string;
}
export interface GetBotsCountResponse {
  pending: number;
  active: number;
  total: number;
}
export interface GetDataRetentionBotRequest {
  networkId: string;
}
export interface GetDataRetentionBotResponse {
  botName?: string | undefined;
  botExists?: boolean | undefined;
  isBotActive?: boolean | undefined;
  isDataRetentionBotRegistered?: boolean | undefined;
  isDataRetentionServiceEnabled?: boolean | undefined;
  isPubkeyMsgAcked?: boolean | undefined;
}
export interface GetGuestUserHistoryCountRequest {
  networkId: string;
}
export interface GuestUserHistoryCount {
  month: string;
  count: string;
}
export type GuestUserHistoryCountList = GuestUserHistoryCount[];
export interface GetGuestUserHistoryCountResponse {
  history: GuestUserHistoryCount[];
}
export interface GetNetworkRequest {
  networkId: string;
}
export interface GetNetworkResponse {
  networkId: string;
  networkName: string;
  accessLevel: AccessLevel;
  awsAccountId: string;
  networkArn: string;
  standing?: number | undefined;
  freeTrialExpiration?: string | undefined;
  migrationState?: number | undefined;
  encryptionKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export interface GetNetworkSettingsRequest {
  networkId: string;
}
export interface Setting {
  optionName: string;
  value: string;
  type: string;
}
export type SettingsList = Setting[];
export interface GetNetworkSettingsResponse {
  settings: Setting[];
}
export interface GetOidcInfoRequest {
  networkId: string;
  clientId?: string | undefined;
  code?: string | undefined;
  grantType?: string | undefined;
  redirectUri?: string | undefined;
  url?: string | undefined;
  clientSecret?: string | redacted.Redacted<string> | undefined;
  codeVerifier?: string | undefined;
  certificate?: string | undefined;
}
export interface OidcConfigInfo {
  applicationName?: string | undefined;
  clientId?: string | undefined;
  companyId: string;
  scopes: string;
  issuer: string;
  clientSecret?: string | redacted.Redacted<string> | undefined;
  secret?: string | redacted.Redacted<string> | undefined;
  redirectUrl?: string | undefined;
  userId?: string | undefined;
  customUsername?: string | undefined;
  caCertificate?: string | undefined;
  applicationId?: number | undefined;
  ssoTokenBufferMinutes?: number | undefined;
  extraAuthParams?: string | undefined;
}
export interface OidcTokenInfo {
  codeVerifier?: string | undefined;
  codeChallenge?: string | undefined;
  accessToken?: string | undefined;
  idToken?: string | undefined;
  refreshToken?: string | undefined;
  tokenType?: string | undefined;
  expiresIn?: number | undefined;
}
export interface GetOidcInfoResponse {
  openidConnectInfo?: OidcConfigInfo | undefined;
  tokenInfo?: OidcTokenInfo | undefined;
}
export interface GetOpentdfConfigRequest {
  networkId: string;
}
export interface GetOpentdfConfigResponse {
  clientId: string;
  domain: string;
  clientSecret: string | redacted.Redacted<string>;
  provider: string;
}
export interface GetSecurityGroupRequest {
  networkId: string;
  groupId: string;
}
export interface GetSecurityGroupResponse {
  securityGroup: SecurityGroup;
}
export interface GetServerlessDataRetentionResourcesRequest {
  networkId: string;
}
export interface GetServerlessDataRetentionResourcesResponse {
  s3BucketName?: string | undefined;
  kmsKeyArn?: string | undefined;
  passwordRecoveryKmsKeyArn?: string | undefined;
}
export interface GetUserRequest {
  networkId: string;
  userId: string;
  startTime?: Date | undefined;
  endTime?: Date | undefined;
}
export interface GetUserResponse {
  userId: string;
  firstName?: string | redacted.Redacted<string> | undefined;
  lastName?: string | redacted.Redacted<string> | undefined;
  username?: string | undefined;
  isAdmin?: boolean | undefined;
  suspended?: boolean | undefined;
  status?: number | undefined;
  lastActivity?: number | undefined;
  lastLogin?: number | undefined;
  securityGroupIds?: string[] | undefined;
}
export interface GetUsersCountRequest {
  networkId: string;
}
export interface GetUsersCountResponse {
  pending: number;
  active: number;
  rejected: number;
  remaining: number;
  total: number;
}
export type SortDirection = "ASC" | "DESC" | (string & {});
export interface ListBlockedGuestUsersRequest {
  networkId: string;
  maxResults?: number | undefined;
  sortDirection?: SortDirection | undefined;
  sortFields?: string | undefined;
  username?: string | undefined;
  admin?: string | undefined;
  nextToken?: string | undefined;
}
export interface BlockedGuestUser {
  username: string;
  admin: string;
  modified: string;
  usernameHash: string;
}
export type BlockedGuestUserList = BlockedGuestUser[];
export interface ListBlockedGuestUsersResponse {
  nextToken?: string | undefined;
  blocklist: BlockedGuestUser[];
}
export interface ListBotsRequest {
  networkId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  sortFields?: string | undefined;
  sortDirection?: SortDirection | undefined;
  displayName?: string | undefined;
  username?: string | undefined;
  status?: BotStatus | undefined;
  groupId?: string | undefined;
}
export interface Bot {
  botId?: string | undefined;
  displayName?: string | undefined;
  username?: string | undefined;
  uname?: string | undefined;
  pubkey?: string | undefined;
  status?: BotStatus | undefined;
  groupId?: string | undefined;
  hasChallenge?: boolean | undefined;
  suspended?: boolean | undefined;
  lastLogin?: string | undefined;
}
export type Bots = Bot[];
export interface ListBotsResponse {
  bots: Bot[];
  nextToken?: string | undefined;
}
export interface ListDevicesForUserRequest {
  networkId: string;
  userId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  sortFields?: string | undefined;
  sortDirection?: SortDirection | undefined;
}
export interface BasicDeviceObject {
  appId?: string | undefined;
  created?: string | undefined;
  lastLogin?: string | undefined;
  statusText?: string | undefined;
  suspend?: boolean | undefined;
  type?: string | undefined;
}
export type Devices = BasicDeviceObject[];
export interface ListDevicesForUserResponse {
  nextToken?: string | undefined;
  devices: BasicDeviceObject[];
}
export interface ListGuestUsersRequest {
  networkId: string;
  maxResults?: number | undefined;
  sortDirection?: SortDirection | undefined;
  sortFields?: string | undefined;
  username?: string | undefined;
  billingPeriod?: string | undefined;
  nextToken?: string | undefined;
}
export interface GuestUser {
  billingPeriod: string;
  username: string;
  usernameHash: string;
}
export type GuestUserList = GuestUser[];
export interface ListGuestUsersResponse {
  nextToken?: string | undefined;
  guestlist: GuestUser[];
}
export interface ListNetworksRequest {
  maxResults?: number | undefined;
  sortFields?: string | undefined;
  sortDirection?: SortDirection | undefined;
  nextToken?: string | undefined;
}
export interface Network {
  networkId: string;
  networkName: string;
  accessLevel: AccessLevel;
  awsAccountId: string;
  networkArn: string;
  standing?: number | undefined;
  freeTrialExpiration?: string | undefined;
  migrationState?: number | undefined;
  encryptionKeyArn?: string | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type NetworkList = Network[];
export interface ListNetworksResponse {
  networks: Network[];
  nextToken?: string | undefined;
}
export interface ListSecurityGroupsRequest {
  networkId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  sortFields?: string | undefined;
  sortDirection?: SortDirection | undefined;
}
export type SecurityGroupList = SecurityGroup[];
export interface ListSecurityGroupsResponse {
  securityGroups?: SecurityGroup[] | undefined;
  nextToken?: string | undefined;
}
export interface ListSecurityGroupUsersRequest {
  networkId: string;
  groupId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  sortFields?: string | undefined;
  sortDirection?: SortDirection | undefined;
}
export interface ListSecurityGroupUsersResponse {
  users: User[];
  nextToken?: string | undefined;
}
export type NetworkResourceArn = string;
export interface ListTagsForResourceRequest {
  arn: string;
}
export interface ListTagsForResourceResponse {
  tags?: { [key: string]: string | undefined } | undefined;
}
export type UserStatus = 1 | 2 | (number & {});
export interface ListUsersRequest {
  networkId: string;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
  sortFields?: string | undefined;
  sortDirection?: SortDirection | undefined;
  firstName?: string | redacted.Redacted<string> | undefined;
  lastName?: string | redacted.Redacted<string> | undefined;
  username?: string | undefined;
  status?: UserStatus | undefined;
  groupId?: string | undefined;
}
export interface ListUsersResponse {
  nextToken?: string | undefined;
  users?: User[] | undefined;
}
export interface PutServerlessDataRetentionResourcesRequest {
  networkId: string;
  s3BucketName: string;
  kmsKeyArn: string;
  passwordRecoveryKmsKeyArn?: string | undefined;
}
export interface PutServerlessDataRetentionResourcesResponse {
  message?: string | undefined;
}
export interface RegisterOidcConfigRequest {
  networkId: string;
  companyId: string;
  customUsername?: string | undefined;
  extraAuthParams?: string | undefined;
  issuer: string;
  scopes: string;
  secret?: string | redacted.Redacted<string> | undefined;
  ssoTokenBufferMinutes?: number | undefined;
  userId?: string | undefined;
}
export interface RegisterOidcConfigResponse {
  applicationName?: string | undefined;
  clientId?: string | undefined;
  companyId: string;
  scopes: string;
  issuer: string;
  clientSecret?: string | redacted.Redacted<string> | undefined;
  secret?: string | redacted.Redacted<string> | undefined;
  redirectUrl?: string | undefined;
  userId?: string | undefined;
  customUsername?: string | undefined;
  caCertificate?: string | undefined;
  applicationId?: number | undefined;
  ssoTokenBufferMinutes?: number | undefined;
  extraAuthParams?: string | undefined;
}
export interface RegisterOidcConfigTestRequest {
  networkId: string;
  extraAuthParams?: string | undefined;
  issuer: string;
  scopes: string;
  certificate?: string | undefined;
}
export type StringList = string[];
export interface RegisterOidcConfigTestResponse {
  tokenEndpoint?: string | undefined;
  userinfoEndpoint?: string | undefined;
  responseTypesSupported?: string[] | undefined;
  scopesSupported?: string[] | undefined;
  issuer?: string | undefined;
  authorizationEndpoint?: string | undefined;
  endSessionEndpoint?: string | undefined;
  logoutEndpoint?: string | undefined;
  grantTypesSupported?: string[] | undefined;
  revocationEndpoint?: string | undefined;
  tokenEndpointAuthMethodsSupported?: string[] | undefined;
  microsoftMultiRefreshToken?: boolean | undefined;
}
export interface RegisterOpentdfConfigRequest {
  networkId: string;
  clientId: string;
  clientSecret: string | redacted.Redacted<string>;
  domain: string;
  provider: string;
  dryRun?: boolean | undefined;
}
export interface RegisterOpentdfConfigResponse {
  clientId: string;
  domain: string;
  clientSecret: string | redacted.Redacted<string>;
  provider: string;
}
export interface RegisterServerlessDataRetentionPortfolioRequest {
  networkId: string;
}
export interface RegisterServerlessDataRetentionPortfolioResponse {
  portfolioId: string;
}
export interface StartServerlessDataRetentionBotDeviceRequest {
  networkId: string;
}
export interface StartServerlessDataRetentionBotDeviceResponse {
  message?: string | undefined;
}
export interface StopDataRetentionBotDeviceRequest {
  networkId: string;
  dataRetentionType: string;
}
export interface StopDataRetentionBotDeviceResponse {
  message?: string | undefined;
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
export interface UpdateBotRequest {
  networkId: string;
  botId: string;
  displayName?: string | undefined;
  groupId?: string | undefined;
  challenge?: string | redacted.Redacted<string> | undefined;
  suspend?: boolean | undefined;
}
export interface UpdateBotResponse {
  message?: string | undefined;
}
export type DataRetentionActionType = "ENABLE" | "DISABLE" | "PUBKEY_MSG_ACK" | (string & {});
export interface UpdateDataRetentionRequest {
  networkId: string;
  actionType: DataRetentionActionType;
}
export interface UpdateDataRetentionResponse {
  message?: string | undefined;
}
export interface UpdateGuestUserRequest {
  networkId: string;
  usernameHash: string;
  block: boolean;
}
export interface UpdateGuestUserResponse {
  message?: string | undefined;
}
export interface UpdateNetworkRequest {
  networkId: string;
  networkName: string;
  clientToken?: string | redacted.Redacted<string> | undefined;
  encryptionKeyArn?: string | undefined;
}
export interface UpdateNetworkResponse {
  message?: string | undefined;
}
export type Status = "DISABLED" | "ENABLED" | "FORCE_ENABLED" | (string & {});
export interface ReadReceiptConfig {
  status?: Status | undefined;
}
export interface ConsentPopupConfig {
  enabled: boolean;
  header?: string | undefined;
  content?: string | undefined;
  closeButtonLabel?: string | undefined;
}
export interface NetworkSettings {
  enableClientMetrics?: boolean | undefined;
  readReceiptConfig?: ReadReceiptConfig | undefined;
  dataRetention?: boolean | undefined;
  enableTrustedDataFormat?: boolean | undefined;
  consentPopup?: ConsentPopupConfig | undefined;
}
export interface UpdateNetworkSettingsRequest {
  networkId: string;
  settings: NetworkSettings;
}
export interface UpdateNetworkSettingsResponse {
  settings: Setting[];
}
export interface UpdateSecurityGroupRequest {
  networkId: string;
  groupId: string;
  name?: string | undefined;
  securityGroupSettings?: SecurityGroupSettings | undefined;
}
export interface UpdateSecurityGroupResponse {
  securityGroup: SecurityGroup;
}
export interface UpdateUserDetails {
  firstName?: string | redacted.Redacted<string> | undefined;
  lastName?: string | redacted.Redacted<string> | undefined;
  username?: string | undefined;
  securityGroupIds?: string[] | undefined;
  inviteCode?: string | undefined;
  inviteCodeTtl?: number | undefined;
  codeValidation?: boolean | undefined;
}
export interface UpdateUserRequest {
  networkId: string;
  userId: string;
  userDetails?: UpdateUserDetails | undefined;
}
export interface UpdateUserResponse {
  userId: string;
  networkId: string;
  securityGroupIds?: string[] | undefined;
  firstName?: string | redacted.Redacted<string> | undefined;
  lastName?: string | redacted.Redacted<string> | undefined;
  middleName?: string | undefined;
  suspended: boolean;
  modified?: number | undefined;
  status?: number | undefined;
  inviteCode?: string | undefined;
  inviteExpiration?: number | undefined;
  codeValidation?: boolean | undefined;
}
export interface ErrorDetail {
  field?: string | undefined;
  reason?: string | undefined;
}
export type ErrorDetailList = ErrorDetail[];
export type BatchCreateUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Creates multiple users in a specified Wickr network. This operation allows you to provision multiple user accounts simultaneously, optionally specifying security groups, and validation requirements for each user.
 *
 * `codeValidation`, `inviteCode`, and `inviteCodeTtl` are restricted to networks under preview only.
 */
export const batchCreateUser: API.OperationMethod<
  BatchCreateUserRequest & RegionInput,
  BatchCreateUserResponse,
  BatchCreateUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(962, __c60, 2) as any as S.Schema<BatchCreateUserRequest>,
  output: __S(963, __c60, 3) as any as S.Schema<BatchCreateUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchCreateUser",
  telemetry: TELEMETRY,
  span: "BatchCreateUser",
}));

export type BatchDeleteUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Deletes multiple users from a specified Wickr network. This operation permanently removes user accounts and their associated data from the network.
 */
export const batchDeleteUser: API.OperationMethod<
  BatchDeleteUserRequest & RegionInput,
  BatchDeleteUserResponse,
  BatchDeleteUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c64, 0) as any as S.Schema<BatchDeleteUserRequest>,
  output: __S(1042, __c65, 2) as any as S.Schema<BatchDeleteUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDeleteUser",
  telemetry: TELEMETRY,
  span: "BatchDeleteUser",
}));

export type BatchLookupUserUnameError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Looks up multiple user usernames from their unique username hashes (unames). This operation allows you to retrieve the email addresses associated with a list of username hashes.
 */
export const batchLookupUserUname: API.OperationMethod<
  BatchLookupUserUnameRequest & RegionInput,
  BatchLookupUserUnameResponse,
  BatchLookupUserUnameError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c66, 0) as any as S.Schema<BatchLookupUserUnameRequest>,
  output: __S(1061, __c66, 5) as any as S.Schema<BatchLookupUserUnameResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchLookupUserUname",
  telemetry: TELEMETRY,
  span: "BatchLookupUserUname",
}));

export type BatchReinviteUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Resends invitation codes to multiple users who have pending invitations in a Wickr network. This operation is useful when users haven't accepted their initial invitations or when invitations have expired.
 */
export const batchReinviteUser: API.OperationMethod<
  BatchReinviteUserRequest & RegionInput,
  BatchReinviteUserResponse,
  BatchReinviteUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<BatchReinviteUserRequest>,
  output: __S(1042, __c65, 2) as any as S.Schema<BatchReinviteUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchReinviteUser",
  telemetry: TELEMETRY,
  span: "BatchReinviteUser",
}));

export type BatchResetDevicesForUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Resets multiple devices for a specific user in a Wickr network. This operation forces the selected devices to log out and requires users to re-authenticate, which is useful for security purposes or when devices need to be revoked.
 */
export const batchResetDevicesForUser: API.OperationMethod<
  BatchResetDevicesForUserRequest & RegionInput,
  BatchResetDevicesForUserResponse,
  BatchResetDevicesForUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(16, __c1, 0) as any as S.Schema<BatchResetDevicesForUserRequest>,
  output: __S(21, __c1, 5) as any as S.Schema<BatchResetDevicesForUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchResetDevicesForUser",
  telemetry: TELEMETRY,
  span: "BatchResetDevicesForUser",
}));

export type BatchToggleUserSuspendStatusError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Suspends or unsuspends multiple users in a Wickr network. Suspended users cannot access the network until they are unsuspended. This operation is useful for temporarily restricting access without deleting user accounts.
 */
export const batchToggleUserSuspendStatus: API.OperationMethod<
  BatchToggleUserSuspendStatusRequest & RegionInput,
  BatchToggleUserSuspendStatusResponse,
  BatchToggleUserSuspendStatusError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c2, 0) as any as S.Schema<BatchToggleUserSuspendStatusRequest>,
  output: __S(1042, __c65, 2) as any as S.Schema<BatchToggleUserSuspendStatusResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchToggleUserSuspendStatus",
  telemetry: TELEMETRY,
  span: "BatchToggleUserSuspendStatus",
}));

export type CreateBotError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Creates a new bot in a specified Wickr network. Bots are automated accounts that can send and receive messages, enabling integration with external systems and automation of tasks.
 */
export const createBot: API.OperationMethod<
  CreateBotRequest & RegionInput,
  CreateBotResponse,
  CreateBotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(48, __c3, 0) as any as S.Schema<CreateBotRequest>,
  output: __S(49, __c3, 1) as any as S.Schema<CreateBotResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateBot",
  telemetry: TELEMETRY,
  span: "CreateBot",
}));

export type CreateDataRetentionBotError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Creates a data retention bot in a Wickr network. Data retention bots are specialized bots that handle message archiving and compliance by capturing and storing messages for regulatory or organizational requirements.
 */
export const createDataRetentionBot: API.OperationMethod<
  CreateDataRetentionBotRequest & RegionInput,
  CreateDataRetentionBotResponse,
  CreateDataRetentionBotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c4, 0) as any as S.Schema<CreateDataRetentionBotRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<CreateDataRetentionBotResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDataRetentionBot",
  telemetry: TELEMETRY,
  span: "CreateDataRetentionBot",
}));

export type CreateDataRetentionBotChallengeError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Creates a new challenge password for the data retention bot. This password is used for authentication when the bot connects to the network.
 */
export const createDataRetentionBotChallenge: API.OperationMethod<
  CreateDataRetentionBotChallengeRequest & RegionInput,
  CreateDataRetentionBotChallengeResponse,
  CreateDataRetentionBotChallengeError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c6, 0) as any as S.Schema<CreateDataRetentionBotChallengeRequest>,
  output: __S(97, __c6, 1) as any as S.Schema<CreateDataRetentionBotChallengeResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateDataRetentionBotChallenge",
  telemetry: TELEMETRY,
  span: "CreateDataRetentionBotChallenge",
}));

export type CreateNetworkError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Creates a new Wickr network with specified access level and configuration. This operation provisions a new communication network for your organization.
 */
export const createNetwork: API.OperationMethod<
  CreateNetworkRequest & RegionInput,
  CreateNetworkResponse,
  CreateNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(112, __c7, 0) as any as S.Schema<CreateNetworkRequest>,
  output: __S(113, __c7, 1) as any as S.Schema<CreateNetworkResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateNetwork",
  telemetry: TELEMETRY,
  span: "CreateNetwork",
}));

export type CreateSecurityGroupError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Creates a new security group in a Wickr network. Security groups allow you to organize users and control their permissions, features, and security settings.
 */
export const createSecurityGroup: API.OperationMethod<
  CreateSecurityGroupRequest & RegionInput,
  CreateSecurityGroupResponse,
  CreateSecurityGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(145, __c9, 1) as any as S.Schema<CreateSecurityGroupRequest>,
  output: __S(176, __c11, 0) as any as S.Schema<CreateSecurityGroupResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateSecurityGroup",
  telemetry: TELEMETRY,
  span: "CreateSecurityGroup",
}));

export type DeleteBotError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Deletes a bot from a specified Wickr network. This operation permanently removes the bot account and its associated data from the network.
 */
export const deleteBot: API.OperationMethod<
  DeleteBotRequest & RegionInput,
  DeleteBotResponse,
  DeleteBotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c12, 0) as any as S.Schema<DeleteBotRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<DeleteBotResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteBot",
  telemetry: TELEMETRY,
  span: "DeleteBot",
}));

export type DeleteDataRetentionBotError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Deletes the data retention bot from a Wickr network. This operation permanently removes the bot and all its associated data from the database.
 */
export const deleteDataRetentionBot: API.OperationMethod<
  DeleteDataRetentionBotRequest & RegionInput,
  DeleteDataRetentionBotResponse,
  DeleteDataRetentionBotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(208, __c13, 0) as any as S.Schema<DeleteDataRetentionBotRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<DeleteDataRetentionBotResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteDataRetentionBot",
  telemetry: TELEMETRY,
  span: "DeleteDataRetentionBot",
}));

export type DeleteNetworkError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Deletes a Wickr network and all its associated resources, including users, bots, security groups, and settings. This operation is permanent and cannot be undone.
 */
export const deleteNetwork: API.OperationMethod<
  DeleteNetworkRequest & RegionInput,
  DeleteNetworkResponse,
  DeleteNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c14, 0) as any as S.Schema<DeleteNetworkRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<DeleteNetworkResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteNetwork",
  telemetry: TELEMETRY,
  span: "DeleteNetwork",
}));

export type DeleteSecurityGroupError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Deletes a security group from a Wickr network. This operation cannot be performed on the default security group.
 */
export const deleteSecurityGroup: API.OperationMethod<
  DeleteSecurityGroupRequest & RegionInput,
  DeleteSecurityGroupResponse,
  DeleteSecurityGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(240, __c15, 0) as any as S.Schema<DeleteSecurityGroupRequest>,
  output: __S(241, __c15, 1) as any as S.Schema<DeleteSecurityGroupResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSecurityGroup",
  telemetry: TELEMETRY,
  span: "DeleteSecurityGroup",
}));

export type GetBotError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves detailed information about a specific bot in a Wickr network, including its status, group membership, and authentication details.
 */
export const getBot: API.OperationMethod<
  GetBotRequest & RegionInput,
  GetBotResponse,
  GetBotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c16, 0) as any as S.Schema<GetBotRequest>,
  output: __S(272, __c17, 0) as any as S.Schema<GetBotResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBot",
  telemetry: TELEMETRY,
  span: "GetBot",
}));

export type GetBotsCountError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves the count of bots in a Wickr network, categorized by their status (pending, active, and total).
 */
export const getBotsCount: API.OperationMethod<
  GetBotsCountRequest & RegionInput,
  GetBotsCountResponse,
  GetBotsCountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c18, 0) as any as S.Schema<GetBotsCountRequest>,
  output: __S(289, __c18, 1) as any as S.Schema<GetBotsCountResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetBotsCount",
  telemetry: TELEMETRY,
  span: "GetBotsCount",
}));

export type GetDataRetentionBotError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves information about the data retention bot in a Wickr network, including its status and whether the data retention service is enabled.
 */
export const getDataRetentionBot: API.OperationMethod<
  GetDataRetentionBotRequest & RegionInput,
  GetDataRetentionBotResponse,
  GetDataRetentionBotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(304, __c19, 0) as any as S.Schema<GetDataRetentionBotRequest>,
  output: __S(305, __c19, 1) as any as S.Schema<GetDataRetentionBotResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDataRetentionBot",
  telemetry: TELEMETRY,
  span: "GetDataRetentionBot",
}));

export type GetGuestUserHistoryCountError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves historical guest user count data for a Wickr network, showing the number of guest users per billing period over the past 90 days.
 */
export const getGuestUserHistoryCount: API.OperationMethod<
  GetGuestUserHistoryCountRequest & RegionInput,
  GetGuestUserHistoryCountResponse,
  GetGuestUserHistoryCountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(320, __c20, 0) as any as S.Schema<GetGuestUserHistoryCountRequest>,
  output: __S(323, __c20, 3) as any as S.Schema<GetGuestUserHistoryCountResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetGuestUserHistoryCount",
  telemetry: TELEMETRY,
  span: "GetGuestUserHistoryCount",
}));

export type GetNetworkError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves detailed information about a specific Wickr network, including its configuration, access level, and status.
 */
export const getNetwork: API.OperationMethod<
  GetNetworkRequest & RegionInput,
  GetNetworkResponse,
  GetNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(336, __c21, 0) as any as S.Schema<GetNetworkRequest>,
  output: __S(352, __c22, 0) as any as S.Schema<GetNetworkResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetNetwork",
  telemetry: TELEMETRY,
  span: "GetNetwork",
}));

export type GetNetworkSettingsError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves all network-level settings for a Wickr network, including client metrics, data retention, and other configuration options.
 */
export const getNetworkSettings: API.OperationMethod<
  GetNetworkSettingsRequest & RegionInput,
  GetNetworkSettingsResponse,
  GetNetworkSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(368, __c23, 0) as any as S.Schema<GetNetworkSettingsRequest>,
  output: __S(386, __c24, 2) as any as S.Schema<GetNetworkSettingsResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetNetworkSettings",
  telemetry: TELEMETRY,
  span: "GetNetworkSettings",
}));

export type GetOidcInfoError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves the OpenID Connect (OIDC) configuration for a Wickr network, including SSO settings.
 */
export const getOidcInfo: API.OperationMethod<
  GetOidcInfoRequest & RegionInput,
  GetOidcInfoResponse,
  GetOidcInfoError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(400, __c25, 0) as any as S.Schema<GetOidcInfoRequest>,
  output: __S(402, __c25, 2) as any as S.Schema<GetOidcInfoResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOidcInfo",
  telemetry: TELEMETRY,
  span: "GetOidcInfo",
}));

export type GetOpentdfConfigError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves the OpenTDF integration configuration for a Wickr network.
 */
export const getOpentdfConfig: API.OperationMethod<
  GetOpentdfConfigRequest & RegionInput,
  GetOpentdfConfigResponse,
  GetOpentdfConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(432, __c27, 0) as any as S.Schema<GetOpentdfConfigRequest>,
  output: __S(448, __c28, 0) as any as S.Schema<GetOpentdfConfigResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetOpentdfConfig",
  telemetry: TELEMETRY,
  span: "GetOpentdfConfig",
}));

export type GetSecurityGroupError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves detailed information about a specific security group in a Wickr network, including its settings, member counts, and configuration.
 */
export const getSecurityGroup: API.OperationMethod<
  GetSecurityGroupRequest & RegionInput,
  GetSecurityGroupResponse,
  GetSecurityGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(464, __c29, 0) as any as S.Schema<GetSecurityGroupRequest>,
  output: __S(176, __c11, 0) as any as S.Schema<GetSecurityGroupResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSecurityGroup",
  telemetry: TELEMETRY,
  span: "GetSecurityGroup",
}));

export type GetServerlessDataRetentionResourcesError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves the serverless data retention resources configured for a Wickr network, including the Amazon S3 bucket and Amazon Web Services KMS keys.
 */
export const getServerlessDataRetentionResources: API.OperationMethod<
  GetServerlessDataRetentionResourcesRequest & RegionInput,
  GetServerlessDataRetentionResourcesResponse,
  GetServerlessDataRetentionResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c30, 0) as any as S.Schema<GetServerlessDataRetentionResourcesRequest>,
  output: __S(481, __c30, 1) as any as S.Schema<GetServerlessDataRetentionResourcesResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetServerlessDataRetentionResources",
  telemetry: TELEMETRY,
  span: "GetServerlessDataRetentionResources",
}));

export type GetUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves detailed information about a specific user in a Wickr network, including their profile, status, and activity history.
 */
export const getUser: API.OperationMethod<
  GetUserRequest & RegionInput,
  GetUserResponse,
  GetUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(496, __c31, 0) as any as S.Schema<GetUserRequest>,
  output: __S(497, __c31, 1) as any as S.Schema<GetUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUser",
  telemetry: TELEMETRY,
  span: "GetUser",
}));

export type GetUsersCountError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves the count of users in a Wickr network, categorized by their status (pending, active, rejected) and showing how many users can still be added.
 */
export const getUsersCount: API.OperationMethod<
  GetUsersCountRequest & RegionInput,
  GetUsersCountResponse,
  GetUsersCountError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(512, __c32, 0) as any as S.Schema<GetUsersCountRequest>,
  output: __S(513, __c32, 1) as any as S.Schema<GetUsersCountResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetUsersCount",
  telemetry: TELEMETRY,
  span: "GetUsersCount",
}));

export type ListBlockedGuestUsersError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of guest users who have been blocked from a Wickr network. You can filter and sort the results.
 */
export const listBlockedGuestUsers: API.PaginatedOperationMethod<
  ListBlockedGuestUsersRequest & RegionInput,
  ListBlockedGuestUsersResponse,
  ListBlockedGuestUsersError,
  Credentials | HttpClient.HttpClient,
  BlockedGuestUser
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(528, __c33, 0) as any as S.Schema<ListBlockedGuestUsersRequest>,
  output: __S(531, __c33, 3) as any as S.Schema<ListBlockedGuestUsersResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBlockedGuestUsers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "blocklist",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBlockedGuestUsers",
})) as any;

export type ListBotsError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of bots in a specified Wickr network. You can filter and sort the results based on various criteria.
 */
export const listBots: API.PaginatedOperationMethod<
  ListBotsRequest & RegionInput,
  ListBotsResponse,
  ListBotsError,
  Credentials | HttpClient.HttpClient,
  Bot
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(544, __c34, 0) as any as S.Schema<ListBotsRequest>,
  output: __S(546, __c34, 2) as any as S.Schema<ListBotsResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListBots",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "bots",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListBots",
})) as any;

export type ListDevicesForUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of devices associated with a specific user in a Wickr network. This operation returns information about all devices where the user has logged into Wickr.
 */
export const listDevicesForUser: API.PaginatedOperationMethod<
  ListDevicesForUserRequest & RegionInput,
  ListDevicesForUserResponse,
  ListDevicesForUserError,
  Credentials | HttpClient.HttpClient,
  BasicDeviceObject
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(560, __c35, 0) as any as S.Schema<ListDevicesForUserRequest>,
  output: __S(563, __c35, 3) as any as S.Schema<ListDevicesForUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListDevicesForUser",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "devices",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListDevicesForUser",
})) as any;

export type ListGuestUsersError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of guest users who have communicated with your Wickr network. Guest users are external users from federated networks who can communicate with network members.
 */
export const listGuestUsers: API.PaginatedOperationMethod<
  ListGuestUsersRequest & RegionInput,
  ListGuestUsersResponse,
  ListGuestUsersError,
  Credentials | HttpClient.HttpClient,
  GuestUser
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(576, __c36, 0) as any as S.Schema<ListGuestUsersRequest>,
  output: __S(579, __c36, 3) as any as S.Schema<ListGuestUsersResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListGuestUsers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "guestlist",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListGuestUsers",
})) as any;

export type ListNetworksError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of all Wickr networks associated with your Amazon Web Services account. You can sort the results by network ID or name.
 */
export const listNetworks: API.PaginatedOperationMethod<
  ListNetworksRequest & RegionInput,
  ListNetworksResponse,
  ListNetworksError,
  Credentials | HttpClient.HttpClient,
  Network
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(592, __c37, 0) as any as S.Schema<ListNetworksRequest>,
  output: __S(594, __c37, 2) as any as S.Schema<ListNetworksResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListNetworks",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "networks",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListNetworks",
})) as any;

export type ListSecurityGroupsError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of security groups in a specified Wickr network. You can sort the results by various criteria.
 */
export const listSecurityGroups: API.PaginatedOperationMethod<
  ListSecurityGroupsRequest & RegionInput,
  ListSecurityGroupsResponse,
  ListSecurityGroupsError,
  Credentials | HttpClient.HttpClient,
  SecurityGroup
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(608, __c38, 0) as any as S.Schema<ListSecurityGroupsRequest>,
  output: __S(610, __c38, 2) as any as S.Schema<ListSecurityGroupsResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSecurityGroups",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "securityGroups",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSecurityGroups",
})) as any;

export type ListSecurityGroupUsersError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of users who belong to a specific security group in a Wickr network.
 */
export const listSecurityGroupUsers: API.PaginatedOperationMethod<
  ListSecurityGroupUsersRequest & RegionInput,
  ListSecurityGroupUsersResponse,
  ListSecurityGroupUsersError,
  Credentials | HttpClient.HttpClient,
  User
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(624, __c39, 0) as any as S.Schema<ListSecurityGroupUsersRequest>,
  output: __S(625, __c39, 1) as any as S.Schema<ListSecurityGroupUsersResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSecurityGroupUsers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "users",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSecurityGroupUsers",
})) as any;

export type ListTagsForResourceError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Lists the tags associated with a specified Wickr network.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c40, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(641, __c40, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListUsersError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Retrieves a paginated list of users in a specified Wickr network. You can filter and sort the results based on various criteria such as name, status, or security group membership.
 */
export const listUsers: API.PaginatedOperationMethod<
  ListUsersRequest & RegionInput,
  ListUsersResponse,
  ListUsersError,
  Credentials | HttpClient.HttpClient,
  User
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(656, __c41, 0) as any as S.Schema<ListUsersRequest>,
  output: __S(657, __c41, 1) as any as S.Schema<ListUsersResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListUsers",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "users",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListUsers",
})) as any;

export type PutServerlessDataRetentionResourcesError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Configures the serverless data retention resources for a Wickr network, including the Amazon S3 bucket and Amazon Web Services KMS key used to store retained data.
 */
export const putServerlessDataRetentionResources: API.OperationMethod<
  PutServerlessDataRetentionResourcesRequest & RegionInput,
  PutServerlessDataRetentionResourcesResponse,
  PutServerlessDataRetentionResourcesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(672, __c42, 0) as any as S.Schema<PutServerlessDataRetentionResourcesRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<PutServerlessDataRetentionResourcesResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutServerlessDataRetentionResources",
  telemetry: TELEMETRY,
  span: "PutServerlessDataRetentionResources",
}));

export type RegisterOidcConfigError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Registers and saves an OpenID Connect (OIDC) configuration for a Wickr network, enabling Single Sign-On (SSO) authentication through an identity provider.
 */
export const registerOidcConfig: API.OperationMethod<
  RegisterOidcConfigRequest & RegionInput,
  RegisterOidcConfigResponse,
  RegisterOidcConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(688, __c43, 0) as any as S.Schema<RegisterOidcConfigRequest>,
  output: __S(416, __c26, 0) as any as S.Schema<RegisterOidcConfigResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterOidcConfig",
  telemetry: TELEMETRY,
  span: "RegisterOidcConfig",
}));

export type RegisterOidcConfigTestError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Tests an OpenID Connect (OIDC) configuration for a Wickr network by validating the connection to the identity provider and retrieving its supported capabilities.
 */
export const registerOidcConfigTest: API.OperationMethod<
  RegisterOidcConfigTestRequest & RegionInput,
  RegisterOidcConfigTestResponse,
  RegisterOidcConfigTestError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c44, 0) as any as S.Schema<RegisterOidcConfigTestRequest>,
  output: __S(705, __c44, 1) as any as S.Schema<RegisterOidcConfigTestResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterOidcConfigTest",
  telemetry: TELEMETRY,
  span: "RegisterOidcConfigTest",
}));

export type RegisterOpentdfConfigError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Registers and saves OpenTDF configuration for a Wickr network, enabling attribute-based access control for Wickr through an OpenTDF provider.
 */
export const registerOpentdfConfig: API.OperationMethod<
  RegisterOpentdfConfigRequest & RegionInput,
  RegisterOpentdfConfigResponse,
  RegisterOpentdfConfigError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(720, __c45, 0) as any as S.Schema<RegisterOpentdfConfigRequest>,
  output: __S(448, __c28, 0) as any as S.Schema<RegisterOpentdfConfigResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterOpentdfConfig",
  telemetry: TELEMETRY,
  span: "RegisterOpentdfConfig",
}));

export type RegisterServerlessDataRetentionPortfolioError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Registers a Wickr network for serverless data retention by associating the network with a Service Catalog portfolio, and returns the portfolio identifier.
 */
export const registerServerlessDataRetentionPortfolio: API.OperationMethod<
  RegisterServerlessDataRetentionPortfolioRequest & RegionInput,
  RegisterServerlessDataRetentionPortfolioResponse,
  RegisterServerlessDataRetentionPortfolioError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c46, 0) as any as S.Schema<RegisterServerlessDataRetentionPortfolioRequest>,
  output: __S(737, __c46, 1) as any as S.Schema<RegisterServerlessDataRetentionPortfolioResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "RegisterServerlessDataRetentionPortfolio",
  telemetry: TELEMETRY,
  span: "RegisterServerlessDataRetentionPortfolio",
}));

export type StartServerlessDataRetentionBotDeviceError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Starts the serverless data retention bot device for a Wickr network.
 */
export const startServerlessDataRetentionBotDevice: API.OperationMethod<
  StartServerlessDataRetentionBotDeviceRequest & RegionInput,
  StartServerlessDataRetentionBotDeviceResponse,
  StartServerlessDataRetentionBotDeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(752, __c47, 0) as any as S.Schema<StartServerlessDataRetentionBotDeviceRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<StartServerlessDataRetentionBotDeviceResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StartServerlessDataRetentionBotDevice",
  telemetry: TELEMETRY,
  span: "StartServerlessDataRetentionBotDevice",
}));

export type StopDataRetentionBotDeviceError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Stops the data retention bot device for a Wickr network.
 */
export const stopDataRetentionBotDevice: API.OperationMethod<
  StopDataRetentionBotDeviceRequest & RegionInput,
  StopDataRetentionBotDeviceResponse,
  StopDataRetentionBotDeviceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c48, 0) as any as S.Schema<StopDataRetentionBotDeviceRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<StopDataRetentionBotDeviceResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "StopDataRetentionBotDevice",
  telemetry: TELEMETRY,
  span: "StopDataRetentionBotDevice",
}));

export type TagResourceError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Adds or updates tags for a specified Wickr network. If a tag key is already associated with the network, this operation replaces its value.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(784, __c49, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(800, __c50, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Removes the specified tag keys from a Wickr network.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(816, __c51, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(800, __c50, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateBotError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Updates the properties of an existing bot in a Wickr network. This operation allows you to modify the bot's display name, security group, password, or suspension status.
 */
export const updateBot: API.OperationMethod<
  UpdateBotRequest & RegionInput,
  UpdateBotResponse,
  UpdateBotError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c52, 0) as any as S.Schema<UpdateBotRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<UpdateBotResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateBot",
  telemetry: TELEMETRY,
  span: "UpdateBot",
}));

export type UpdateDataRetentionError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Updates the data retention bot settings, allowing you to enable or disable the data retention service, or acknowledge the public key message.
 */
export const updateDataRetention: API.OperationMethod<
  UpdateDataRetentionRequest & RegionInput,
  UpdateDataRetentionResponse,
  UpdateDataRetentionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(848, __c53, 0) as any as S.Schema<UpdateDataRetentionRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<UpdateDataRetentionResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateDataRetention",
  telemetry: TELEMETRY,
  span: "UpdateDataRetention",
}));

export type UpdateGuestUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Updates the block status of a guest user in a Wickr network. This operation allows you to block or unblock a guest user from accessing the network.
 */
export const updateGuestUser: API.OperationMethod<
  UpdateGuestUserRequest & RegionInput,
  UpdateGuestUserResponse,
  UpdateGuestUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c54, 0) as any as S.Schema<UpdateGuestUserRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<UpdateGuestUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateGuestUser",
  telemetry: TELEMETRY,
  span: "UpdateGuestUser",
}));

export type UpdateNetworkError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Updates the properties of an existing Wickr network, such as its name or encryption key configuration.
 */
export const updateNetwork: API.OperationMethod<
  UpdateNetworkRequest & RegionInput,
  UpdateNetworkResponse,
  UpdateNetworkError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(880, __c55, 0) as any as S.Schema<UpdateNetworkRequest>,
  output: __S(80, __c5, 0) as any as S.Schema<UpdateNetworkResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateNetwork",
  telemetry: TELEMETRY,
  span: "UpdateNetwork",
}));

export type UpdateNetworkSettingsError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Updates network-level settings for a Wickr network. You can modify settings such as client metrics, data retention, and other network-wide options.
 */
export const updateNetworkSettings: API.OperationMethod<
  UpdateNetworkSettingsRequest & RegionInput,
  UpdateNetworkSettingsResponse,
  UpdateNetworkSettingsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(899, __c56, 3) as any as S.Schema<UpdateNetworkSettingsRequest>,
  output: __S(386, __c24, 2) as any as S.Schema<UpdateNetworkSettingsResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateNetworkSettings",
  telemetry: TELEMETRY,
  span: "UpdateNetworkSettings",
}));

export type UpdateSecurityGroupError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Updates the properties of an existing security group in a Wickr network, such as its name or settings.
 */
export const updateSecurityGroup: API.OperationMethod<
  UpdateSecurityGroupRequest & RegionInput,
  UpdateSecurityGroupResponse,
  UpdateSecurityGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(912, __c57, 0) as any as S.Schema<UpdateSecurityGroupRequest>,
  output: __S(176, __c11, 0) as any as S.Schema<UpdateSecurityGroupResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateSecurityGroup",
  telemetry: TELEMETRY,
  span: "UpdateSecurityGroup",
}));

export type UpdateUserError =
  | BadRequestError
  | ForbiddenError
  | InternalServerError
  | RateLimitError
  | ResourceNotFoundError
  | UnauthorizedError
  | ValidationError
  | CommonErrors;
/**
 * Updates the properties of an existing user in a Wickr network. This operation allows you to modify the user's name, password, security group membership, and invite code settings.
 *
 * `codeValidation`, `inviteCode`, and `inviteCodeTtl` are restricted to networks under preview only.
 */
export const updateUser: API.OperationMethod<
  UpdateUserRequest & RegionInput,
  UpdateUserResponse,
  UpdateUserError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(929, __c58, 1) as any as S.Schema<UpdateUserRequest>,
  output: __S(930, __c58, 2) as any as S.Schema<UpdateUserResponse>,
  errors: [
    BadRequestError,
    ForbiddenError,
    InternalServerError,
    RateLimitError,
    ResourceNotFoundError,
    UnauthorizedError,
    ValidationError,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateUser",
  telemetry: TELEMETRY,
  span: "UpdateUser",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          userIds: __S(1008, __c63, 0),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/users/re-invite" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchReinviteUserRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          appIds: __S(1008, __c63, 0),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/users/{userId}/devices" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchResetDevicesForUserRequest" });
    case 1:
      return S.suspend(() => S.Struct({ appId: S.String })).annotate({
        identifier: "BatchDeviceSuccessResponseItem",
      });
    case 2:
      return S.Array(__S(17, __c1, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ field: S.optional(S.String), reason: S.optional(S.String), appId: S.String }),
      ).annotate({ identifier: "BatchDeviceErrorResponseItem" });
    case 4:
      return S.Array(__S(19, __c1, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          message: S.optional(S.String),
          successful: S.optional(__S(18, __c1, 2)),
          failed: S.optional(__S(20, __c1, 4)),
        }),
      ).annotate({ identifier: "BatchResetDevicesForUserResponse" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          suspend: S.Boolean.pipe(T.HttpQuery("suspend")),
          userIds: __S(1008, __c63, 0),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/users/toggleSuspend" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchToggleUserSuspendStatusRequest" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          username: S.String,
          displayName: S.optional(S.String),
          groupId: S.String,
          challenge: SensitiveString,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/bots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateBotRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          message: S.optional(S.String),
          botId: S.String,
          networkId: S.optional(S.String),
          username: S.optional(S.String),
          displayName: S.optional(S.String),
          groupId: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateBotResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/data-retention-bots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDataRetentionBotRequest" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ message: S.optional(S.String) })).annotate({
        identifier: "CreateDataRetentionBotResponse",
      });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/data-retention-bots/challenge" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateDataRetentionBotChallengeRequest" });
    case 1:
      return S.suspend(() => S.Struct({ challenge: SensitiveString })).annotate({
        identifier: "CreateDataRetentionBotChallengeResponse",
      });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkName: S.String,
          accessLevel: S.String,
          enablePremiumFreeTrial: S.optional(S.Boolean),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
          encryptionKeyArn: S.optional(S.String),
          tags: S.optional(__S(128, __c8, 0)),
        }).pipe(T.all(T.Http({ method: "POST", uri: "/networks" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateNetworkRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkId: S.optional(S.String),
          networkName: S.optional(S.String),
          encryptionKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "CreateNetworkResponse" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          lockoutThreshold: S.optional(S.Number),
          permittedNetworks: S.optional(__S(1008, __c63, 0)),
          enableGuestFederation: S.optional(S.Boolean),
          globalFederation: S.optional(S.Boolean),
          federationMode: S.optional(S.Number),
          enableRestrictedGlobalFederation: S.optional(S.Boolean),
          permittedWickrAwsNetworks: S.optional(__S(161, __c10, 1)),
          permittedWickrEnterpriseNetworks: S.optional(__S(163, __c10, 3)),
        }),
      ).annotate({ identifier: "SecurityGroupSettingsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          name: S.String,
          securityGroupSettings: __S(144, __c9, 0),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/security-groups" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateSecurityGroupRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ region: S.String, networkId: S.String })).annotate({
        identifier: "WickrAwsNetworks",
      });
    case 1:
      return S.Array(__S(160, __c10, 0));
    case 2:
      return S.suspend(() => S.Struct({ domain: S.String, networkId: S.String })).annotate({
        identifier: "PermittedWickrEnterpriseNetwork",
      });
    case 3:
      return S.Array(__S(162, __c10, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          canStart11Call: S.optional(S.Boolean),
          canVideoCall: S.optional(S.Boolean),
          forceTcpCall: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "CallingSettings" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          lowercase: S.optional(S.Number),
          minLength: S.optional(S.Number),
          numbers: S.optional(S.Number),
          symbols: S.optional(S.Number),
          uppercase: S.optional(S.Number),
        }),
      ).annotate({ identifier: "PasswordRequirements" });
    case 6:
      return S.suspend(() =>
        S.Struct({ canProcessManually: S.optional(S.Boolean), intensity: S.optional(S.Number) }),
      ).annotate({ identifier: "ShredderSettings" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          alwaysReauthenticate: S.optional(S.Boolean),
          atakPackageValues: S.optional(__S(1008, __c63, 0)),
          calling: S.optional(__S(164, __c10, 4)),
          checkForUpdates: S.optional(S.Boolean),
          enableAtak: S.optional(S.Boolean),
          enableCrashReports: S.optional(S.Boolean),
          enableFileDownload: S.optional(S.Boolean),
          enableGuestFederation: S.optional(S.Boolean),
          enableNotificationPreview: S.optional(S.Boolean),
          enableOpenAccessOption: S.optional(S.Boolean),
          enableRestrictedGlobalFederation: S.optional(S.Boolean),
          filesEnabled: S.optional(S.Boolean),
          forceDeviceLockout: S.optional(S.Number),
          forceOpenAccess: S.optional(S.Boolean),
          forceReadReceipts: S.optional(S.Boolean),
          globalFederation: S.optional(S.Boolean),
          isAtoEnabled: S.optional(S.Boolean),
          isLinkPreviewEnabled: S.optional(S.Boolean),
          locationAllowMaps: S.optional(S.Boolean),
          locationEnabled: S.optional(S.Boolean),
          maxAutoDownloadSize: S.optional(S.Number),
          maxBor: S.optional(S.Number),
          maxTtl: S.optional(S.Number),
          messageForwardingEnabled: S.optional(S.Boolean),
          passwordRequirements: S.optional(__S(165, __c10, 5)),
          presenceEnabled: S.optional(S.Boolean),
          quickResponses: S.optional(__S(1008, __c63, 0)),
          showMasterRecoveryKey: S.optional(S.Boolean),
          shredder: S.optional(__S(166, __c10, 6)),
          ssoMaxIdleMinutes: S.optional(S.Number),
          maxNonSsoSessionMinutes: S.optional(S.Number),
          federationMode: S.optional(S.Number),
          lockoutThreshold: S.optional(S.Number),
          permittedNetworks: S.optional(__S(1008, __c63, 0)),
          permittedWickrAwsNetworks: S.optional(__S(161, __c10, 1)),
          permittedWickrEnterpriseNetworks: S.optional(__S(163, __c10, 3)),
        }),
      ).annotate({ identifier: "SecurityGroupSettings" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          activeMembers: S.Number,
          botMembers: S.Number,
          activeDirectoryGuid: S.optional(S.String),
          id: S.String,
          isDefault: S.Boolean,
          name: S.String,
          modified: S.Number,
          securityGroupSettings: __S(167, __c10, 7),
        }),
      ).annotate({ identifier: "SecurityGroup" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ securityGroup: __S(168, __c10, 8) })).annotate({
        identifier: "CreateSecurityGroupResponse",
      });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          botId: S.String.pipe(T.HttpLabel("botId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/networks/{networkId}/bots/{botId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteBotRequest" });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/networks/{networkId}/data-retention-bots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteDataRetentionBotRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/networks/{networkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteNetworkRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          groupId: S.String.pipe(T.HttpLabel("groupId")),
        }).pipe(
          T.all(
            T.Http({ method: "DELETE", uri: "/networks/{networkId}/security-groups/{groupId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSecurityGroupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          message: S.optional(S.String),
          networkId: S.optional(S.String),
          groupId: S.optional(S.String),
        }),
      ).annotate({ identifier: "DeleteSecurityGroupResponse" });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          botId: S.String.pipe(T.HttpLabel("botId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/bots/{botId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBotRequest" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          botId: S.optional(S.String),
          displayName: S.optional(S.String),
          username: S.optional(S.String),
          uname: S.optional(S.String),
          pubkey: S.optional(S.String),
          status: S.optional(S.Number),
          groupId: S.optional(S.String),
          hasChallenge: S.optional(S.Boolean),
          suspended: S.optional(S.Boolean),
          lastLogin: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetBotResponse" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/bots/count" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetBotsCountRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ pending: S.Number, active: S.Number, total: S.Number }),
      ).annotate({ identifier: "GetBotsCountResponse" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/data-retention-bots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetDataRetentionBotRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          botName: S.optional(S.String),
          botExists: S.optional(S.Boolean),
          isBotActive: S.optional(S.Boolean),
          isDataRetentionBotRegistered: S.optional(S.Boolean),
          isDataRetentionServiceEnabled: S.optional(S.Boolean),
          isPubkeyMsgAcked: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "GetDataRetentionBotResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/guest-users/count" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetGuestUserHistoryCountRequest" });
    case 1:
      return S.suspend(() => S.Struct({ month: S.String, count: S.String })).annotate({
        identifier: "GuestUserHistoryCount",
      });
    case 2:
      return S.Array(__S(321, __c20, 1));
    case 3:
      return S.suspend(() => S.Struct({ history: __S(322, __c20, 2) })).annotate({
        identifier: "GetGuestUserHistoryCountResponse",
      });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkRequest" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String,
          networkName: S.String,
          accessLevel: S.String,
          awsAccountId: S.String,
          networkArn: S.String,
          standing: S.optional(S.Number),
          freeTrialExpiration: S.optional(S.String),
          migrationState: S.optional(S.Number),
          encryptionKeyArn: S.optional(S.String),
          tags: S.optional(__S(128, __c8, 0)),
        }),
      ).annotate({ identifier: "GetNetworkResponse" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/settings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetNetworkSettingsRequest" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ optionName: S.String, value: S.String, type: S.String }),
      ).annotate({ identifier: "Setting" });
    case 1:
      return S.Array(__S(384, __c24, 0));
    case 2:
      return S.suspend(() => S.Struct({ settings: __S(385, __c24, 1) })).annotate({
        identifier: "GetNetworkSettingsResponse",
      });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          clientId: S.optional(S.String).pipe(T.HttpQuery("clientId")),
          code: S.optional(S.String).pipe(T.HttpQuery("code")),
          grantType: S.optional(S.String).pipe(T.HttpQuery("grantType")),
          redirectUri: S.optional(S.String).pipe(T.HttpQuery("redirectUri")),
          url: S.optional(S.String).pipe(T.HttpQuery("url")),
          clientSecret: S.optional(SensitiveString).pipe(T.HttpQuery("clientSecret")),
          codeVerifier: S.optional(S.String).pipe(T.HttpQuery("codeVerifier")),
          certificate: S.optional(S.String).pipe(T.HttpQuery("certificate")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/oidc" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOidcInfoRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          codeVerifier: S.optional(S.String),
          codeChallenge: S.optional(S.String),
          accessToken: S.optional(S.String),
          idToken: S.optional(S.String),
          refreshToken: S.optional(S.String),
          tokenType: S.optional(S.String),
          expiresIn: S.optional(S.Number),
        }),
      ).annotate({ identifier: "OidcTokenInfo" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          openidConnectInfo: S.optional(__S(416, __c26, 0)),
          tokenInfo: S.optional(__S(401, __c25, 1)),
        }),
      ).annotate({ identifier: "GetOidcInfoResponse" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          applicationName: S.optional(S.String),
          clientId: S.optional(S.String),
          companyId: S.String,
          scopes: S.String,
          issuer: S.String,
          clientSecret: S.optional(SensitiveString),
          secret: S.optional(SensitiveString),
          redirectUrl: S.optional(S.String),
          userId: S.optional(S.String),
          customUsername: S.optional(S.String),
          caCertificate: S.optional(S.String),
          applicationId: S.optional(S.Number),
          ssoTokenBufferMinutes: S.optional(S.Number),
          extraAuthParams: S.optional(S.String),
        }),
      ).annotate({ identifier: "OidcConfigInfo" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/tdf" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetOpentdfConfigRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          clientId: S.String,
          domain: S.String,
          clientSecret: SensitiveString,
          provider: S.String,
        }),
      ).annotate({ identifier: "GetOpentdfConfigResponse" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          groupId: S.String.pipe(T.HttpLabel("groupId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/security-groups/{groupId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetSecurityGroupRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({
              method: "GET",
              uri: "/networks/{networkId}/data-retention-bots/serverless/resources",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetServerlessDataRetentionResourcesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          s3BucketName: S.optional(S.String),
          kmsKeyArn: S.optional(S.String),
          passwordRecoveryKmsKeyArn: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetServerlessDataRetentionResourcesResponse" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          startTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))).pipe(
            T.HttpQuery("startTime"),
          ),
          endTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))).pipe(
            T.HttpQuery("endTime"),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/users/{userId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetUserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          userId: S.String,
          firstName: S.optional(SensitiveString),
          lastName: S.optional(SensitiveString),
          username: S.optional(S.String),
          isAdmin: S.optional(S.Boolean),
          suspended: S.optional(S.Boolean),
          status: S.optional(S.Number),
          lastActivity: S.optional(S.Number),
          lastLogin: S.optional(S.Number),
          securityGroupIds: S.optional(__S(1008, __c63, 0)),
        }),
      ).annotate({ identifier: "GetUserResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/users/count" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetUsersCountRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          pending: S.Number,
          active: S.Number,
          rejected: S.Number,
          remaining: S.Number,
          total: S.Number,
        }),
      ).annotate({ identifier: "GetUsersCountResponse" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          username: S.optional(S.String).pipe(T.HttpQuery("username")),
          admin: S.optional(S.String).pipe(T.HttpQuery("admin")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/guest-users/blocklist" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListBlockedGuestUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          username: S.String,
          admin: S.String,
          modified: S.String,
          usernameHash: S.String,
        }),
      ).annotate({ identifier: "BlockedGuestUser" });
    case 2:
      return S.Array(__S(529, __c33, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), blocklist: __S(530, __c33, 2) }),
      ).annotate({ identifier: "ListBlockedGuestUsersResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
          displayName: S.optional(S.String).pipe(T.HttpQuery("displayName")),
          username: S.optional(S.String).pipe(T.HttpQuery("username")),
          status: S.optional(S.Number).pipe(T.HttpQuery("status")),
          groupId: S.optional(S.String).pipe(T.HttpQuery("groupId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/bots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListBotsRequest" });
    case 1:
      return S.Array(__S(272, __c17, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ bots: __S(545, __c34, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListBotsResponse" });
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          userId: S.String.pipe(T.HttpLabel("userId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/users/{userId}/devices" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListDevicesForUserRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          appId: S.optional(S.String),
          created: S.optional(S.String),
          lastLogin: S.optional(S.String),
          statusText: S.optional(S.String),
          suspend: S.optional(S.Boolean),
          type: S.optional(S.String),
        }),
      ).annotate({ identifier: "BasicDeviceObject" });
    case 2:
      return S.Array(__S(561, __c35, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), devices: __S(562, __c35, 2) }),
      ).annotate({ identifier: "ListDevicesForUserResponse" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          username: S.optional(S.String).pipe(T.HttpQuery("username")),
          billingPeriod: S.optional(S.String).pipe(T.HttpQuery("billingPeriod")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/guest-users" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListGuestUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ billingPeriod: S.String, username: S.String, usernameHash: S.String }),
      ).annotate({ identifier: "GuestUser" });
    case 2:
      return S.Array(__S(577, __c36, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), guestlist: __S(578, __c36, 2) }),
      ).annotate({ identifier: "ListGuestUsersResponse" });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
        }).pipe(T.all(T.Http({ method: "GET", uri: "/networks" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListNetworksRequest" });
    case 1:
      return S.Array(__S(352, __c22, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ networks: __S(593, __c37, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListNetworksResponse" });
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/security-groups" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSecurityGroupsRequest" });
    case 1:
      return S.Array(__S(168, __c10, 8));
    case 2:
      return S.suspend(() =>
        S.Struct({
          securityGroups: S.optional(__S(609, __c38, 1)),
          nextToken: S.optional(S.String),
        }),
      ).annotate({ identifier: "ListSecurityGroupsResponse" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          groupId: S.String.pipe(T.HttpLabel("groupId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/security-groups/{groupId}/users" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSecurityGroupUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ users: __S(977, __c61, 1), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSecurityGroupUsersResponse" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ arn: S.String.pipe(T.HttpLabel("arn")) }).pipe(
          T.all(T.Http({ method: "GET", uri: "/tags/{arn}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: S.optional(__S(128, __c8, 0)) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          nextToken: S.optional(S.String).pipe(T.HttpQuery("nextToken")),
          maxResults: S.optional(S.Number).pipe(T.HttpQuery("maxResults")),
          sortFields: S.optional(S.String).pipe(T.HttpQuery("sortFields")),
          sortDirection: S.optional(S.String).pipe(T.HttpQuery("sortDirection")),
          firstName: S.optional(SensitiveString).pipe(T.HttpQuery("firstName")),
          lastName: S.optional(SensitiveString).pipe(T.HttpQuery("lastName")),
          username: S.optional(S.String).pipe(T.HttpQuery("username")),
          status: S.optional(S.Number).pipe(T.HttpQuery("status")),
          groupId: S.optional(S.String).pipe(T.HttpQuery("groupId")),
        }).pipe(
          T.all(
            T.Http({ method: "GET", uri: "/networks/{networkId}/users" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListUsersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ nextToken: S.optional(S.String), users: S.optional(__S(977, __c61, 1)) }),
      ).annotate({ identifier: "ListUsersResponse" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          s3BucketName: S.String,
          kmsKeyArn: S.String,
          passwordRecoveryKmsKeyArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({
              method: "PUT",
              uri: "/networks/{networkId}/data-retention-bots/serverless/resources",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutServerlessDataRetentionResourcesRequest" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          companyId: S.String,
          customUsername: S.optional(S.String),
          extraAuthParams: S.optional(S.String),
          issuer: S.String,
          scopes: S.String,
          secret: S.optional(SensitiveString),
          ssoTokenBufferMinutes: S.optional(S.Number),
          userId: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/oidc/save" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterOidcConfigRequest" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          extraAuthParams: S.optional(S.String),
          issuer: S.String,
          scopes: S.String,
          certificate: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/oidc/test" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterOidcConfigTestRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          tokenEndpoint: S.optional(S.String),
          userinfoEndpoint: S.optional(S.String),
          responseTypesSupported: S.optional(__S(1008, __c63, 0)),
          scopesSupported: S.optional(__S(1008, __c63, 0)),
          issuer: S.optional(S.String),
          authorizationEndpoint: S.optional(S.String),
          endSessionEndpoint: S.optional(S.String),
          logoutEndpoint: S.optional(S.String),
          grantTypesSupported: S.optional(__S(1008, __c63, 0)),
          revocationEndpoint: S.optional(S.String),
          tokenEndpointAuthMethodsSupported: S.optional(__S(1008, __c63, 0)),
          microsoftMultiRefreshToken: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "RegisterOidcConfigTestResponse" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          clientId: S.String,
          clientSecret: SensitiveString,
          domain: S.String,
          provider: S.String,
          dryRun: S.optional(S.Boolean).pipe(T.HttpQuery("dryRun")),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/tdf" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterOpentdfConfigRequest" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/networks/{networkId}/data-retention-bots/serverless/portfolio",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "RegisterServerlessDataRetentionPortfolioRequest" });
    case 1:
      return S.suspend(() => S.Struct({ portfolioId: S.String })).annotate({
        identifier: "RegisterServerlessDataRetentionPortfolioResponse",
      });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")) }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/networks/{networkId}/data-retention-bots/device/start",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StartServerlessDataRetentionBotDeviceRequest" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          dataRetentionType: S.String,
        }).pipe(
          T.all(
            T.Http({
              method: "POST",
              uri: "/networks/{networkId}/data-retention-bots/device/stop",
            }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "StopDataRetentionBotDeviceRequest" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ arn: S.String.pipe(T.HttpLabel("arn")), tags: __S(128, __c8, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/tags/{arn}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "TagResourceResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          arn: S.String.pipe(T.HttpLabel("arn")),
          tagKeys: __S(1008, __c63, 0).pipe(T.HttpQuery("tagKeys")),
        }).pipe(
          T.all(T.Http({ method: "DELETE", uri: "/tags/{arn}" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          botId: S.String.pipe(T.HttpLabel("botId")),
          displayName: S.optional(S.String),
          groupId: S.optional(S.String),
          challenge: S.optional(SensitiveString),
          suspend: S.optional(S.Boolean),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/bots/{botId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateBotRequest" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ networkId: S.String.pipe(T.HttpLabel("networkId")), actionType: S.String }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/data-retention-bots" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateDataRetentionRequest" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          usernameHash: S.String.pipe(T.HttpLabel("usernameHash")),
          block: S.Boolean,
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/guest-users/{usernameHash}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateGuestUserRequest" });
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          networkName: S.String,
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
          encryptionKeyArn: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateNetworkRequest" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ status: S.optional(S.String) })).annotate({
        identifier: "ReadReceiptConfig",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          enabled: S.Boolean,
          header: S.optional(S.String),
          content: S.optional(S.String),
          closeButtonLabel: S.optional(S.String),
        }),
      ).annotate({ identifier: "ConsentPopupConfig" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          enableClientMetrics: S.optional(S.Boolean),
          readReceiptConfig: S.optional(__S(896, __c56, 0)),
          dataRetention: S.optional(S.Boolean),
          enableTrustedDataFormat: S.optional(S.Boolean),
          consentPopup: S.optional(__S(897, __c56, 1)),
        }),
      ).annotate({ identifier: "NetworkSettings" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          settings: __S(898, __c56, 2),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/settings" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateNetworkSettingsRequest" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          groupId: S.String.pipe(T.HttpLabel("groupId")),
          name: S.optional(S.String),
          securityGroupSettings: S.optional(__S(167, __c10, 7)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/security-groups/{groupId}" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateSecurityGroupRequest" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          firstName: S.optional(SensitiveString),
          lastName: S.optional(SensitiveString),
          username: S.optional(S.String),
          securityGroupIds: S.optional(__S(1008, __c63, 0)),
          inviteCode: S.optional(S.String),
          inviteCodeTtl: S.optional(S.Number),
          codeValidation: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "UpdateUserDetails" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          userId: S.String,
          userDetails: S.optional(__S(928, __c58, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "PATCH", uri: "/networks/{networkId}/users" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateUserRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          userId: S.String,
          networkId: S.String,
          securityGroupIds: S.optional(__S(1008, __c63, 0)),
          firstName: S.optional(SensitiveString),
          lastName: S.optional(SensitiveString),
          middleName: S.optional(S.String),
          suspended: S.Boolean,
          modified: S.optional(S.Number),
          status: S.optional(S.Number),
          inviteCode: S.optional(S.String),
          inviteExpiration: S.optional(S.Number),
          codeValidation: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "UpdateUserResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ field: S.optional(S.String), reason: S.optional(S.String) }),
      ).annotate({ identifier: "ErrorDetail" });
    case 1:
      return S.Array(__S(944, __c59, 0));
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          firstName: S.optional(SensitiveString),
          lastName: S.optional(SensitiveString),
          securityGroupIds: __S(1008, __c63, 0),
          username: S.String,
          inviteCode: S.optional(S.String),
          inviteCodeTtl: S.optional(S.Number),
          codeValidation: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "BatchCreateUserRequestItem" });
    case 1:
      return S.Array(__S(960, __c60, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          users: __S(961, __c60, 1),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/users" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchCreateUserRequest" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          message: S.optional(S.String),
          successful: S.optional(__S(977, __c61, 1)),
          failed: S.optional(__S(993, __c62, 1)),
        }),
      ).annotate({ identifier: "BatchCreateUserResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          userId: S.optional(S.String),
          firstName: S.optional(SensitiveString),
          lastName: S.optional(SensitiveString),
          username: S.optional(S.String),
          securityGroups: S.optional(__S(1008, __c63, 0)),
          isAdmin: S.optional(S.Boolean),
          suspended: S.optional(S.Boolean),
          status: S.optional(S.Number),
          otpEnabled: S.optional(S.Boolean),
          scimId: S.optional(S.String),
          type: S.optional(S.String),
          cell: S.optional(S.String),
          countryCode: S.optional(S.String),
          challengeFailures: S.optional(S.Number),
          isInviteExpired: S.optional(S.Boolean),
          isUser: S.optional(S.Boolean),
          inviteCode: S.optional(S.String),
          codeValidation: S.optional(S.Boolean),
          uname: S.optional(S.String),
        }),
      ).annotate({ identifier: "User" });
    case 1:
      return S.Array(__S(976, __c61, 0));
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ field: S.optional(S.String), reason: S.optional(S.String), userId: S.String }),
      ).annotate({ identifier: "BatchUserErrorResponseItem" });
    case 1:
      return S.Array(__S(992, __c62, 0));
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          userIds: __S(1008, __c63, 0),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/users/batch-delete" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDeleteUserRequest" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ userId: S.String })).annotate({
        identifier: "BatchUserSuccessResponseItem",
      });
    case 1:
      return S.Array(__S(1040, __c65, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          message: S.optional(S.String),
          successful: S.optional(__S(1041, __c65, 1)),
          failed: S.optional(__S(993, __c62, 1)),
        }),
      ).annotate({ identifier: "BatchDeleteUserResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          networkId: S.String.pipe(T.HttpLabel("networkId")),
          unames: __S(1008, __c63, 0),
          clientToken: S.optional(SensitiveString).pipe(
            T.HttpHeader("X-Client-Token"),
            T.IdempotencyToken(),
          ),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/networks/{networkId}/users/uname-lookup" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchLookupUserUnameRequest" });
    case 1:
      return S.suspend(() => S.Struct({ uname: S.String, username: S.String })).annotate({
        identifier: "BatchUnameSuccessResponseItem",
      });
    case 2:
      return S.Array(__S(1057, __c66, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ field: S.optional(S.String), reason: S.optional(S.String), uname: S.String }),
      ).annotate({ identifier: "BatchUnameErrorResponseItem" });
    case 4:
      return S.Array(__S(1059, __c66, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          message: S.optional(S.String),
          successful: S.optional(__S(1058, __c66, 2)),
          failed: S.optional(__S(1060, __c66, 4)),
        }),
      ).annotate({ identifier: "BatchLookupUserUnameResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
