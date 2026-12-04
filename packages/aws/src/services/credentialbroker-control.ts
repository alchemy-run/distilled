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
  sdkId: "CredentialBroker Control",
  serviceShapeName: "AWSTesseraControlPlane",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "credentialbroker" });
const ver = /*@__PURE__*/ T.ServiceVersion("2026-09-30");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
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
              `https://credentialbroker-control-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return e(
            `https://credentialbroker-control.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://credentialbroker-control.{R}.api.aws","properties":{},"headers":{}}',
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
  prefix: "CredentialBrokerControl",
  service: "CredentialBrokerControl",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "AccessDeniedReason" }),
      ),
    },
    /*@__PURE__*/ T.HttpError(403),
  ).pipe(C.withAuthError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ConflictExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(/*@__PURE__*/ T.HttpError(500), /*@__PURE__*/ T.Retryable()),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withBadRequestError) {}
export class ServiceQuotaExceededException
  extends /*@__PURE__*/ S.TaggedError<ServiceQuotaExceededException>()(
    "ServiceQuotaExceededException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      resourceId: /*@__PURE__*/ S.optional(S.String),
      resourceType: /*@__PURE__*/ S.optional(S.String),
      serviceCode: /*@__PURE__*/ S.optional(S.String),
      quotaCode: /*@__PURE__*/ S.optional(S.String),
    },
    /*@__PURE__*/ T.HttpError(402),
  ).pipe(C.withQuotaError) {}
export class ThrottlingException
  extends /*@__PURE__*/ S.TaggedError<ThrottlingException>()(
    "ThrottlingException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      retryAfterSeconds: /*@__PURE__*/ S.optional(S.Number).pipe(
        /*@__PURE__*/ T.HttpHeader("Retry-After"),
      ),
    },
    /*@__PURE__*/ T.all(
      /*@__PURE__*/ T.HttpError(429),
      /*@__PURE__*/ T.Retryable({ throttling: true }),
    ),
  ).pipe(C.withThrottlingError, C.withRetryableError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ S.String.pipe(/*@__PURE__*/ T.ErrorMessage()),
      reason: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ValidationExceptionReason",
      }),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type CredentialProviderPoolIdentifier = string;
export type ProviderName = string;
export type ClientToken = string;
export type GrantType =
  | "CLIENT_CREDENTIALS"
  | "TOKEN_EXCHANGE"
  | "JWT_AUTHORIZATION_GRANT"
  | "AUTHORIZATION_CODE"
  | (string & {});
export type AllowedGrantTypes = GrantType[];
export type ClientAuthenticationMethod =
  | "CLIENT_SECRET_BASIC"
  | "CLIENT_SECRET_POST"
  | "NONE"
  | (string & {});
export type ClientId = string;
export type ClientSecret = string | redacted.Redacted<string>;
export type SecretId = string;
export type SecretJsonKey = string;
export interface SecretReference {
  secretId: string;
  jsonKey: string;
}
export type ClientSecretInput =
  | { clientSecret: string | redacted.Redacted<string>; clientSecretReference?: undefined }
  | { clientSecret?: undefined; clientSecretReference: SecretReference };
export interface ClientAuthenticationConfigurationInput {
  clientAuthenticationMethod?: ClientAuthenticationMethod | undefined;
  clientId: string;
  clientSecret?: ClientSecretInput | undefined;
}
export interface GithubOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
}
export interface GoogleOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
}
export type UserPoolId = string;
export type CognitoRegion = string;
export type CredentialProviderArn = string;
export interface CredentialBrokerSelfSubjectTokenSource {}
export type SubjectTokenSourceConfiguration =
  | {
      iamIdentityCenter: Record<string, never>;
      credentialProvider?: undefined;
      credentialProviderSelf?: undefined;
    }
  | {
      iamIdentityCenter?: undefined;
      credentialProvider: string;
      credentialProviderSelf?: undefined;
    }
  | {
      iamIdentityCenter?: undefined;
      credentialProvider?: undefined;
      credentialProviderSelf: CredentialBrokerSelfSubjectTokenSource;
    };
export type ActorTokenContent = "NONE" | "M2M" | (string & {});
export type ScopeType = string;
export type ScopeList = string[];
export interface TokenExchangeActorConfigurationInput {
  actorTokenContent: ActorTokenContent;
  actorTokenScopes?: string[] | undefined;
}
export type TokenExchangeRequesterConfigurationInput =
  | {
      requesterClientAuthenticationConfiguration: ClientAuthenticationConfigurationInput;
      noClient?: undefined;
    }
  | { requesterClientAuthenticationConfiguration?: undefined; noClient: Record<string, never> };
export interface OnBehalfOfTokenExchangeConfigurationInput {
  subjectTokenSource: SubjectTokenSourceConfiguration;
  tokenExchangeActorConfiguration?: TokenExchangeActorConfigurationInput | undefined;
  tokenExchangeRequesterConfiguration?: TokenExchangeRequesterConfigurationInput | undefined;
}
export interface CognitoOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
  userPoolId: string;
  cognitoRegion?: string | undefined;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationInput | undefined;
}
export type TenantId = string;
export interface MicrosoftOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
  tenantId?: string | undefined;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationInput | undefined;
}
export interface AtlassianOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
}
export type OktaDomain = string;
export interface OktaOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
  oktaDomain: string;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationInput | undefined;
}
export interface SlackOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
}
export type InstanceUrl = string;
export interface SalesforceOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
  instanceUrl: string;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationInput | undefined;
}
export interface LinkedinOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
}
export type DiscoveryUrl = string;
export type AuthorizationServerUrl = string;
export interface AuthorizationServerMetadata {
  issuer: string;
  tokenEndpoint: string;
  authorizationEndpoint?: string | undefined;
}
export type OAuthDiscovery =
  | { discoveryUrl: string; authorizationServerMetadata?: undefined }
  | { discoveryUrl?: undefined; authorizationServerMetadata: AuthorizationServerMetadata };
export interface CustomOAuthConfigurationInput {
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationInput | undefined;
  oauthDiscovery: OAuthDiscovery;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationInput | undefined;
}
export type OAuthVendorConfigurationInput =
  | {
      githubConfiguration: GithubOAuthConfigurationInput;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration: GoogleOAuthConfigurationInput;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration: CognitoOAuthConfigurationInput;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration: MicrosoftOAuthConfigurationInput;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration: AtlassianOAuthConfigurationInput;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration: OktaOAuthConfigurationInput;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration: SlackOAuthConfigurationInput;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration: SalesforceOAuthConfigurationInput;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration: LinkedinOAuthConfigurationInput;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration: CustomOAuthConfigurationInput;
    };
export type SessionBindingUrl = string;
export type AllowedSessionBindingUrls = string[];
export type KmsKeyIdentifier = string;
export interface CustomerManagedEncryption {
  kmsKeyIdentifier: string;
}
export type ProviderEncryptionConfiguration =
  | { customerManaged: CustomerManagedEncryption; inheritFromPool?: undefined }
  | { customerManaged?: undefined; inheritFromPool: Record<string, never> };
export interface OAuthCredentialProviderConfigurationInput {
  allowedGrantTypes?: GrantType[] | undefined;
  vendorConfigurationInput?: OAuthVendorConfigurationInput | undefined;
  allowedSessionBindingUrls?: string[] | undefined;
  providerEncryptionConfiguration?: ProviderEncryptionConfiguration | undefined;
}
export type ApiKey = string | redacted.Redacted<string>;
export type ApiKeySecretInput =
  | { apiKey: string | redacted.Redacted<string>; apiKeySecretReference?: undefined }
  | { apiKey?: undefined; apiKeySecretReference: SecretReference };
export interface ApiKeyCredentialProviderConfigurationInput {
  apiKeySecretInput?: ApiKeySecretInput | undefined;
}
export type CredentialProviderConfigurationInput =
  | {
      oauthConfiguration: OAuthCredentialProviderConfigurationInput;
      apiKeyConfiguration?: undefined;
    }
  | {
      oauthConfiguration?: undefined;
      apiKeyConfiguration: ApiKeyCredentialProviderConfigurationInput;
    };
export type TagKey = string;
export type TagValue = string;
export type TagMap = { [key: string]: string | undefined };
export interface CreateCredentialProviderRequest {
  credentialProviderPoolIdentifier: string;
  name: string;
  clientToken?: string | undefined;
  providerConfigurationInput: CredentialProviderConfigurationInput;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type CredentialProviderId = string;
export type CredentialProviderPoolId = string;
export type ProviderType = "OAUTH" | "API_KEY" | (string & {});
export type ProviderStatus =
  | "CREATING"
  | "UPDATING"
  | "DELETING"
  | "READY"
  | "FAILED"
  | (string & {});
export type SecretArn = string;
export type ClientSecretSource = "MANAGED" | "EXTERNAL" | (string & {});
export interface ClientAuthenticationConfigurationOutput {
  clientAuthenticationMethod?: ClientAuthenticationMethod | undefined;
  clientId?: string | undefined;
  clientSecretArn?: string | undefined;
  clientSecretJsonKey?: string | undefined;
  clientSecretSource?: ClientSecretSource | undefined;
}
export interface GithubOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
}
export interface GoogleOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
}
export interface TokenExchangeActorConfigurationOutput {
  actorTokenContent: ActorTokenContent;
  actorTokenScopes?: string[] | undefined;
}
export type TokenExchangeRequesterConfigurationOutput =
  | {
      requesterClientAuthenticationConfiguration: ClientAuthenticationConfigurationOutput;
      noClient?: undefined;
    }
  | { requesterClientAuthenticationConfiguration?: undefined; noClient: Record<string, never> };
export interface OnBehalfOfTokenExchangeConfigurationOutput {
  subjectTokenSource: SubjectTokenSourceConfiguration;
  tokenExchangeActorConfiguration?: TokenExchangeActorConfigurationOutput | undefined;
  tokenExchangeRequesterConfiguration?: TokenExchangeRequesterConfigurationOutput | undefined;
}
export interface CognitoOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationOutput | undefined;
}
export interface MicrosoftOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationOutput | undefined;
}
export interface AtlassianOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
}
export interface OktaOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationOutput | undefined;
}
export interface SlackOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
}
export interface SalesforceOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationOutput | undefined;
}
export interface LinkedinOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
}
export interface CustomOAuthConfigurationOutput {
  oauthDiscovery?: OAuthDiscovery | undefined;
  clientAuthenticationConfiguration?: ClientAuthenticationConfigurationOutput | undefined;
  onBehalfOfTokenExchangeConfiguration?: OnBehalfOfTokenExchangeConfigurationOutput | undefined;
}
export type OAuthVendorConfigurationOutput =
  | {
      githubConfiguration: GithubOAuthConfigurationOutput;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration: GoogleOAuthConfigurationOutput;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration: CognitoOAuthConfigurationOutput;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration: MicrosoftOAuthConfigurationOutput;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration: AtlassianOAuthConfigurationOutput;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration: OktaOAuthConfigurationOutput;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration: SlackOAuthConfigurationOutput;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration: SalesforceOAuthConfigurationOutput;
      linkedinConfiguration?: undefined;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration: LinkedinOAuthConfigurationOutput;
      customConfiguration?: undefined;
    }
  | {
      githubConfiguration?: undefined;
      googleConfiguration?: undefined;
      cognitoConfiguration?: undefined;
      microsoftConfiguration?: undefined;
      atlassianConfiguration?: undefined;
      oktaConfiguration?: undefined;
      slackConfiguration?: undefined;
      salesforceConfiguration?: undefined;
      linkedinConfiguration?: undefined;
      customConfiguration: CustomOAuthConfigurationOutput;
    };
export type EncryptionConfiguration =
  | { customerManaged: CustomerManagedEncryption; serviceManaged?: undefined }
  | { customerManaged?: undefined; serviceManaged: Record<string, never> };
export type EncryptionSource = "INHERITED" | "PROVIDER_OVERRIDE" | (string & {});
export type IdentityCenterApplicationArn = string;
export type IdcInstanceArn = string;
export type CallbackUrl = string;
export type CallbackUrls = string[];
export interface OAuthCredentialProviderConfigurationOutput {
  allowedGrantTypes: GrantType[];
  vendorConfigurationOutput?: OAuthVendorConfigurationOutput | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  encryptionSource?: EncryptionSource | undefined;
  identityCenterApplicationArn?: string | undefined;
  idcInstanceArn?: string | undefined;
  allowedSessionBindingUrls?: string[] | undefined;
  callbackUrls?: string[] | undefined;
}
export type SecretSource = "MANAGED" | "EXTERNAL" | (string & {});
export interface ApiKeySecretOutput {
  apiKeySecretArn: string;
  apiKeySecretSource: SecretSource;
  apiKeySecretJsonKey?: string | undefined;
}
export interface ApiKeyCredentialProviderConfigurationOutput {
  apiKeySecretOutput?: ApiKeySecretOutput | undefined;
}
export type CredentialProviderConfigurationOutput =
  | {
      oauthConfiguration: OAuthCredentialProviderConfigurationOutput;
      apiKeyConfiguration?: undefined;
    }
  | {
      oauthConfiguration?: undefined;
      apiKeyConfiguration: ApiKeyCredentialProviderConfigurationOutput;
    };
export type StatusReason = string;
export interface CreateCredentialProviderResponse {
  credentialProviderArn: string;
  credentialProviderId: string;
  credentialProviderPoolId: string;
  name: string;
  providerType: ProviderType;
  status: ProviderStatus;
  providerConfiguration?: CredentialProviderConfigurationOutput | undefined;
  statusReason?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type PoolName = string;
export interface IdentityCenterConfiguration {
  idcInstanceArn: string;
}
export interface CreateCredentialProviderPoolRequest {
  name: string;
  clientToken?: string | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  identityCenterConfiguration?: IdentityCenterConfiguration | undefined;
  tags?: { [key: string]: string | undefined } | undefined;
}
export type CredentialProviderPoolArn = string;
export type Status = "CREATING" | "UPDATING" | "DELETING" | "READY" | "FAILED" | (string & {});
export interface CreateCredentialProviderPoolResponse {
  credentialProviderPoolArn: string;
  credentialProviderPoolId: string;
  name: string;
  status: Status;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  identityCenterConfiguration?: IdentityCenterConfiguration | undefined;
  identityCenterApplicationArn?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type CredentialProviderIdentifier = string;
export interface DeleteCredentialProviderRequest {
  credentialProviderPoolIdentifier: string;
  credentialProviderIdentifier: string;
}
export interface DeleteCredentialProviderResponse {
  credentialProviderArn: string;
  credentialProviderId: string;
  credentialProviderPoolId: string;
  providerType: ProviderType;
  status: ProviderStatus;
}
export interface DeleteCredentialProviderPoolRequest {
  credentialProviderPoolIdentifier: string;
}
export interface DeleteCredentialProviderPoolResponse {
  credentialProviderPoolArn: string;
  credentialProviderPoolId: string;
  status: Status;
}
export interface GetCredentialProviderRequest {
  credentialProviderPoolIdentifier: string;
  credentialProviderIdentifier: string;
}
export interface GetCredentialProviderResponse {
  credentialProviderArn: string;
  credentialProviderId: string;
  credentialProviderPoolId: string;
  name: string;
  providerType: ProviderType;
  status: ProviderStatus;
  providerConfiguration?: CredentialProviderConfigurationOutput | undefined;
  statusReason?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export interface GetCredentialProviderPoolRequest {
  credentialProviderPoolIdentifier: string;
}
export interface GetCredentialProviderPoolResponse {
  credentialProviderPoolArn: string;
  credentialProviderPoolId: string;
  name: string;
  status: Status;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  identityCenterConfiguration?: IdentityCenterConfiguration | undefined;
  identityCenterApplicationArn?: string | undefined;
  statusReason?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type NameFilter = string;
export type PaginationToken = string;
export interface ListCredentialProviderPoolsRequest {
  nameContains?: string | undefined;
  nextToken?: string | undefined;
  maxResults?: number | undefined;
}
export interface CredentialProviderPoolSummary {
  credentialProviderPoolArn: string;
  credentialProviderPoolId: string;
  name: string;
  status: Status;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type CredentialProviderPoolSummaries = CredentialProviderPoolSummary[];
export interface ListCredentialProviderPoolsResponse {
  items: CredentialProviderPoolSummary[];
  nextToken?: string | undefined;
}
export type ProviderTypeFilter = ProviderType[];
export interface ListCredentialProvidersRequest {
  credentialProviderPoolIdentifier: string;
  nameContains?: string | undefined;
  providerTypes?: ProviderType[] | undefined;
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface CredentialProviderSummary {
  credentialProviderArn: string;
  credentialProviderId: string;
  credentialProviderPoolId: string;
  name: string;
  providerType: ProviderType;
  status: ProviderStatus;
  statusReason?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type CredentialProviderSummaries = CredentialProviderSummary[];
export interface ListCredentialProvidersResponse {
  items: CredentialProviderSummary[];
  nextToken?: string | undefined;
}
export type ResourceArn = string;
export interface ListTagsForResourceRequest {
  resourceArn: string;
}
export interface ListTagsForResourceResponse {
  tags: { [key: string]: string | undefined };
}
export interface TagResourceRequest {
  resourceArn: string;
  tags: { [key: string]: string | undefined };
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  resourceArn: string;
  tagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateCredentialProviderRequest {
  credentialProviderPoolIdentifier: string;
  credentialProviderIdentifier: string;
  name?: string | undefined;
  providerConfigurationInput?: CredentialProviderConfigurationInput | undefined;
}
export interface UpdateCredentialProviderResponse {
  credentialProviderArn: string;
  credentialProviderId: string;
  credentialProviderPoolId: string;
  name: string;
  providerType: ProviderType;
  status: ProviderStatus;
  providerConfiguration?: CredentialProviderConfigurationOutput | undefined;
  statusReason?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type IdentityCenterUpdate =
  | { associate: IdentityCenterConfiguration; disassociate?: undefined }
  | { associate?: undefined; disassociate: Record<string, never> };
export interface UpdateCredentialProviderPoolRequest {
  credentialProviderPoolIdentifier: string;
  name?: string | undefined;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  identityCenterUpdate?: IdentityCenterUpdate | undefined;
}
export interface UpdateCredentialProviderPoolResponse {
  credentialProviderPoolArn: string;
  credentialProviderPoolId: string;
  name: string;
  status: Status;
  encryptionConfiguration?: EncryptionConfiguration | undefined;
  identityCenterConfiguration?: IdentityCenterConfiguration | undefined;
  identityCenterApplicationArn?: string | undefined;
  createdAt?: Date | undefined;
  updatedAt?: Date | undefined;
}
export type AccessDeniedReason =
  | "SECRET_ACCESS_DENIED"
  | "IDENTITY_CENTER_ACCESS_DENIED"
  | "KMS_KEY_ACCESS_DENIED"
  | "IDENTITY_CENTER_GRANT_MISSING"
  | "IDENTITY_CENTER_SESSION_EXPIRED"
  | "EXTERNAL_IDP_INVALID_REQUEST"
  | "EXTERNAL_IDP_INVALID_CLIENT"
  | "EXTERNAL_IDP_UNAUTHORIZED_CLIENT"
  | "EXTERNAL_IDP_INVALID_GRANT"
  | "EXTERNAL_IDP_UNSUPPORTED_GRANT_TYPE"
  | "EXTERNAL_IDP_INVALID_SCOPE"
  | "EXTERNAL_IDP_INVALID_TARGET"
  | "EXTERNAL_IDP_REQUEST_DENIED"
  | "IDENTITY_CENTER_SESSION_ACCESS_DENIED"
  | "SESSION_BINDING_IDENTITY_MISMATCH"
  | "SUBJECT_TOKEN_MISSING"
  | (string & {});
export type ConflictExceptionReason =
  | "RESOURCE_ALREADY_EXISTS"
  | "CONCURRENT_MODIFICATION"
  | "RESOURCE_STATE_CONFLICT"
  | "KEY_TRANSITION_IN_PROGRESS"
  | "SESSION_STATE_CONFLICT"
  | (string & {});
export type ValidationExceptionReason =
  | "MISSING_REQUIRED_FIELD"
  | "INVALID_FIELD_VALUE"
  | "INVALID_SECRET_REFERENCE"
  | "FIELD_COMBINATION_INVALID"
  | "UNSUPPORTED_CONFIGURATION"
  | "IMMUTABLE_FIELD_CHANGE"
  | "IDEMPOTENT_PARAMETER_MISMATCH"
  | "INVALID_IDENTITY_CENTER_INSTANCE_REFERENCE"
  | "KMS_KEY_NOT_FOUND"
  | "KMS_KEY_DISABLED"
  | "KMS_KEY_INVALID_STATE"
  | "KMS_KEY_INVALID_USAGE"
  | "INVALID_DISCOVERY_METADATA"
  | "INVALID_IDP_RESPONSE"
  | "SESSION_BINDING_URL_NOT_ALLOWED"
  | "GRANT_TYPE_NOT_ALLOWED"
  | "EXTERNAL_IDP_UNAVAILABLE"
  | (string & {});
export type CreateCredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a CredentialProvider under a parent CredentialProviderPool. The provider type is determined by which member of `providerConfigurationInput` you set: `oauthConfiguration` creates an `OAUTH` provider, `apiKeyConfiguration` an `API_KEY` provider. Set exactly one. The operation always returns 202 Accepted.
 *
 * Creation is asynchronous. The provider is returned with a transitional `status` and reaches `READY` or `FAILED` on its own; poll `GetCredentialProvider` to observe the transition.
 *
 * Credentials this provider caches are encrypted under the parent pool's encryption configuration unless the provider overrides it. Within `oauthConfiguration`, set `providerEncryptionConfiguration` to a customer managed key to use that key in place of the pool's, or to `inheritFromPool` to follow the pool. A provider cannot select service-managed encryption on its own, the only way to use the service-owned key is to inherit it from a pool configured that way. An OAuth provider's response reports which applies in `encryptionSource`, as `INHERITED` or `PROVIDER_OVERRIDE`, alongside the resolved `encryptionConfiguration`.
 *
 * **Required permissions:** in addition to permission for this operation, the service performs these actions on your behalf, each only when the request calls for it: `secretsmanager:GetSecretValue` and `secretsmanager:DescribeSecret` when the provider references a secret you own; `secretsmanager:CreateSecret` when you supply the credential value instead, so that the service stores it in a secret it creates; and `kms:CreateGrant`, `kms:DescribeKey`, `kms:GenerateDataKeyWithoutPlaintext`, `kms:ReEncryptFrom`, `kms:ReEncryptTo`, `kms:Encrypt`, and `kms:Decrypt` when a customer managed KMS key is in use.
 */
export const createCredentialProvider: API.OperationMethod<
  CreateCredentialProviderRequest & RegionInput,
  CreateCredentialProviderResponse,
  CreateCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<CreateCredentialProviderRequest>,
  output: __S(353, __c11, 1) as any as S.Schema<CreateCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCredentialProvider",
  telemetry: TELEMETRY,
  span: "CreateCredentialProvider",
}));

export type CreateCredentialProviderPoolError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Creates a CredentialProviderPool. The customer provides the pool name; the service generates the pool id and ARN.
 *
 * Creation is asynchronous. The operation returns the pool with a transitional `status`, and the pool reaches `READY` or `FAILED` on its own; poll `GetCredentialProviderPool` to observe the transition.
 *
 * The encryption configuration you set here governs every credential provider in the pool: a provider encrypts the credentials it caches under the pool's configuration unless it overrides that with a customer managed key of its own. A provider that inherits follows the pool, so setting or changing the pool's key later moves those providers onto the new key, while a provider that set its own key is unaffected.
 *
 * **Required permissions:** this operation needs additional permissions depending on how you configure the pool. If you associate an IAM Identity Center instance, you also need `sso:CreateApplication`, `sso:PutApplicationAuthenticationMethod`, `sso:PutApplicationGrant`, and `sso:PutApplicationAssignmentConfiguration`. If you encrypt with a customer managed KMS key, you also need `kms:CreateGrant` and `kms:DescribeKey` on that key.
 */
export const createCredentialProviderPool: API.OperationMethod<
  CreateCredentialProviderPoolRequest & RegionInput,
  CreateCredentialProviderPoolResponse,
  CreateCredentialProviderPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<CreateCredentialProviderPoolRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<CreateCredentialProviderPoolResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateCredentialProviderPool",
  telemetry: TELEMETRY,
  span: "CreateCredentialProviderPool",
}));

export type DeleteCredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Accepts an asynchronous request to delete a CredentialProvider of any provider type.
 *
 * The operation is idempotent. Poll `GetCredentialProvider` until it returns a resource-not-found error to observe that deletion has finished.
 *
 * **Required permissions:** in addition to permission for this operation, the service performs `secretsmanager:DeleteSecret` on your behalf, but only when the provider's credential is held in a secret the service created. A provider that references a secret you own leaves that secret untouched.
 */
export const deleteCredentialProvider: API.OperationMethod<
  DeleteCredentialProviderRequest & RegionInput,
  DeleteCredentialProviderResponse,
  DeleteCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<DeleteCredentialProviderRequest>,
  output: __S(705, __c22, 1) as any as S.Schema<DeleteCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCredentialProvider",
  telemetry: TELEMETRY,
  span: "DeleteCredentialProvider",
}));

export type DeleteCredentialProviderPoolError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a CredentialProviderPool. Deletion is asynchronous; the pool transitions to DELETING.
 *
 * The operation is idempotent. Poll `GetCredentialProviderPool` until it returns a resource-not-found error to observe that deletion has finished.
 *
 * **Required permissions:** in addition to permission for this operation, the service performs `sso:DeleteApplication` on your behalf, but only when the pool is associated with an IAM Identity Center instance.
 */
export const deleteCredentialProviderPool: API.OperationMethod<
  DeleteCredentialProviderPoolRequest & RegionInput,
  DeleteCredentialProviderPoolResponse,
  DeleteCredentialProviderPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DeleteCredentialProviderPoolRequest>,
  output: __S(1, __c0, 1) as any as S.Schema<DeleteCredentialProviderPoolResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteCredentialProviderPool",
  telemetry: TELEMETRY,
  span: "DeleteCredentialProviderPool",
}));

export type GetCredentialProviderError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a CredentialProvider of any provider type. Credential material is never returned: the response reports the Amazon Resource Name of the secret holding each credential, not its value. Nor does the response include the provider's tags; call `ListTagsForResource` for those.
 *
 * This is also the operation to poll while an asynchronous create, update, or delete settles: `status` reports the transition. Once a delete finishes the provider no longer exists, so this operation returns `ResourceNotFoundException` rather than a deleted status.
 */
export const getCredentialProvider: API.OperationMethod<
  GetCredentialProviderRequest & RegionInput,
  GetCredentialProviderResponse,
  GetCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(32, __c1, 0) as any as S.Schema<GetCredentialProviderRequest>,
  output: __S(64, __c2, 0) as any as S.Schema<GetCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCredentialProvider",
  telemetry: TELEMETRY,
  span: "GetCredentialProvider",
}));

export type GetCredentialProviderPoolError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves a CredentialProviderPool by identifier. The response does not include the pool's tags; call `ListTagsForResource` for those.
 *
 * This is also the operation to poll while an asynchronous create, update, or delete settles: `status` reports the transition. Once a delete finishes the pool no longer exists, so this operation returns `ResourceNotFoundException` rather than a deleted status.
 */
export const getCredentialProviderPool: API.OperationMethod<
  GetCredentialProviderPoolRequest & RegionInput,
  GetCredentialProviderPoolResponse,
  GetCredentialProviderPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<GetCredentialProviderPoolRequest>,
  output: __S(97, __c3, 1) as any as S.Schema<GetCredentialProviderPoolResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetCredentialProviderPool",
  telemetry: TELEMETRY,
  span: "GetCredentialProviderPool",
}));

export type ListCredentialProviderPoolsError =
  | AccessDeniedException
  | InternalServerException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the CredentialProviderPools in your account, optionally filtered by name substring. Each entry is a summary that omits the pool's encryption and IAM Identity Center configuration; call `GetCredentialProviderPool` for a single pool's full detail.
 */
export const listCredentialProviderPools: API.PaginatedOperationMethod<
  ListCredentialProviderPoolsRequest & RegionInput,
  ListCredentialProviderPoolsResponse,
  ListCredentialProviderPoolsError,
  Credentials | HttpClient.HttpClient,
  CredentialProviderPoolSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<ListCredentialProviderPoolsRequest>,
  output: __S(131, __c4, 3) as any as S.Schema<ListCredentialProviderPoolsResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCredentialProviderPools",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCredentialProviderPools",
})) as any;

export type ListCredentialProvidersError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the CredentialProviders in a pool, optionally filtered by name substring and provider type. Each entry is a summary that omits the provider's type-specific configuration; call `GetCredentialProvider` for a single provider's full detail.
 *
 * Results are returned in no particular order, and the order may change between calls. Do not rely on it.
 */
export const listCredentialProviders: API.PaginatedOperationMethod<
  ListCredentialProvidersRequest & RegionInput,
  ListCredentialProvidersResponse,
  ListCredentialProvidersError,
  Credentials | HttpClient.HttpClient,
  CredentialProviderSummary
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<ListCredentialProvidersRequest>,
  output: __S(163, __c5, 3) as any as S.Schema<ListCredentialProvidersResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListCredentialProviders",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "items",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListCredentialProviders",
})) as any;

export type ListTagsForResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Lists the tags attached to a credential provider pool or a credential provider. Returns an empty map when the resource has no tags.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(192, __c6, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(193, __c6, 1) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type TagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Adds or replaces tags on a credential provider pool or a credential provider. A key that is already present on the resource has its value overwritten; keys that are not named are left alone. Takes effect immediately.
 *
 * The operation is idempotent.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(224, __c7, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(416, __c13, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | AccessDeniedException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Removes tags from a credential provider pool or a credential provider. Keys that are not present on the resource are ignored, so removing the same keys twice succeeds. Takes effect immediately.
 *
 * The operation is idempotent.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(256, __c8, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(416, __c13, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    AccessDeniedException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateCredentialProviderError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a CredentialProvider asynchronously. Supply only the fields to change; omitted fields are left unchanged (partial update). The configuration member you set must match the provider's existing type -- an update cannot change the provider type.
 *
 * The operation is idempotent. It returns the provider with a transitional `status`; poll `GetCredentialProvider` to observe the transition.
 *
 * **Required permissions:** in addition to permission for this operation, the service performs these actions on your behalf, each only when the request calls for it: `secretsmanager:GetSecretValue` and `secretsmanager:DescribeSecret` when the provider references a secret you own; `secretsmanager:CreateSecret` and `secretsmanager:PutSecretValue` when you supply the credential value instead, so that the service stores it in a secret it creates or updates; `secretsmanager:DeleteSecret` when an update leaves a service-created secret no longer needed; and `kms:CreateGrant`, `kms:DescribeKey`, `kms:GenerateDataKeyWithoutPlaintext`, `kms:ReEncryptFrom`, `kms:ReEncryptTo`, `kms:Encrypt`, and `kms:Decrypt` when a customer managed KMS key is in use.
 */
export const updateCredentialProvider: API.OperationMethod<
  UpdateCredentialProviderRequest & RegionInput,
  UpdateCredentialProviderResponse,
  UpdateCredentialProviderError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<UpdateCredentialProviderRequest>,
  output: __S(64, __c2, 0) as any as S.Schema<UpdateCredentialProviderResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCredentialProvider",
  telemetry: TELEMETRY,
  span: "UpdateCredentialProvider",
}));

export type UpdateCredentialProviderPoolError =
  | AccessDeniedException
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ServiceQuotaExceededException
  | ThrottlingException
  | ValidationException
  | CommonErrors;
/**
 * Updates a CredentialProviderPool. Partial update, only provided fields are modified; omitted fields are left unchanged.
 *
 * The update is applied asynchronously and the operation is idempotent. The operation returns the pool with a transitional `status`; poll `GetCredentialProviderPool` to observe the transition.
 *
 * **Required permissions:** in addition to permission for this operation, the service performs these actions on your behalf, each only when the request calls for it: `sso:CreateApplication`, `sso:PutApplicationAuthenticationMethod`, `sso:PutApplicationGrant`, and `sso:PutApplicationAssignmentConfiguration` when the request associates an IAM Identity Center instance; `sso:DeleteApplication` when it disassociates one; and `kms:CreateGrant`, `kms:DescribeKey`, `kms:GenerateDataKeyWithoutPlaintext`, `kms:ReEncryptFrom`, `kms:ReEncryptTo`, `kms:Encrypt`, and `kms:Decrypt` when it sets or changes a customer managed KMS key, which re-encrypts the pool's stored credentials under that key.
 */
export const updateCredentialProviderPool: API.OperationMethod<
  UpdateCredentialProviderPoolRequest & RegionInput,
  UpdateCredentialProviderPoolResponse,
  UpdateCredentialProviderPoolError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(321, __c10, 1) as any as S.Schema<UpdateCredentialProviderPoolRequest>,
  output: __S(672, __c21, 0) as any as S.Schema<UpdateCredentialProviderPoolResponse>,
  errors: [
    AccessDeniedException,
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ServiceQuotaExceededException,
    ThrottlingException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateCredentialProviderPool",
  telemetry: TELEMETRY,
  span: "UpdateCredentialProviderPool",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ credentialProviderPoolIdentifier: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteCredentialProviderPool" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCredentialProviderPoolRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolArn: S.String,
          credentialProviderPoolId: S.String,
          status: S.String,
        }),
      ).annotate({ identifier: "DeleteCredentialProviderPoolResponse" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolIdentifier: S.String,
          credentialProviderIdentifier: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCredentialProviderRequest" });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderArn: S.String,
          credentialProviderId: S.String,
          credentialProviderPoolId: S.String,
          name: S.String,
          providerType: S.String,
          status: S.String,
          providerConfiguration: S.optional(__S(493, __c15, 13)),
          statusReason: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetCredentialProviderResponse" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ credentialProviderPoolIdentifier: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetCredentialProviderPool" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetCredentialProviderPoolRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolArn: S.String,
          credentialProviderPoolId: S.String,
          name: S.String,
          status: S.String,
          encryptionConfiguration: S.optional(__S(545, __c17, 1)),
          identityCenterConfiguration: S.optional(__S(640, __c20, 0)),
          identityCenterApplicationArn: S.optional(S.String),
          statusReason: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "GetCredentialProviderPoolResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          nameContains: S.optional(S.String),
          nextToken: S.optional(S.String),
          maxResults: S.optional(S.Number),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListCredentialProviderPools" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCredentialProviderPoolsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolArn: S.String,
          credentialProviderPoolId: S.String,
          name: S.String,
          status: S.String,
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CredentialProviderPoolSummary" });
    case 2:
      return S.Array(__S(129, __c4, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(130, __c4, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCredentialProviderPoolsResponse" });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolIdentifier: S.String,
          nameContains: S.optional(S.String),
          providerTypes: S.optional(__S(384, __c12, 0)),
          maxResults: S.optional(S.Number),
          nextToken: S.optional(S.String),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListCredentialProviders" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListCredentialProvidersRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProviderArn: S.String,
          credentialProviderId: S.String,
          credentialProviderPoolId: S.String,
          name: S.String,
          providerType: S.String,
          status: S.String,
          statusReason: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CredentialProviderSummary" });
    case 2:
      return S.Array(__S(161, __c5, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ items: __S(162, __c5, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListCredentialProvidersResponse" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListTagsForResource" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ tags: __S(576, __c18, 0) })).annotate({
        identifier: "ListTagsForResourceResponse",
      });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tags: __S(576, __c18, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/TagResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ resourceArn: S.String, tagKeys: __S(448, __c14, 0) }).pipe(
          T.all(T.Http({ method: "POST", uri: "/UntagResource" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolIdentifier: S.String,
          credentialProviderIdentifier: S.String,
          name: S.optional(S.String),
          providerConfigurationInput: S.optional(__S(528, __c16, 16)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateCredentialProviderRequest" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ associate: __S(640, __c20, 0) }),
        /*@__PURE__*/ S.Struct({ disassociate: /*@__PURE__*/ S.Struct({}) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolIdentifier: S.String,
          name: S.optional(S.String),
          encryptionConfiguration: S.optional(__S(545, __c17, 1)),
          identityCenterUpdate: S.optional(__S(320, __c10, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/UpdateCredentialProviderPool" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "UpdateCredentialProviderPoolRequest" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolIdentifier: S.String,
          name: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          providerConfigurationInput: __S(528, __c16, 16),
          tags: S.optional(__S(576, __c18, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateCredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProviderArn: S.String,
          credentialProviderId: S.String,
          credentialProviderPoolId: S.String,
          name: S.String,
          providerType: S.String,
          status: S.String,
          providerConfiguration: S.optional(__S(493, __c15, 13)),
          statusReason: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          tags: S.optional(__S(576, __c18, 0)),
        }),
      ).annotate({ identifier: "CreateCredentialProviderResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "CredentialBrokerSelfSubjectTokenSource",
      });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.Union([
        /*@__PURE__*/ S.Struct({ iamIdentityCenter: /*@__PURE__*/ S.Struct({}) }),
        /*@__PURE__*/ S.Struct({ credentialProvider: S.String }),
        /*@__PURE__*/ S.Struct({ credentialProviderSelf: __S(416, __c13, 0) }),
      ]);
    case 1:
      return S.suspend(() =>
        S.Struct({ actorTokenContent: S.String, actorTokenScopes: S.optional(__S(448, __c14, 0)) }),
      ).annotate({ identifier: "TokenExchangeActorConfigurationInput" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          issuer: S.String,
          tokenEndpoint: S.String,
          authorizationEndpoint: S.optional(S.String),
        }),
      ).annotate({ identifier: "AuthorizationServerMetadata" });
    case 3:
      return S.Union([
        /*@__PURE__*/ S.Struct({ discoveryUrl: S.String }),
        /*@__PURE__*/ S.Struct({ authorizationServerMetadata: __S(482, __c15, 2) }),
      ]);
    case 4:
      return S.suspend(() =>
        S.Struct({
          clientAuthenticationMethod: S.optional(S.String),
          clientId: S.optional(S.String),
          clientSecretArn: S.optional(S.String),
          clientSecretJsonKey: S.optional(S.String),
          clientSecretSource: S.optional(S.String),
        }),
      ).annotate({ identifier: "ClientAuthenticationConfigurationOutput" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          oauthDiscovery: S.optional(__S(483, __c15, 3)),
          clientAuthenticationConfiguration: S.optional(__S(484, __c15, 4)),
        }),
      ).annotate({ identifier: "GithubOAuthConfigurationOutput" });
    case 6:
      return S.Union([
        /*@__PURE__*/ S.Struct({ requesterClientAuthenticationConfiguration: __S(484, __c15, 4) }),
        /*@__PURE__*/ S.Struct({ noClient: /*@__PURE__*/ S.Struct({}) }),
      ]);
    case 7:
      return S.suspend(() =>
        S.Struct({
          subjectTokenSource: __S(480, __c15, 0),
          tokenExchangeActorConfiguration: S.optional(__S(481, __c15, 1)),
          tokenExchangeRequesterConfiguration: S.optional(__S(486, __c15, 6)),
        }),
      ).annotate({ identifier: "OnBehalfOfTokenExchangeConfigurationOutput" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          oauthDiscovery: S.optional(__S(483, __c15, 3)),
          clientAuthenticationConfiguration: S.optional(__S(484, __c15, 4)),
          onBehalfOfTokenExchangeConfiguration: S.optional(__S(487, __c15, 7)),
        }),
      ).annotate({ identifier: "CognitoOAuthConfigurationOutput" });
    case 9:
      return S.Union([
        /*@__PURE__*/ S.Struct({ githubConfiguration: __S(485, __c15, 5) }),
        /*@__PURE__*/ S.Struct({ googleConfiguration: __S(485, __c15, 5) }),
        /*@__PURE__*/ S.Struct({ cognitoConfiguration: __S(488, __c15, 8) }),
        /*@__PURE__*/ S.Struct({ microsoftConfiguration: __S(488, __c15, 8) }),
        /*@__PURE__*/ S.Struct({ atlassianConfiguration: __S(485, __c15, 5) }),
        /*@__PURE__*/ S.Struct({ oktaConfiguration: __S(488, __c15, 8) }),
        /*@__PURE__*/ S.Struct({ slackConfiguration: __S(485, __c15, 5) }),
        /*@__PURE__*/ S.Struct({ salesforceConfiguration: __S(488, __c15, 8) }),
        /*@__PURE__*/ S.Struct({ linkedinConfiguration: __S(485, __c15, 5) }),
        /*@__PURE__*/ S.Struct({ customConfiguration: __S(488, __c15, 8) }),
      ]);
    case 10:
      return S.suspend(() =>
        S.Struct({
          allowedGrantTypes: __S(384, __c12, 0),
          vendorConfigurationOutput: S.optional(__S(489, __c15, 9)),
          encryptionConfiguration: S.optional(__S(545, __c17, 1)),
          encryptionSource: S.optional(S.String),
          identityCenterApplicationArn: S.optional(S.String),
          idcInstanceArn: S.optional(S.String),
          allowedSessionBindingUrls: S.optional(__S(448, __c14, 0)),
          callbackUrls: S.optional(__S(448, __c14, 0)),
        }),
      ).annotate({ identifier: "OAuthCredentialProviderConfigurationOutput" });
    case 11:
      return S.suspend(() =>
        S.Struct({
          apiKeySecretArn: S.String,
          apiKeySecretSource: S.String,
          apiKeySecretJsonKey: S.optional(S.String),
        }),
      ).annotate({ identifier: "ApiKeySecretOutput" });
    case 12:
      return S.suspend(() =>
        S.Struct({ apiKeySecretOutput: S.optional(__S(491, __c15, 11)) }),
      ).annotate({ identifier: "ApiKeyCredentialProviderConfigurationOutput" });
    case 13:
      return S.Union([
        /*@__PURE__*/ S.Struct({ oauthConfiguration: __S(490, __c15, 10) }),
        /*@__PURE__*/ S.Struct({ apiKeyConfiguration: __S(492, __c15, 12) }),
      ]);
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ secretId: S.String, jsonKey: S.String })).annotate({
        identifier: "SecretReference",
      });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ clientSecret: SensitiveString }),
        /*@__PURE__*/ S.Struct({ clientSecretReference: __S(512, __c16, 0) }),
      ]);
    case 2:
      return S.suspend(() =>
        S.Struct({
          clientAuthenticationMethod: S.optional(S.String),
          clientId: S.String,
          clientSecret: S.optional(__S(513, __c16, 1)),
        }),
      ).annotate({ identifier: "ClientAuthenticationConfigurationInput" });
    case 3:
      return S.suspend(() =>
        S.Struct({ clientAuthenticationConfiguration: S.optional(__S(514, __c16, 2)) }),
      ).annotate({ identifier: "GithubOAuthConfigurationInput" });
    case 4:
      return S.Union([
        /*@__PURE__*/ S.Struct({ requesterClientAuthenticationConfiguration: __S(514, __c16, 2) }),
        /*@__PURE__*/ S.Struct({ noClient: /*@__PURE__*/ S.Struct({}) }),
      ]);
    case 5:
      return S.suspend(() =>
        S.Struct({
          subjectTokenSource: __S(480, __c15, 0),
          tokenExchangeActorConfiguration: S.optional(__S(481, __c15, 1)),
          tokenExchangeRequesterConfiguration: S.optional(__S(516, __c16, 4)),
        }),
      ).annotate({ identifier: "OnBehalfOfTokenExchangeConfigurationInput" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          clientAuthenticationConfiguration: S.optional(__S(514, __c16, 2)),
          userPoolId: S.String,
          cognitoRegion: S.optional(S.String),
          onBehalfOfTokenExchangeConfiguration: S.optional(__S(517, __c16, 5)),
        }),
      ).annotate({ identifier: "CognitoOAuthConfigurationInput" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          clientAuthenticationConfiguration: S.optional(__S(514, __c16, 2)),
          tenantId: S.optional(S.String),
          onBehalfOfTokenExchangeConfiguration: S.optional(__S(517, __c16, 5)),
        }),
      ).annotate({ identifier: "MicrosoftOAuthConfigurationInput" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          clientAuthenticationConfiguration: S.optional(__S(514, __c16, 2)),
          oktaDomain: S.String,
          onBehalfOfTokenExchangeConfiguration: S.optional(__S(517, __c16, 5)),
        }),
      ).annotate({ identifier: "OktaOAuthConfigurationInput" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          clientAuthenticationConfiguration: S.optional(__S(514, __c16, 2)),
          instanceUrl: S.String,
          onBehalfOfTokenExchangeConfiguration: S.optional(__S(517, __c16, 5)),
        }),
      ).annotate({ identifier: "SalesforceOAuthConfigurationInput" });
    case 10:
      return S.suspend(() =>
        S.Struct({
          clientAuthenticationConfiguration: S.optional(__S(514, __c16, 2)),
          oauthDiscovery: __S(483, __c15, 3),
          onBehalfOfTokenExchangeConfiguration: S.optional(__S(517, __c16, 5)),
        }),
      ).annotate({ identifier: "CustomOAuthConfigurationInput" });
    case 11:
      return S.Union([
        /*@__PURE__*/ S.Struct({ githubConfiguration: __S(515, __c16, 3) }),
        /*@__PURE__*/ S.Struct({ googleConfiguration: __S(515, __c16, 3) }),
        /*@__PURE__*/ S.Struct({ cognitoConfiguration: __S(518, __c16, 6) }),
        /*@__PURE__*/ S.Struct({ microsoftConfiguration: __S(519, __c16, 7) }),
        /*@__PURE__*/ S.Struct({ atlassianConfiguration: __S(515, __c16, 3) }),
        /*@__PURE__*/ S.Struct({ oktaConfiguration: __S(520, __c16, 8) }),
        /*@__PURE__*/ S.Struct({ slackConfiguration: __S(515, __c16, 3) }),
        /*@__PURE__*/ S.Struct({ salesforceConfiguration: __S(521, __c16, 9) }),
        /*@__PURE__*/ S.Struct({ linkedinConfiguration: __S(515, __c16, 3) }),
        /*@__PURE__*/ S.Struct({ customConfiguration: __S(522, __c16, 10) }),
      ]);
    case 12:
      return S.Union([
        /*@__PURE__*/ S.Struct({ customerManaged: __S(544, __c17, 0) }),
        /*@__PURE__*/ S.Struct({ inheritFromPool: /*@__PURE__*/ S.Struct({}) }),
      ]);
    case 13:
      return S.suspend(() =>
        S.Struct({
          allowedGrantTypes: S.optional(__S(384, __c12, 0)),
          vendorConfigurationInput: S.optional(__S(523, __c16, 11)),
          allowedSessionBindingUrls: S.optional(__S(448, __c14, 0)),
          providerEncryptionConfiguration: S.optional(__S(524, __c16, 12)),
        }),
      ).annotate({ identifier: "OAuthCredentialProviderConfigurationInput" });
    case 14:
      return S.Union([
        /*@__PURE__*/ S.Struct({ apiKey: SensitiveString }),
        /*@__PURE__*/ S.Struct({ apiKeySecretReference: __S(512, __c16, 0) }),
      ]);
    case 15:
      return S.suspend(() =>
        S.Struct({ apiKeySecretInput: S.optional(__S(526, __c16, 14)) }),
      ).annotate({ identifier: "ApiKeyCredentialProviderConfigurationInput" });
    case 16:
      return S.Union([
        /*@__PURE__*/ S.Struct({ oauthConfiguration: __S(525, __c16, 13) }),
        /*@__PURE__*/ S.Struct({ apiKeyConfiguration: __S(527, __c16, 15) }),
      ]);
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ kmsKeyIdentifier: S.String })).annotate({
        identifier: "CustomerManagedEncryption",
      });
    case 1:
      return S.Union([
        /*@__PURE__*/ S.Struct({ customerManaged: __S(544, __c17, 0) }),
        /*@__PURE__*/ S.Struct({ serviceManaged: /*@__PURE__*/ S.Struct({}) }),
      ]);
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.Record(S.String, /*@__PURE__*/ S.String.pipe(S.optional));
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          name: S.String,
          clientToken: S.optional(S.String).pipe(T.IdempotencyToken()),
          encryptionConfiguration: S.optional(__S(545, __c17, 1)),
          identityCenterConfiguration: S.optional(__S(640, __c20, 0)),
          tags: S.optional(__S(576, __c18, 0)),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/CreateCredentialProviderPool" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "CreateCredentialProviderPoolRequest" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ idcInstanceArn: S.String })).annotate({
        identifier: "IdentityCenterConfiguration",
      });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolArn: S.String,
          credentialProviderPoolId: S.String,
          name: S.String,
          status: S.String,
          encryptionConfiguration: S.optional(__S(545, __c17, 1)),
          identityCenterConfiguration: S.optional(__S(640, __c20, 0)),
          identityCenterApplicationArn: S.optional(S.String),
          createdAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          updatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "CreateCredentialProviderPoolResponse" });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          credentialProviderPoolIdentifier: S.String,
          credentialProviderIdentifier: S.String,
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteCredentialProvider" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteCredentialProviderRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          credentialProviderArn: S.String,
          credentialProviderId: S.String,
          credentialProviderPoolId: S.String,
          providerType: S.String,
          status: S.String,
        }),
      ).annotate({ identifier: "DeleteCredentialProviderResponse" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
