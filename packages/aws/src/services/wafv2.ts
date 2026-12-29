import * as API from "@distilled.cloud/core/api";
import * as S from "@distilled.cloud/core/schema-lite";
import * as __L from "@distilled.cloud/core/schema-lite";
import * as TxXray from "@distilled.cloud/core/telemetry-xray";
import type * as HttpClient from "effect/http/HttpClient";
import * as C from "../category.ts";
import type { Credentials } from "../credentials.ts";
import type { CommonErrors } from "../errors.ts";
import { AwsServiceErrors } from "../errors.ts";
import { AwsProtocol } from "../protocol.ts";
import type { RegionInput } from "../region.ts";
import { Retry } from "../retry.ts";
import * as T from "../traits.ts";
// Schema table, filled on first reach (see __S at the end).
const __s: any[] = [];
const ns = /*@__PURE__*/ T.XmlNamespace("http://waf.amazonaws.com/doc/2019-07-29/");
const svc = /*@__PURE__*/ T.AwsApiService({ sdkId: "WAFV2", serviceShapeName: "AWSWAF_20190729" });
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "wafv2" });
const ver = /*@__PURE__*/ T.ServiceVersion("2019-07-29");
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
              `https://wafv2-fips.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
            );
          }
          return err(
            "FIPS and DualStack are enabled, but this partition does not support one or both",
          );
        }
        if (UseFIPS === true) {
          if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
            return e(`https://wafv2-fips.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
          }
          return err("FIPS is enabled but this partition does not support FIPS");
        }
        if (UseDualStack === true) {
          if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
            return e(`https://wafv2.${Region}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`);
          }
          return err("DualStack is enabled but this partition does not support DualStack");
        }
        return e(`https://wafv2.${Region}.${_.getAttr(PartitionResult, "dnsSuffix")}`);
      }
    }
  }
  return err("Invalid Configuration: Missing Region");
}, '{"url":"https://wafv2.{R}.{D}","properties":{},"headers":{}}');

/** Span facts shared by every operation (com.distilled.telemetry#service). */
const TELEMETRY = {
  system: "aws-api",
  responseHeaders: [
    { header: "x-amzn-requestid", name: "aws.request_id" },
    { header: "x-amz-request-id", name: "aws.request_id" },
    { header: "x-amzn-request-id", name: "aws.request_id" },
    { header: "x-amz-id-2", name: "aws.extended_request_id" },
  ],
  prefix: "WAFV2",
  service: "WAFV2",
  templates: false,
  propagate: TxXray.propagate,
} as const;

export class WAFAssociatedItemException
  extends /*@__PURE__*/ S.TaggedError<WAFAssociatedItemException>()("WAFAssociatedItemException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class WAFConfigurationWarningException
  extends /*@__PURE__*/ S.TaggedError<WAFConfigurationWarningException>()(
    "WAFConfigurationWarningException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFDuplicateItemException
  extends /*@__PURE__*/ S.TaggedError<WAFDuplicateItemException>()("WAFDuplicateItemException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class WAFExpiredManagedRuleGroupVersionException
  extends /*@__PURE__*/ S.TaggedError<WAFExpiredManagedRuleGroupVersionException>()(
    "WAFExpiredManagedRuleGroupVersionException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFFeatureNotIncludedInPricingPlanException
  extends /*@__PURE__*/ S.TaggedError<WAFFeatureNotIncludedInPricingPlanException>()(
    "WAFFeatureNotIncludedInPricingPlanException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      DisallowedFeatures: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(1185, __c37, 1)).annotate({
          identifier: "DisallowedFeatures",
        }),
      ),
    },
  ) {}
export class WAFInternalErrorException
  extends /*@__PURE__*/ S.TaggedError<WAFInternalErrorException>()("WAFInternalErrorException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }).pipe(C.withServerError) {}
export class WAFInvalidOperationException
  extends /*@__PURE__*/ S.TaggedError<WAFInvalidOperationException>()(
    "WAFInvalidOperationException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFInvalidParameterException
  extends /*@__PURE__*/ S.TaggedError<WAFInvalidParameterException>()(
    "WAFInvalidParameterException",
    {
      message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
      Field: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => S.String).annotate({ identifier: "ParameterExceptionField" }),
      ),
      Parameter: /*@__PURE__*/ S.optional(S.String),
      Reason: /*@__PURE__*/ S.optional(S.String),
    },
  ) {}
export class WAFInvalidPermissionPolicyException
  extends /*@__PURE__*/ S.TaggedError<WAFInvalidPermissionPolicyException>()(
    "WAFInvalidPermissionPolicyException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFInvalidResourceException
  extends /*@__PURE__*/ S.TaggedError<WAFInvalidResourceException>()(
    "WAFInvalidResourceException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFLimitsExceededException
  extends /*@__PURE__*/ S.TaggedError<WAFLimitsExceededException>()("WAFLimitsExceededException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
    SourceType: /*@__PURE__*/ S.optional(S.String),
  }) {}
export class WAFLogDestinationPermissionIssueException
  extends /*@__PURE__*/ S.TaggedError<WAFLogDestinationPermissionIssueException>()(
    "WAFLogDestinationPermissionIssueException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFNonexistentItemException
  extends /*@__PURE__*/ S.TaggedError<WAFNonexistentItemException>()(
    "WAFNonexistentItemException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFOptimisticLockException
  extends /*@__PURE__*/ S.TaggedError<WAFOptimisticLockException>()("WAFOptimisticLockException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class WAFServiceLinkedRoleErrorException
  extends /*@__PURE__*/ S.TaggedError<WAFServiceLinkedRoleErrorException>()(
    "WAFServiceLinkedRoleErrorException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFSubscriptionNotFoundException
  extends /*@__PURE__*/ S.TaggedError<WAFSubscriptionNotFoundException>()(
    "WAFSubscriptionNotFoundException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFTagOperationException
  extends /*@__PURE__*/ S.TaggedError<WAFTagOperationException>()("WAFTagOperationException", {
    message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()),
  }) {}
export class WAFTagOperationInternalErrorException
  extends /*@__PURE__*/ S.TaggedError<WAFTagOperationInternalErrorException>()(
    "WAFTagOperationInternalErrorException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ).pipe(C.withServerError) {}
export class WAFUnavailableEntityException
  extends /*@__PURE__*/ S.TaggedError<WAFUnavailableEntityException>()(
    "WAFUnavailableEntityException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export class WAFUnsupportedAggregateKeyTypeException
  extends /*@__PURE__*/ S.TaggedError<WAFUnsupportedAggregateKeyTypeException>()(
    "WAFUnsupportedAggregateKeyTypeException",
    { message: /*@__PURE__*/ S.optional(S.String).pipe(/*@__PURE__*/ T.ErrorMessage()) },
  ) {}
export type ResourceArn = string;
export interface AssociateWebACLRequest {
  WebACLArn: string;
  ResourceArn: string;
}
export interface AssociateWebACLResponse {}
export type Scope = "CLOUDFRONT" | "REGIONAL" | (string & {});
export type EntityName = string;
export type RulePriority = number;
export type SearchString = Uint8Array;
export type FieldToMatchData = string;
export interface SingleHeader {
  Name: string;
}
export interface SingleQueryArgument {
  Name: string;
}
export interface AllQueryArguments {}
export interface UriPath {}
export interface QueryString {}
export type OversizeHandling = "CONTINUE" | "MATCH" | "NO_MATCH" | (string & {});
export interface Body {
  OversizeHandling?: OversizeHandling | undefined;
}
export interface Method {}
export interface All {}
export type JsonPointerPath = string;
export type JsonPointerPaths = string[];
export interface JsonMatchPattern {
  All?: All | undefined;
  IncludedPaths?: string[] | undefined;
}
export type JsonMatchScope = "ALL" | "KEY" | "VALUE" | (string & {});
export type BodyParsingFallbackBehavior =
  | "MATCH"
  | "NO_MATCH"
  | "EVALUATE_AS_STRING"
  | (string & {});
export interface JsonBody {
  MatchPattern: JsonMatchPattern;
  MatchScope: JsonMatchScope;
  InvalidFallbackBehavior?: BodyParsingFallbackBehavior | undefined;
  OversizeHandling?: OversizeHandling | undefined;
}
export type HeaderNames = string[];
export interface HeaderMatchPattern {
  All?: All | undefined;
  IncludedHeaders?: string[] | undefined;
  ExcludedHeaders?: string[] | undefined;
}
export type MapMatchScope = "ALL" | "KEY" | "VALUE" | (string & {});
export interface Headers {
  MatchPattern: HeaderMatchPattern;
  MatchScope: MapMatchScope;
  OversizeHandling: OversizeHandling;
}
export type SingleCookieName = string;
export type CookieNames = string[];
export interface CookieMatchPattern {
  All?: All | undefined;
  IncludedCookies?: string[] | undefined;
  ExcludedCookies?: string[] | undefined;
}
export interface Cookies {
  MatchPattern: CookieMatchPattern;
  MatchScope: MapMatchScope;
  OversizeHandling: OversizeHandling;
}
export interface HeaderOrder {
  OversizeHandling: OversizeHandling;
}
export type FallbackBehavior = "MATCH" | "NO_MATCH" | (string & {});
export interface JA3Fingerprint {
  FallbackBehavior: FallbackBehavior;
}
export interface JA4Fingerprint {
  FallbackBehavior: FallbackBehavior;
}
export interface UriFragment {
  FallbackBehavior?: FallbackBehavior | undefined;
}
export interface FieldToMatch {
  SingleHeader?: SingleHeader | undefined;
  SingleQueryArgument?: SingleQueryArgument | undefined;
  AllQueryArguments?: AllQueryArguments | undefined;
  UriPath?: UriPath | undefined;
  QueryString?: QueryString | undefined;
  Body?: Body | undefined;
  Method?: Method | undefined;
  JsonBody?: JsonBody | undefined;
  Headers?: Headers | undefined;
  Cookies?: Cookies | undefined;
  HeaderOrder?: HeaderOrder | undefined;
  JA3Fingerprint?: JA3Fingerprint | undefined;
  JA4Fingerprint?: JA4Fingerprint | undefined;
  UriFragment?: UriFragment | undefined;
}
export type TextTransformationPriority = number;
export type TextTransformationType =
  | "NONE"
  | "COMPRESS_WHITE_SPACE"
  | "HTML_ENTITY_DECODE"
  | "LOWERCASE"
  | "CMD_LINE"
  | "URL_DECODE"
  | "BASE64_DECODE"
  | "HEX_DECODE"
  | "MD5"
  | "REPLACE_COMMENTS"
  | "ESCAPE_SEQ_DECODE"
  | "SQL_HEX_DECODE"
  | "CSS_DECODE"
  | "JS_DECODE"
  | "NORMALIZE_PATH"
  | "NORMALIZE_PATH_WIN"
  | "REMOVE_NULLS"
  | "REPLACE_NULLS"
  | "BASE64_DECODE_EXT"
  | "URL_DECODE_UNI"
  | "UTF8_TO_UNICODE"
  | "REMOVE_WHITESPACE"
  | "TRIM"
  | "TRIM_LEFT"
  | "TRIM_RIGHT"
  | "REMOVE_COMMENTS_CHAR"
  | "UPPERCASE"
  | "CMD_LINE_WIN"
  | "CMD_LINE_UNIX"
  | "JS_DECODE_EXT"
  | "SHA256"
  | (string & {});
export interface TextTransformation {
  Priority: number;
  Type: TextTransformationType;
}
export type TextTransformations = TextTransformation[];
export type PreParseTextTransformationPriority = number;
export type PreParseTextTransformationType =
  | "NONE"
  | "URL_DECODE"
  | "URL_DECODE_UNI"
  | "COMBINE_DUPLICATE_QUERY_ARGS_BY_COMMA"
  | "REPLACE_SEMICOLONS_WITH_AMPERSANDS"
  | (string & {});
export interface PreParseTextTransformation {
  Priority: number;
  Type: PreParseTextTransformationType;
}
export type PreParseTextTransformations = PreParseTextTransformation[];
export type PositionalConstraint =
  | "EXACTLY"
  | "STARTS_WITH"
  | "ENDS_WITH"
  | "CONTAINS"
  | "CONTAINS_WORD"
  | (string & {});
export interface ByteMatchStatement {
  SearchString: Uint8Array;
  FieldToMatch: FieldToMatch;
  TextTransformations: TextTransformation[];
  PreParseTextTransformations?: PreParseTextTransformation[] | undefined;
  PositionalConstraint: PositionalConstraint;
}
export type SensitivityLevel = "LOW" | "HIGH" | (string & {});
export interface SqliMatchStatement {
  FieldToMatch: FieldToMatch;
  TextTransformations: TextTransformation[];
  PreParseTextTransformations?: PreParseTextTransformation[] | undefined;
  SensitivityLevel?: SensitivityLevel | undefined;
}
export interface XssMatchStatement {
  FieldToMatch: FieldToMatch;
  TextTransformations: TextTransformation[];
  PreParseTextTransformations?: PreParseTextTransformation[] | undefined;
}
export type ComparisonOperator = "EQ" | "NE" | "LE" | "LT" | "GE" | "GT" | (string & {});
export type Size = number;
export interface SizeConstraintStatement {
  FieldToMatch: FieldToMatch;
  ComparisonOperator: ComparisonOperator;
  Size: number;
  TextTransformations: TextTransformation[];
  PreParseTextTransformations?: PreParseTextTransformation[] | undefined;
}
export type CountryCode =
  | "AF"
  | "AX"
  | "AL"
  | "DZ"
  | "AS"
  | "AD"
  | "AO"
  | "AI"
  | "AQ"
  | "AG"
  | "AR"
  | "AM"
  | "AW"
  | "AU"
  | "AT"
  | "AZ"
  | "BS"
  | "BH"
  | "BD"
  | "BB"
  | "BY"
  | "BE"
  | "BZ"
  | "BJ"
  | "BM"
  | "BT"
  | "BO"
  | "BQ"
  | "BA"
  | "BW"
  | "BV"
  | "BR"
  | "IO"
  | "BN"
  | "BG"
  | "BF"
  | "BI"
  | "KH"
  | "CM"
  | "CA"
  | "CV"
  | "KY"
  | "CF"
  | "TD"
  | "CL"
  | "CN"
  | "CX"
  | "CC"
  | "CO"
  | "KM"
  | "CG"
  | "CD"
  | "CK"
  | "CR"
  | "CI"
  | "HR"
  | "CU"
  | "CW"
  | "CY"
  | "CZ"
  | "DK"
  | "DJ"
  | "DM"
  | "DO"
  | "EC"
  | "EG"
  | "SV"
  | "GQ"
  | "ER"
  | "EE"
  | "ET"
  | "FK"
  | "FO"
  | "FJ"
  | "FI"
  | "FR"
  | "GF"
  | "PF"
  | "TF"
  | "GA"
  | "GM"
  | "GE"
  | "DE"
  | "GH"
  | "GI"
  | "GR"
  | "GL"
  | "GD"
  | "GP"
  | "GU"
  | "GT"
  | "GG"
  | "GN"
  | "GW"
  | "GY"
  | "HT"
  | "HM"
  | "VA"
  | "HN"
  | "HK"
  | "HU"
  | "IS"
  | "IN"
  | "ID"
  | "IR"
  | "IQ"
  | "IE"
  | "IM"
  | "IL"
  | "IT"
  | "JM"
  | "JP"
  | "JE"
  | "JO"
  | "KZ"
  | "KE"
  | "KI"
  | "KP"
  | "KR"
  | "KW"
  | "KG"
  | "LA"
  | "LV"
  | "LB"
  | "LS"
  | "LR"
  | "LY"
  | "LI"
  | "LT"
  | "LU"
  | "MO"
  | "MK"
  | "MG"
  | "MW"
  | "MY"
  | "MV"
  | "ML"
  | "MT"
  | "MH"
  | "MQ"
  | "MR"
  | "MU"
  | "YT"
  | "MX"
  | "FM"
  | "MD"
  | "MC"
  | "MN"
  | "ME"
  | "MS"
  | "MA"
  | "MZ"
  | "MM"
  | "NA"
  | "NR"
  | "NP"
  | "NL"
  | "NC"
  | "NZ"
  | "NI"
  | "NE"
  | "NG"
  | "NU"
  | "NF"
  | "MP"
  | "NO"
  | "OM"
  | "PK"
  | "PW"
  | "PS"
  | "PA"
  | "PG"
  | "PY"
  | "PE"
  | "PH"
  | "PN"
  | "PL"
  | "PT"
  | "PR"
  | "QA"
  | "RE"
  | "RO"
  | "RU"
  | "RW"
  | "BL"
  | "SH"
  | "KN"
  | "LC"
  | "MF"
  | "PM"
  | "VC"
  | "WS"
  | "SM"
  | "ST"
  | "SA"
  | "SN"
  | "RS"
  | "SC"
  | "SL"
  | "SG"
  | "SX"
  | "SK"
  | "SI"
  | "SB"
  | "SO"
  | "ZA"
  | "GS"
  | "SS"
  | "ES"
  | "LK"
  | "SD"
  | "SR"
  | "SJ"
  | "SZ"
  | "SE"
  | "CH"
  | "SY"
  | "TW"
  | "TJ"
  | "TZ"
  | "TH"
  | "TL"
  | "TG"
  | "TK"
  | "TO"
  | "TT"
  | "TN"
  | "TR"
  | "TM"
  | "TC"
  | "TV"
  | "UG"
  | "UA"
  | "AE"
  | "GB"
  | "US"
  | "UM"
  | "UY"
  | "UZ"
  | "VU"
  | "VE"
  | "VN"
  | "VG"
  | "VI"
  | "WF"
  | "EH"
  | "YE"
  | "ZM"
  | "ZW"
  | "XK"
  | (string & {});
export type CountryCodes = CountryCode[];
export type ForwardedIPHeaderName = string;
export interface ForwardedIPConfig {
  HeaderName: string;
  FallbackBehavior: FallbackBehavior;
}
export interface GeoMatchStatement {
  CountryCodes?: CountryCode[] | undefined;
  ForwardedIPConfig?: ForwardedIPConfig | undefined;
}
export interface ExcludedRule {
  Name: string;
}
export type ExcludedRules = ExcludedRule[];
export type ResponseStatusCode = number;
export type CustomHTTPHeaderName = string;
export type CustomHTTPHeaderValue = string;
export interface CustomHTTPHeader {
  Name: string;
  Value: string;
}
export type CustomHTTPHeaders = CustomHTTPHeader[];
export interface CustomResponse {
  ResponseCode: number;
  CustomResponseBodyKey?: string | undefined;
  ResponseHeaders?: CustomHTTPHeader[] | undefined;
}
export interface BlockAction {
  CustomResponse?: CustomResponse | undefined;
}
export interface CustomRequestHandling {
  InsertHeaders: CustomHTTPHeader[];
}
export interface AllowAction {
  CustomRequestHandling?: CustomRequestHandling | undefined;
}
export interface CountAction {
  CustomRequestHandling?: CustomRequestHandling | undefined;
}
export interface CaptchaAction {
  CustomRequestHandling?: CustomRequestHandling | undefined;
}
export interface ChallengeAction {
  CustomRequestHandling?: CustomRequestHandling | undefined;
}
export type PriceMultiplier = string;
export interface MonetizeAction {
  PriceMultiplier?: string | undefined;
}
export interface RuleAction {
  Block?: BlockAction | undefined;
  Allow?: AllowAction | undefined;
  Count?: CountAction | undefined;
  Captcha?: CaptchaAction | undefined;
  Challenge?: ChallengeAction | undefined;
  Monetize?: MonetizeAction | undefined;
}
export interface RuleActionOverride {
  Name: string;
  ActionToUse: RuleAction;
}
export type RuleActionOverrides = RuleActionOverride[];
export interface RuleGroupReferenceStatement {
  ARN: string;
  ExcludedRules?: ExcludedRule[] | undefined;
  RuleActionOverrides?: RuleActionOverride[] | undefined;
}
export type ForwardedIPPosition = "FIRST" | "LAST" | "ANY" | (string & {});
export interface IPSetForwardedIPConfig {
  HeaderName: string;
  FallbackBehavior: FallbackBehavior;
  Position: ForwardedIPPosition;
}
export interface IPSetReferenceStatement {
  ARN: string;
  IPSetForwardedIPConfig?: IPSetForwardedIPConfig | undefined;
}
export interface RegexPatternSetReferenceStatement {
  ARN: string;
  FieldToMatch: FieldToMatch;
  TextTransformations: TextTransformation[];
  PreParseTextTransformations?: PreParseTextTransformation[] | undefined;
}
export type RateLimit = number;
export type EvaluationWindowSec = number;
export type RateBasedStatementAggregateKeyType =
  | "IP"
  | "FORWARDED_IP"
  | "CUSTOM_KEYS"
  | "CONSTANT"
  | (string & {});
export interface RateLimitHeader {
  Name: string;
  TextTransformations: TextTransformation[];
}
export interface RateLimitCookie {
  Name: string;
  TextTransformations: TextTransformation[];
}
export interface RateLimitQueryArgument {
  Name: string;
  TextTransformations: TextTransformation[];
}
export interface RateLimitQueryString {
  TextTransformations: TextTransformation[];
}
export interface RateLimitHTTPMethod {}
export interface RateLimitForwardedIP {}
export interface RateLimitIP {}
export type LabelNamespace = string;
export interface RateLimitLabelNamespace {
  Namespace: string;
}
export interface RateLimitUriPath {
  TextTransformations: TextTransformation[];
}
export interface RateLimitJA3Fingerprint {
  FallbackBehavior: FallbackBehavior;
}
export interface RateLimitJA4Fingerprint {
  FallbackBehavior: FallbackBehavior;
}
export interface RateLimitAsn {}
export interface RateBasedStatementCustomKey {
  Header?: RateLimitHeader | undefined;
  Cookie?: RateLimitCookie | undefined;
  QueryArgument?: RateLimitQueryArgument | undefined;
  QueryString?: RateLimitQueryString | undefined;
  HTTPMethod?: RateLimitHTTPMethod | undefined;
  ForwardedIP?: RateLimitForwardedIP | undefined;
  IP?: RateLimitIP | undefined;
  LabelNamespace?: RateLimitLabelNamespace | undefined;
  UriPath?: RateLimitUriPath | undefined;
  JA3Fingerprint?: RateLimitJA3Fingerprint | undefined;
  JA4Fingerprint?: RateLimitJA4Fingerprint | undefined;
  ASN?: RateLimitAsn | undefined;
}
export type RateBasedStatementCustomKeys = RateBasedStatementCustomKey[];
export interface RateBasedStatement {
  Limit: number;
  EvaluationWindowSec?: number | undefined;
  AggregateKeyType: RateBasedStatementAggregateKeyType;
  ScopeDownStatement?: Statement | undefined;
  ForwardedIPConfig?: ForwardedIPConfig | undefined;
  CustomKeys?: RateBasedStatementCustomKey[] | undefined;
}
export type Statements = Statement[];
export interface AndStatement {
  Statements: Statement[];
}
export interface OrStatement {
  Statements: Statement[];
}
export interface NotStatement {
  Statement: Statement;
}
export type VendorName = string;
export type VersionKeyString = string;
export type LoginPathString = string;
export type PayloadType = "JSON" | "FORM_ENCODED" | (string & {});
export type FieldIdentifier = string;
export interface UsernameField {
  Identifier: string;
}
export interface PasswordField {
  Identifier: string;
}
export type InspectionLevel = "COMMON" | "TARGETED" | (string & {});
export type EnableMachineLearning = boolean;
export interface AWSManagedRulesBotControlRuleSet {
  InspectionLevel: InspectionLevel;
  EnableMachineLearning?: boolean | undefined;
}
export interface RequestInspection {
  PayloadType: PayloadType;
  UsernameField: UsernameField;
  PasswordField: PasswordField;
}
export type SuccessCode = number;
export type ResponseInspectionStatusCodeSuccessCodes = number[];
export type FailureCode = number;
export type ResponseInspectionStatusCodeFailureCodes = number[];
export interface ResponseInspectionStatusCode {
  SuccessCodes: number[];
  FailureCodes: number[];
}
export type ResponseInspectionHeaderName = string;
export type SuccessValue = string;
export type ResponseInspectionHeaderSuccessValues = string[];
export type FailureValue = string;
export type ResponseInspectionHeaderFailureValues = string[];
export interface ResponseInspectionHeader {
  Name: string;
  SuccessValues: string[];
  FailureValues: string[];
}
export type ResponseInspectionBodyContainsSuccessStrings = string[];
export type ResponseInspectionBodyContainsFailureStrings = string[];
export interface ResponseInspectionBodyContains {
  SuccessStrings: string[];
  FailureStrings: string[];
}
export type ResponseInspectionJsonSuccessValues = string[];
export type ResponseInspectionJsonFailureValues = string[];
export interface ResponseInspectionJson {
  Identifier: string;
  SuccessValues: string[];
  FailureValues: string[];
}
export interface ResponseInspection {
  StatusCode?: ResponseInspectionStatusCode | undefined;
  Header?: ResponseInspectionHeader | undefined;
  BodyContains?: ResponseInspectionBodyContains | undefined;
  Json?: ResponseInspectionJson | undefined;
}
export interface AWSManagedRulesATPRuleSet {
  LoginPath: string;
  RequestInspection?: RequestInspection | undefined;
  ResponseInspection?: ResponseInspection | undefined;
  EnableRegexInPath?: boolean | undefined;
}
export type CreationPathString = string;
export type RegistrationPagePathString = string;
export interface EmailField {
  Identifier: string;
}
export interface PhoneNumberField {
  Identifier: string;
}
export type PhoneNumberFields = PhoneNumberField[];
export interface AddressField {
  Identifier: string;
}
export type AddressFields = AddressField[];
export interface RequestInspectionACFP {
  PayloadType: PayloadType;
  UsernameField?: UsernameField | undefined;
  PasswordField?: PasswordField | undefined;
  EmailField?: EmailField | undefined;
  PhoneNumberFields?: PhoneNumberField[] | undefined;
  AddressFields?: AddressField[] | undefined;
}
export interface AWSManagedRulesACFPRuleSet {
  CreationPath: string;
  RegistrationPagePath: string;
  RequestInspection: RequestInspectionACFP;
  ResponseInspection?: ResponseInspection | undefined;
  EnableRegexInPath?: boolean | undefined;
}
export type UsageOfAction = "ENABLED" | "DISABLED" | (string & {});
export type SensitivityToAct = "LOW" | "MEDIUM" | "HIGH" | (string & {});
export type RegexPatternString = string;
export interface Regex {
  RegexString?: string | undefined;
}
export type RegularExpressionList = Regex[];
export interface ClientSideAction {
  UsageOfAction: UsageOfAction;
  Sensitivity?: SensitivityToAct | undefined;
  ExemptUriRegularExpressions?: Regex[] | undefined;
}
export interface ClientSideActionConfig {
  Challenge: ClientSideAction;
}
export interface AWSManagedRulesAntiDDoSRuleSet {
  ClientSideActionConfig: ClientSideActionConfig;
  SensitivityToBlock?: SensitivityToAct | undefined;
}
export interface DisableBedrockGuardrails {}
export type IAMRoleArn = string;
export interface BedrockGuardrailsRequestOnly {
  RoleArn: string;
}
export interface BedrockGuardrailsRequestAndResponse {
  RoleArn: string;
}
export interface BedrockGuardrails {
  Disable?: DisableBedrockGuardrails | undefined;
  ProtectRequestOnly?: BedrockGuardrailsRequestOnly | undefined;
  ProtectRequestAndResponse?: BedrockGuardrailsRequestAndResponse | undefined;
}
export interface AWSManagedRulesAISecurityRuleSet {
  BedrockGuardrails: BedrockGuardrails;
}
export interface ManagedRuleGroupConfig {
  LoginPath?: string | undefined;
  PayloadType?: PayloadType | undefined;
  UsernameField?: UsernameField | undefined;
  PasswordField?: PasswordField | undefined;
  AWSManagedRulesBotControlRuleSet?: AWSManagedRulesBotControlRuleSet | undefined;
  AWSManagedRulesATPRuleSet?: AWSManagedRulesATPRuleSet | undefined;
  AWSManagedRulesACFPRuleSet?: AWSManagedRulesACFPRuleSet | undefined;
  AWSManagedRulesAntiDDoSRuleSet?: AWSManagedRulesAntiDDoSRuleSet | undefined;
  AWSManagedRulesAISecurityRuleSet?: AWSManagedRulesAISecurityRuleSet | undefined;
}
export type ManagedRuleGroupConfigs = ManagedRuleGroupConfig[];
export interface ManagedRuleGroupStatement {
  VendorName: string;
  Name: string;
  Version?: string | undefined;
  ExcludedRules?: ExcludedRule[] | undefined;
  ScopeDownStatement?: Statement | undefined;
  ManagedRuleGroupConfigs?: ManagedRuleGroupConfig[] | undefined;
  RuleActionOverrides?: RuleActionOverride[] | undefined;
}
export type LabelMatchScope = "LABEL" | "NAMESPACE" | (string & {});
export type LabelMatchKey = string;
export interface LabelMatchStatement {
  Scope: LabelMatchScope;
  Key: string;
}
export interface RegexMatchStatement {
  RegexString: string;
  FieldToMatch: FieldToMatch;
  TextTransformations: TextTransformation[];
  PreParseTextTransformations?: PreParseTextTransformation[] | undefined;
}
export type ASN = number;
export type AsnList = number[];
export interface AsnMatchStatement {
  AsnList: number[];
  ForwardedIPConfig?: ForwardedIPConfig | undefined;
}
export interface Statement {
  ByteMatchStatement?: ByteMatchStatement | undefined;
  SqliMatchStatement?: SqliMatchStatement | undefined;
  XssMatchStatement?: XssMatchStatement | undefined;
  SizeConstraintStatement?: SizeConstraintStatement | undefined;
  GeoMatchStatement?: GeoMatchStatement | undefined;
  RuleGroupReferenceStatement?: RuleGroupReferenceStatement | undefined;
  IPSetReferenceStatement?: IPSetReferenceStatement | undefined;
  RegexPatternSetReferenceStatement?: RegexPatternSetReferenceStatement | undefined;
  RateBasedStatement?: RateBasedStatement | undefined;
  AndStatement?: AndStatement | undefined;
  OrStatement?: OrStatement | undefined;
  NotStatement?: NotStatement | undefined;
  ManagedRuleGroupStatement?: ManagedRuleGroupStatement | undefined;
  LabelMatchStatement?: LabelMatchStatement | undefined;
  RegexMatchStatement?: RegexMatchStatement | undefined;
  AsnMatchStatement?: AsnMatchStatement | undefined;
}
export interface NoneAction {}
export interface OverrideAction {
  Count?: CountAction | undefined;
  None?: NoneAction | undefined;
}
export type LabelName = string;
export interface Label {
  Name: string;
}
export type Labels = Label[];
export type MetricName = string;
export interface VisibilityConfig {
  SampledRequestsEnabled: boolean;
  CloudWatchMetricsEnabled: boolean;
  MetricName: string;
}
export type TimeWindowSecond = number;
export interface ImmunityTimeProperty {
  ImmunityTime: number;
}
export interface CaptchaConfig {
  ImmunityTimeProperty?: ImmunityTimeProperty | undefined;
}
export interface ChallengeConfig {
  ImmunityTimeProperty?: ImmunityTimeProperty | undefined;
}
export interface Rule {
  Name: string;
  Priority: number;
  Statement: Statement;
  Action?: RuleAction | undefined;
  OverrideAction?: OverrideAction | undefined;
  RuleLabels?: Label[] | undefined;
  VisibilityConfig: VisibilityConfig;
  CaptchaConfig?: CaptchaConfig | undefined;
  ChallengeConfig?: ChallengeConfig | undefined;
}
export type Rules = Rule[];
export interface CheckCapacityRequest {
  Scope: Scope;
  Rules: Rule[];
}
export type ConsumedCapacity = number;
export interface CheckCapacityResponse {
  Capacity?: number | undefined;
}
export type TokenDomain = string;
export type APIKeyTokenDomains = string[];
export interface CreateAPIKeyRequest {
  Scope: Scope;
  TokenDomains: string[];
}
export type APIKey = string;
export interface CreateAPIKeyResponse {
  APIKey?: string | undefined;
}
export type EntityDescription = string;
export type IPAddressVersion = "IPV4" | "IPV6" | (string & {});
export type IPAddress = string;
export type IPAddresses = string[];
export type TagKey = string;
export type TagValue = string;
export interface Tag {
  Key: string;
  Value: string;
}
export type TagList = Tag[];
export interface CreateIPSetRequest {
  Name: string;
  Scope: Scope;
  Description?: string | undefined;
  IPAddressVersion: IPAddressVersion;
  Addresses: string[];
  Tags?: Tag[] | undefined;
}
export type EntityId = string;
export type LockToken = string;
export interface IPSetSummary {
  Name?: string | undefined;
  Id?: string | undefined;
  Description?: string | undefined;
  LockToken?: string | undefined;
  ARN?: string | undefined;
}
export interface CreateIPSetResponse {
  Summary?: IPSetSummary | undefined;
}
export interface CreateRegexPatternSetRequest {
  Name: string;
  Scope: Scope;
  Description?: string | undefined;
  RegularExpressionList: Regex[];
  Tags?: Tag[] | undefined;
}
export interface RegexPatternSetSummary {
  Name?: string | undefined;
  Id?: string | undefined;
  Description?: string | undefined;
  LockToken?: string | undefined;
  ARN?: string | undefined;
}
export interface CreateRegexPatternSetResponse {
  Summary?: RegexPatternSetSummary | undefined;
}
export type CapacityUnit = number;
export type ResponseContentType = "TEXT_PLAIN" | "TEXT_HTML" | "APPLICATION_JSON" | (string & {});
export type ResponseContent = string;
export interface CustomResponseBody {
  ContentType: ResponseContentType;
  Content: string;
}
export type CustomResponseBodies = { [key: string]: CustomResponseBody | undefined };
export type BlockchainChain = "BASE" | "SOLANA" | "BASE_SEPOLIA" | "SOLANA_DEVNET" | (string & {});
export type WalletAddress = string;
export type PriceAmount = string;
export type CryptoCurrency = "USDC" | (string & {});
export interface Price {
  Amount: string;
  Currency: CryptoCurrency;
}
export type Prices = Price[];
export interface PaymentNetwork {
  Chain: BlockchainChain;
  WalletAddress: string;
  Prices: Price[];
}
export type PaymentNetworks = PaymentNetwork[];
export interface CryptoConfig {
  PaymentNetworks: PaymentNetwork[];
}
export type ConnectedAccountArn = string;
export type ConnectedAccountChain = "BASE" | "SOLANA" | (string & {});
export type ConnectedAccountPriceAmount = string;
export interface ConnectedAccountPrice {
  Amount: string;
  Currency: CryptoCurrency;
}
export type ConnectedAccountPrices = ConnectedAccountPrice[];
export interface ConnectedAccountChainConfig {
  Chain: ConnectedAccountChain;
  Prices: ConnectedAccountPrice[];
}
export type ConnectedAccountPaymentNetworks = ConnectedAccountChainConfig[];
export interface ConnectedAccountConfig {
  ConnectedAccountArn: string;
  PaymentNetworks: ConnectedAccountChainConfig[];
}
export type ConnectedAccountConfigs = ConnectedAccountConfig[];
export type CurrencyMode = "REAL" | "TEST" | (string & {});
export interface MonetizationConfig {
  CryptoConfig?: CryptoConfig | undefined;
  ConnectedAccountConfigs?: ConnectedAccountConfig[] | undefined;
  CurrencyMode?: CurrencyMode | undefined;
}
export interface CreateRuleGroupRequest {
  Name: string;
  Scope: Scope;
  Capacity: number;
  Description?: string | undefined;
  Rules?: Rule[] | undefined;
  VisibilityConfig: VisibilityConfig;
  Tags?: Tag[] | undefined;
  CustomResponseBodies?: { [key: string]: CustomResponseBody | undefined } | undefined;
  MonetizationConfig?: MonetizationConfig | undefined;
}
export interface RuleGroupSummary {
  Name?: string | undefined;
  Id?: string | undefined;
  Description?: string | undefined;
  LockToken?: string | undefined;
  ARN?: string | undefined;
}
export interface CreateRuleGroupResponse {
  Summary?: RuleGroupSummary | undefined;
}
export interface DefaultAction {
  Block?: BlockAction | undefined;
  Allow?: AllowAction | undefined;
}
export type FieldToProtectType =
  | "SINGLE_HEADER"
  | "SINGLE_COOKIE"
  | "SINGLE_QUERY_ARGUMENT"
  | "QUERY_STRING"
  | "BODY"
  | (string & {});
export type FieldToProtectKeyName = string;
export type FieldToProtectKeys = string[];
export interface FieldToProtect {
  FieldType: FieldToProtectType;
  FieldKeys?: string[] | undefined;
}
export type DataProtectionAction = "SUBSTITUTION" | "HASH" | (string & {});
export interface DataProtection {
  Field: FieldToProtect;
  Action: DataProtectionAction;
  ExcludeRuleMatchDetails?: boolean | undefined;
  ExcludeRateBasedDetails?: boolean | undefined;
}
export type DataProtections = DataProtection[];
export interface DataProtectionConfig {
  DataProtections: DataProtection[];
}
export type TokenDomains = string[];
export type AssociatedResourceType =
  | "CLOUDFRONT"
  | "API_GATEWAY"
  | "COGNITO_USER_POOL"
  | "APP_RUNNER_SERVICE"
  | "VERIFIED_ACCESS_INSTANCE"
  | "ELB_PROXY"
  | "AGENTCORE_GATEWAY"
  | "APPLICATION_LOAD_BALANCER"
  | (string & {});
export type SizeInspectionLimit = "KB_8" | "KB_16" | "KB_32" | "KB_48" | "KB_64" | (string & {});
export interface RequestBodyAssociatedResourceTypeConfig {
  DefaultSizeInspectionLimit: SizeInspectionLimit;
}
export type RequestBody = {
  [key in AssociatedResourceType]?: RequestBodyAssociatedResourceTypeConfig | undefined;
};
export interface ChallengeJavascriptSdkInjectionConfig {}
export type ChallengeJavascriptSdkInjection = {
  [key in AssociatedResourceType]?: ChallengeJavascriptSdkInjectionConfig | undefined;
};
export interface AssociationConfig {
  RequestBody?: { [key: string]: RequestBodyAssociatedResourceTypeConfig | undefined } | undefined;
  ChallengeJavascriptSdkInjection?:
    | { [key: string]: ChallengeJavascriptSdkInjectionConfig | undefined }
    | undefined;
}
export type LowReputationMode = "ACTIVE_UNDER_DDOS" | "ALWAYS_ON" | (string & {});
export interface OnSourceDDoSProtectionConfig {
  ALBLowReputationMode: LowReputationMode;
}
export type AttributeName = string;
export type AttributeValue = string;
export type AttributeValues = string[];
export interface ApplicationAttribute {
  Name?: string | undefined;
  Values?: string[] | undefined;
}
export type ApplicationAttributes = ApplicationAttribute[];
export interface ApplicationConfig {
  Attributes?: ApplicationAttribute[] | undefined;
}
export type AnalyticsMode = "CROSS_REGION" | "DISABLED" | (string & {});
export interface AnalyticsConfig {
  Mode: AnalyticsMode;
}
export interface CreateWebACLRequest {
  Name: string;
  Scope: Scope;
  DefaultAction: DefaultAction;
  Description?: string | undefined;
  Rules?: Rule[] | undefined;
  VisibilityConfig: VisibilityConfig;
  DataProtectionConfig?: DataProtectionConfig | undefined;
  Tags?: Tag[] | undefined;
  CustomResponseBodies?: { [key: string]: CustomResponseBody | undefined } | undefined;
  CaptchaConfig?: CaptchaConfig | undefined;
  ChallengeConfig?: ChallengeConfig | undefined;
  TokenDomains?: string[] | undefined;
  AssociationConfig?: AssociationConfig | undefined;
  OnSourceDDoSProtectionConfig?: OnSourceDDoSProtectionConfig | undefined;
  ApplicationConfig?: ApplicationConfig | undefined;
  MonetizationConfig?: MonetizationConfig | undefined;
  AnalyticsConfig?: AnalyticsConfig | undefined;
}
export interface WebACLSummary {
  Name?: string | undefined;
  Id?: string | undefined;
  Description?: string | undefined;
  LockToken?: string | undefined;
  ARN?: string | undefined;
}
export interface CreateWebACLResponse {
  Summary?: WebACLSummary | undefined;
}
export interface DeleteAPIKeyRequest {
  Scope: Scope;
  APIKey: string;
}
export interface DeleteAPIKeyResponse {}
export interface DeleteFirewallManagerRuleGroupsRequest {
  WebACLArn: string;
  WebACLLockToken: string;
}
export interface DeleteFirewallManagerRuleGroupsResponse {
  NextWebACLLockToken?: string | undefined;
}
export interface DeleteIPSetRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  LockToken: string;
}
export interface DeleteIPSetResponse {}
export type LogType = "WAF_LOGS" | (string & {});
export type LogScope =
  | "CUSTOMER"
  | "SECURITY_LAKE"
  | "CLOUDWATCH_TELEMETRY_RULE_MANAGED"
  | (string & {});
export interface DeleteLoggingConfigurationRequest {
  ResourceArn: string;
  LogType?: LogType | undefined;
  LogScope?: LogScope | undefined;
}
export interface DeleteLoggingConfigurationResponse {}
export interface DeletePermissionPolicyRequest {
  ResourceArn: string;
}
export interface DeletePermissionPolicyResponse {}
export interface DeleteRegexPatternSetRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  LockToken: string;
}
export interface DeleteRegexPatternSetResponse {}
export interface DeleteRuleGroupRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  LockToken: string;
}
export interface DeleteRuleGroupResponse {}
export interface DeleteWebACLRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  LockToken: string;
}
export interface DeleteWebACLResponse {}
export interface DescribeAllManagedProductsRequest {
  Scope: Scope;
}
export type ProductId = string;
export type ProductLink = string;
export type ProductTitle = string;
export type ProductDescription = string;
export interface ManagedProductDescriptor {
  VendorName?: string | undefined;
  ManagedRuleSetName?: string | undefined;
  ProductId?: string | undefined;
  ProductLink?: string | undefined;
  ProductTitle?: string | undefined;
  ProductDescription?: string | undefined;
  SnsTopicArn?: string | undefined;
  IsVersioningSupported?: boolean | undefined;
  IsAdvancedManagedRuleSet?: boolean | undefined;
}
export type ManagedProductDescriptors = ManagedProductDescriptor[];
export interface DescribeAllManagedProductsResponse {
  ManagedProducts?: ManagedProductDescriptor[] | undefined;
}
export interface DescribeManagedProductsByVendorRequest {
  VendorName: string;
  Scope: Scope;
}
export interface DescribeManagedProductsByVendorResponse {
  ManagedProducts?: ManagedProductDescriptor[] | undefined;
}
export interface DescribeManagedRuleGroupRequest {
  VendorName: string;
  Name: string;
  Scope: Scope;
  VersionName?: string | undefined;
}
export interface RuleSummary {
  Name?: string | undefined;
  Action?: RuleAction | undefined;
}
export type RuleSummaries = RuleSummary[];
export interface LabelSummary {
  Name?: string | undefined;
}
export type LabelSummaries = LabelSummary[];
export interface DescribeManagedRuleGroupResponse {
  VersionName?: string | undefined;
  SnsTopicArn?: string | undefined;
  Capacity?: number | undefined;
  Rules?: RuleSummary[] | undefined;
  LabelNamespace?: string | undefined;
  AvailableLabels?: LabelSummary[] | undefined;
  ConsumedLabels?: LabelSummary[] | undefined;
}
export interface DisassociateWebACLRequest {
  ResourceArn: string;
}
export interface DisassociateWebACLResponse {}
export type Platform = "IOS" | "ANDROID" | (string & {});
export interface GenerateMobileSdkReleaseUrlRequest {
  Platform: Platform;
  ReleaseVersion: string;
}
export type DownloadUrl = string;
export interface GenerateMobileSdkReleaseUrlResponse {
  Url?: string | undefined;
}
export interface GetDecryptedAPIKeyRequest {
  Scope: Scope;
  APIKey: string;
}
export interface GetDecryptedAPIKeyResponse {
  TokenDomains?: string[] | undefined;
  CreationTimestamp?: Date | undefined;
}
export interface GetEventRequest {
  Scope: Scope;
  EventId: string;
  WebAclArn: string;
}
export type EventStatus =
  | "EVENT_STARTED"
  | "EVENT_IN_PROGRESS"
  | "EVENT_COMPLETED"
  | "EVENT_ENDED"
  | (string & {});
export type EventCategory = "API_SECURITY" | (string & {});
export type CategoryString = string;
export type Confidence = "LOW" | "MEDIUM" | "HIGH" | (string & {});
export type HttpMethodString = string;
export type PathPatternString = string;
export type PortNumber = number;
export type DomainString = string;
export type DomainList = string[];
export interface ApiPattern {
  Method?: string | undefined;
  PathPattern?: string | undefined;
  Port?: number | undefined;
  Domains?: string[] | undefined;
}
export type ApiPatternList = ApiPattern[];
export type EventActorValueString = string;
export interface EventActorReference {
  EventActorId?: string | undefined;
  EventActorValue?: string | undefined;
}
export type EventActorReferenceList = EventActorReference[];
export interface EventTimelineEntry {
  ChangeTime?: Date | undefined;
  Label?: string | undefined;
  Confidence?: Confidence | undefined;
  ApiPatterns?: ApiPattern[] | undefined;
}
export type EventTimelineEntryList = EventTimelineEntry[];
export interface ApiSecurityEventDetail {
  Label?: string | undefined;
  Category?: string | undefined;
  Confidence?: Confidence | undefined;
  ApiPatterns?: ApiPattern[] | undefined;
  EventActors?: EventActorReference[] | undefined;
  Timeline?: EventTimelineEntry[] | undefined;
}
export interface EventDetailSummary {
  EventId: string;
  EventStatus?: EventStatus | undefined;
  EventCategory?: EventCategory | undefined;
  StartTime?: Date | undefined;
  LastUpdatedTime?: Date | undefined;
  EndTime?: Date | undefined;
  ResourceArn?: string | undefined;
  WebAclArn?: string | undefined;
  ApiSecurityEventDetail?: ApiSecurityEventDetail | undefined;
}
export interface GetEventResponse {
  Event?: EventDetailSummary | undefined;
}
export interface GetEventActorRequest {
  Scope: Scope;
  EventActorId: string;
}
export type IpAddressString = string;
export type TlsFingerprintString = string;
export type AsnString = string;
export type AsnOrganizationString = string;
export type CountryString = string;
export type AuthFingerprintString = string;
export interface EventActorDetailSummary {
  EventActorId: string;
  ClientIp?: string | undefined;
  TlsFingerprint?: string | undefined;
  Asn?: string | undefined;
  AsnOrganization?: string | undefined;
  Country?: string | undefined;
  AuthFingerprint?: string | undefined;
  CreatedAt?: Date | undefined;
}
export interface RelatedEvent {
  EventId?: string | undefined;
  StartTime?: Date | undefined;
  Label?: string | undefined;
  Category?: string | undefined;
  Confidence?: Confidence | undefined;
  ApiPatterns?: ApiPattern[] | undefined;
}
export type RelatedEventList = RelatedEvent[];
export interface EventActorChange {
  ChangeTime?: Date | undefined;
  ClientIp?: string | undefined;
  TlsFingerprint?: string | undefined;
  Asn?: string | undefined;
  AsnOrganization?: string | undefined;
  Country?: string | undefined;
}
export type EventActorChangeList = EventActorChange[];
export interface EventActorDetail {
  Summary: EventActorDetailSummary;
  Events?: RelatedEvent[] | undefined;
  Changes?: EventActorChange[] | undefined;
}
export interface GetEventActorResponse {
  EventActor?: EventActorDetail | undefined;
}
export interface GetIPSetRequest {
  Name: string;
  Scope: Scope;
  Id: string;
}
export interface IPSet {
  Name: string;
  Id: string;
  ARN: string;
  Description?: string | undefined;
  IPAddressVersion: IPAddressVersion;
  Addresses: string[];
}
export interface GetIPSetResponse {
  IPSet?: IPSet | undefined;
  LockToken?: string | undefined;
}
export interface GetLoggingConfigurationRequest {
  ResourceArn: string;
  LogType?: LogType | undefined;
  LogScope?: LogScope | undefined;
}
export type LogDestinationConfigs = string[];
export type RedactedFields = FieldToMatch[];
export type FilterBehavior = "KEEP" | "DROP" | (string & {});
export type FilterRequirement = "MEETS_ALL" | "MEETS_ANY" | (string & {});
export type ActionValue =
  | "ALLOW"
  | "BLOCK"
  | "COUNT"
  | "CAPTCHA"
  | "CHALLENGE"
  | "MONETIZE"
  | "EXCLUDED_AS_COUNT"
  | (string & {});
export interface ActionCondition {
  Action: ActionValue;
}
export interface LabelNameCondition {
  LabelName: string;
}
export interface Condition {
  ActionCondition?: ActionCondition | undefined;
  LabelNameCondition?: LabelNameCondition | undefined;
}
export type Conditions = Condition[];
export interface Filter {
  Behavior: FilterBehavior;
  Requirement: FilterRequirement;
  Conditions: Condition[];
}
export type Filters = Filter[];
export interface LoggingFilter {
  Filters: Filter[];
  DefaultBehavior: FilterBehavior;
}
export interface LoggingConfiguration {
  ResourceArn: string;
  LogDestinationConfigs: string[];
  RedactedFields?: FieldToMatch[] | undefined;
  ManagedByFirewallManager?: boolean | undefined;
  LoggingFilter?: LoggingFilter | undefined;
  LogType?: LogType | undefined;
  LogScope?: LogScope | undefined;
}
export interface GetLoggingConfigurationResponse {
  LoggingConfiguration?: LoggingConfiguration | undefined;
}
export interface GetManagedRuleSetRequest {
  Name: string;
  Scope: Scope;
  Id: string;
}
export type TimeWindowDay = number;
export interface ManagedRuleSetVersion {
  AssociatedRuleGroupArn?: string | undefined;
  Capacity?: number | undefined;
  ForecastedLifetime?: number | undefined;
  PublishTimestamp?: Date | undefined;
  LastUpdateTimestamp?: Date | undefined;
  ExpiryTimestamp?: Date | undefined;
}
export type PublishedVersions = { [key: string]: ManagedRuleSetVersion | undefined };
export interface ManagedRuleSet {
  Name: string;
  Id: string;
  ARN: string;
  Description?: string | undefined;
  PublishedVersions?: { [key: string]: ManagedRuleSetVersion | undefined } | undefined;
  RecommendedVersion?: string | undefined;
  LabelNamespace?: string | undefined;
}
export interface GetManagedRuleSetResponse {
  ManagedRuleSet?: ManagedRuleSet | undefined;
  LockToken?: string | undefined;
}
export interface GetMobileSdkReleaseRequest {
  Platform: Platform;
  ReleaseVersion: string;
}
export type ReleaseNotes = string;
export interface MobileSdkRelease {
  ReleaseVersion?: string | undefined;
  Timestamp?: Date | undefined;
  ReleaseNotes?: string | undefined;
  Tags?: Tag[] | undefined;
}
export interface GetMobileSdkReleaseResponse {
  MobileSdkRelease?: MobileSdkRelease | undefined;
}
export interface GetPermissionPolicyRequest {
  ResourceArn: string;
}
export type PolicyString = string;
export interface GetPermissionPolicyResponse {
  Policy?: string | undefined;
}
export interface GetRateBasedStatementManagedKeysRequest {
  Scope: Scope;
  WebACLName: string;
  WebACLId: string;
  RuleGroupRuleName?: string | undefined;
  RuleName: string;
}
export interface RateBasedStatementManagedKeysIPSet {
  IPAddressVersion?: IPAddressVersion | undefined;
  Addresses?: string[] | undefined;
}
export interface GetRateBasedStatementManagedKeysResponse {
  ManagedKeysIPV4?: RateBasedStatementManagedKeysIPSet | undefined;
  ManagedKeysIPV6?: RateBasedStatementManagedKeysIPSet | undefined;
}
export interface GetRegexPatternSetRequest {
  Name: string;
  Scope: Scope;
  Id: string;
}
export interface RegexPatternSet {
  Name?: string | undefined;
  Id?: string | undefined;
  ARN?: string | undefined;
  Description?: string | undefined;
  RegularExpressionList?: Regex[] | undefined;
}
export interface GetRegexPatternSetResponse {
  RegexPatternSet?: RegexPatternSet | undefined;
  LockToken?: string | undefined;
}
export type RankingStatisticType =
  | "TOP_SOURCES_BY_REVENUE"
  | "TOP_PATHS_BY_REVENUE"
  | (string & {});
export interface TimeWindow {
  StartTime: Date;
  EndTime: Date;
}
export type Currency = "USDC" | (string & {});
export type GroupByType =
  | "NAME"
  | "CATEGORY"
  | "INTENT"
  | "ORGANIZATION"
  | "WEBACL"
  | (string & {});
export type MonetizationFilterName = string;
export type MonetizationFilterValue = string;
export type MonetizationFilterValueList = string[];
export interface MonetizationFilter {
  Name: string;
  Values: string[];
}
export type MonetizationFilterList = MonetizationFilter[];
export type NextMarker = string;
export type PathStatisticsLimit = number;
export type RankingSortBy = "REVENUE" | "PERCENTAGE" | "NAME" | (string & {});
export type SortOrder = "ASC" | "DESC" | (string & {});
export interface GetRevenueStatisticsRequest {
  StatisticType: RankingStatisticType;
  TimeWindow: TimeWindow;
  Scope: Scope;
  Currency: Currency;
  GroupBy?: GroupByType | undefined;
  Filters?: MonetizationFilter[] | undefined;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
  SortBy?: RankingSortBy | undefined;
  SortOrder?: SortOrder | undefined;
}
export type FilterString = string;
export type PercentageValue = number;
export type MonetizationAmountValue = string;
export type RequestCount = number;
export type VerifiedStatus = boolean;
export interface SourceStatistics {
  SourceName: string;
  Percentage: number;
  Amount: string;
  RequestCount: number;
  SourceCategory?: string | undefined;
  Intent?: string | undefined;
  Organization?: string | undefined;
  Verified?: boolean | undefined;
  GroupByValue?: string | undefined;
}
export type SourceStatisticsList = SourceStatistics[];
export type PathString = string;
export interface RevenuePathStatistics {
  Path: string;
  Percentage: number;
  Amount: string;
  RequestCount: number;
}
export type RevenuePathStatisticsList = RevenuePathStatistics[];
export interface GetRevenueStatisticsResponse {
  SourceStatistics?: SourceStatistics[] | undefined;
  RevenuePathStatistics?: RevenuePathStatistics[] | undefined;
  NextMarker?: string | undefined;
}
export interface GetRevenueStatisticsSummaryRequest {
  TimeWindow: TimeWindow;
  Scope: Scope;
  Currency: Currency;
  Filters?: MonetizationFilter[] | undefined;
}
export interface RevenueBreakdown {
  TotalAmount?: string | undefined;
  VerifiedAmount?: string | undefined;
  UnverifiedAmount?: string | undefined;
  Currency?: Currency | undefined;
  TotalSettled?: number | undefined;
  TotalMonetizeServed?: number | undefined;
}
export interface GetRevenueStatisticsSummaryResponse {
  RevenueBreakdown?: RevenueBreakdown | undefined;
}
export type TimeSeriesStatisticType = "DATE_HISTOGRAM" | "PAYMENT_TRAFFIC" | (string & {});
export type IntervalType = "MINUTELY" | "FIVE_MINUTELY" | "HOURLY" | "DAILY" | (string & {});
export type MaxDataPoints = number;
export interface GetRevenueStatisticsTimeSeriesRequest {
  StatisticType: TimeSeriesStatisticType;
  TimeWindow: TimeWindow;
  Scope: Scope;
  Interval: IntervalType;
  Currency: Currency;
  GroupBy?: GroupByType | undefined;
  Filters?: MonetizationFilter[] | undefined;
  Limit?: number | undefined;
  NextMarker?: string | undefined;
}
export interface DataPointEntry {
  Date?: Date | undefined;
  MonetizeServedCount?: number | undefined;
  SettledCount?: number | undefined;
  TotalAmount?: string | undefined;
  Category?: string | undefined;
  Intent?: string | undefined;
  GroupByValue?: string | undefined;
}
export type DataPointsList = DataPointEntry[];
export interface GetRevenueStatisticsTimeSeriesResponse {
  DataPoints?: DataPointEntry[] | undefined;
  NextMarker?: string | undefined;
}
export interface GetRuleGroupRequest {
  Name?: string | undefined;
  Scope?: Scope | undefined;
  Id?: string | undefined;
  ARN?: string | undefined;
}
export interface RuleGroup {
  Name: string;
  Id: string;
  Capacity: number;
  ARN: string;
  Description?: string | undefined;
  Rules?: Rule[] | undefined;
  VisibilityConfig: VisibilityConfig;
  LabelNamespace?: string | undefined;
  CustomResponseBodies?: { [key: string]: CustomResponseBody | undefined } | undefined;
  AvailableLabels?: LabelSummary[] | undefined;
  ConsumedLabels?: LabelSummary[] | undefined;
  MonetizationConfig?: MonetizationConfig | undefined;
}
export interface GetRuleGroupResponse {
  RuleGroup?: RuleGroup | undefined;
  LockToken?: string | undefined;
}
export type ListMaxItems = number;
export interface GetSampledRequestsRequest {
  WebAclArn: string;
  RuleMetricName: string;
  Scope: Scope;
  TimeWindow: TimeWindow;
  MaxItems: number;
}
export type IPString = string;
export type Country = string;
export type URIString = string;
export type HTTPMethod = string;
export type HTTPVersion = string;
export type HeaderName = string;
export type HeaderValue = string;
export interface HTTPHeader {
  Name?: string | undefined;
  Value?: string | undefined;
}
export type HTTPHeaders = HTTPHeader[];
export interface HTTPRequest {
  ClientIP?: string | undefined;
  Country?: string | undefined;
  URI?: string | undefined;
  Method?: string | undefined;
  HTTPVersion?: string | undefined;
  Headers?: HTTPHeader[] | undefined;
}
export type SampleWeight = number;
export type Action = string;
export type ResponseCode = number;
export type SolveTimestamp = number;
export type FailureReason =
  | "TOKEN_MISSING"
  | "TOKEN_EXPIRED"
  | "TOKEN_INVALID"
  | "TOKEN_DOMAIN_MISMATCH"
  | (string & {});
export interface CaptchaResponse {
  ResponseCode?: number | undefined;
  SolveTimestamp?: number | undefined;
  FailureReason?: FailureReason | undefined;
}
export interface ChallengeResponse {
  ResponseCode?: number | undefined;
  SolveTimestamp?: number | undefined;
  FailureReason?: FailureReason | undefined;
}
export interface SampledHTTPRequest {
  Request: HTTPRequest;
  Weight: number;
  Timestamp?: Date | undefined;
  Action?: string | undefined;
  RuleNameWithinRuleGroup?: string | undefined;
  RequestHeadersInserted?: HTTPHeader[] | undefined;
  ResponseCodeSent?: number | undefined;
  Labels?: Label[] | undefined;
  CaptchaResponse?: CaptchaResponse | undefined;
  ChallengeResponse?: ChallengeResponse | undefined;
  OverriddenAction?: string | undefined;
}
export type SampledHTTPRequests = SampledHTTPRequest[];
export type PopulationSize = number;
export interface GetSampledRequestsResponse {
  SampledRequests?: SampledHTTPRequest[] | undefined;
  PopulationSize?: number | undefined;
  TimeWindow?: TimeWindow | undefined;
}
export type UriPathPrefixString = string;
export type NumberOfTopTrafficBotsPerPath = number;
export interface GetTopPathStatisticsByTrafficRequest {
  WebAclArn: string;
  Scope: Scope;
  UriPathPrefix?: string | undefined;
  TimeWindow: TimeWindow;
  BotCategory?: string | undefined;
  BotOrganization?: string | undefined;
  BotName?: string | undefined;
  Limit: number;
  NumberOfTopTrafficBotsPerPath: number;
  NextMarker?: string | undefined;
}
export interface FilterSource {
  BotCategory?: string | undefined;
  BotOrganization?: string | undefined;
  BotName?: string | undefined;
}
export interface BotStatistics {
  BotName: string;
  RequestCount: number;
  Percentage: number;
}
export type BotStatisticsList = BotStatistics[];
export interface PathStatistics {
  Source?: FilterSource | undefined;
  Path: string;
  RequestCount: number;
  Percentage: number;
  TopBots?: BotStatistics[] | undefined;
}
export type PathStatisticsList = PathStatistics[];
export interface GetTopPathStatisticsByTrafficResponse {
  PathStatistics: PathStatistics[];
  TotalRequestCount: number;
  NextMarker?: string | undefined;
  TopCategories?: PathStatistics[] | undefined;
}
export interface GetWebACLRequest {
  Name?: string | undefined;
  Scope?: Scope | undefined;
  Id?: string | undefined;
  ARN?: string | undefined;
}
export interface FirewallManagerStatement {
  ManagedRuleGroupStatement?: ManagedRuleGroupStatement | undefined;
  RuleGroupReferenceStatement?: RuleGroupReferenceStatement | undefined;
}
export interface FirewallManagerRuleGroup {
  Name: string;
  Priority: number;
  FirewallManagerStatement: FirewallManagerStatement;
  OverrideAction: OverrideAction;
  VisibilityConfig: VisibilityConfig;
}
export type FirewallManagerRuleGroups = FirewallManagerRuleGroup[];
export interface WebACL {
  Name: string;
  Id: string;
  ARN: string;
  DefaultAction: DefaultAction;
  Description?: string | undefined;
  Rules?: Rule[] | undefined;
  VisibilityConfig: VisibilityConfig;
  DataProtectionConfig?: DataProtectionConfig | undefined;
  Capacity?: number | undefined;
  PreProcessFirewallManagerRuleGroups?: FirewallManagerRuleGroup[] | undefined;
  PostProcessFirewallManagerRuleGroups?: FirewallManagerRuleGroup[] | undefined;
  ManagedByFirewallManager?: boolean | undefined;
  LabelNamespace?: string | undefined;
  CustomResponseBodies?: { [key: string]: CustomResponseBody | undefined } | undefined;
  CaptchaConfig?: CaptchaConfig | undefined;
  ChallengeConfig?: ChallengeConfig | undefined;
  TokenDomains?: string[] | undefined;
  AssociationConfig?: AssociationConfig | undefined;
  RetrofittedByFirewallManager?: boolean | undefined;
  OnSourceDDoSProtectionConfig?: OnSourceDDoSProtectionConfig | undefined;
  ApplicationConfig?: ApplicationConfig | undefined;
  MonetizationConfig?: MonetizationConfig | undefined;
  AnalyticsConfig?: AnalyticsConfig | undefined;
}
export type OutputUrl = string;
export interface GetWebACLResponse {
  WebACL?: WebACL | undefined;
  LockToken?: string | undefined;
  ApplicationIntegrationURL?: string | undefined;
}
export interface GetWebACLForResourceRequest {
  ResourceArn: string;
}
export interface GetWebACLForResourceResponse {
  WebACL?: WebACL | undefined;
}
export type PaginationLimit = number;
export interface ListAPIKeysRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export type APIKeyVersion = number;
export interface APIKeySummary {
  TokenDomains?: string[] | undefined;
  APIKey?: string | undefined;
  CreationTimestamp?: Date | undefined;
  Version?: number | undefined;
}
export type APIKeySummaries = APIKeySummary[];
export interface ListAPIKeysResponse {
  NextMarker?: string | undefined;
  APIKeySummaries?: APIKeySummary[] | undefined;
  ApplicationIntegrationURL?: string | undefined;
}
export interface ListAvailableManagedRuleGroupsRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export interface ManagedRuleGroupSummary {
  VendorName?: string | undefined;
  Name?: string | undefined;
  VersioningSupported?: boolean | undefined;
  Description?: string | undefined;
}
export type ManagedRuleGroupSummaries = ManagedRuleGroupSummary[];
export interface ListAvailableManagedRuleGroupsResponse {
  NextMarker?: string | undefined;
  ManagedRuleGroups?: ManagedRuleGroupSummary[] | undefined;
}
export interface ListAvailableManagedRuleGroupVersionsRequest {
  VendorName: string;
  Name: string;
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export interface ManagedRuleGroupVersion {
  Name?: string | undefined;
  LastUpdateTimestamp?: Date | undefined;
}
export type ManagedRuleGroupVersions = ManagedRuleGroupVersion[];
export interface ListAvailableManagedRuleGroupVersionsResponse {
  NextMarker?: string | undefined;
  Versions?: ManagedRuleGroupVersion[] | undefined;
  CurrentDefaultVersion?: string | undefined;
}
export type EventActorSortBy = "EVENT_COUNT" | (string & {});
export type EventNextMarker = string;
export interface ListEventActorsRequest {
  Scope: Scope;
  TimeWindow: TimeWindow;
  SortBy?: EventActorSortBy | undefined;
  Limit?: number | undefined;
  NextMarker?: string | undefined;
}
export type CountedValue = number;
export interface EventActorSummary {
  EventActorId: string;
  ClientIp?: string | undefined;
  TlsFingerprint?: string | undefined;
  Asn?: string | undefined;
  AsnOrganization?: string | undefined;
  Country?: string | undefined;
  AuthFingerprint?: string | undefined;
  CreatedAt?: Date | undefined;
  EventCount?: number | undefined;
}
export type EventActorSummaryList = EventActorSummary[];
export interface ListEventActorsResponse {
  EventActors: EventActorSummary[];
  NextMarker?: string | undefined;
}
export type EventFilterKey = "EVENT_CATEGORY" | "RESOURCE_ARN" | (string & {});
export type FilterValue = string;
export type FilterValueList = string[];
export interface EventFilter {
  Name: EventFilterKey;
  Values: string[];
}
export type EventFilterList = EventFilter[];
export type ApiPatternDomainList = string[];
export interface ApiPatternFilter {
  Method?: string | undefined;
  PathPattern?: string | undefined;
  Port?: number | undefined;
  Domains?: string[] | undefined;
}
export type ApiPatternFilterList = ApiPatternFilter[];
export type EventPaginationLimit = number;
export type EventSortBy = "START_TIME" | "END_TIME" | "CONFIDENCE" | (string & {});
export type EventIncludeField = "TIMELINE" | (string & {});
export type EventIncludeFieldList = EventIncludeField[];
export interface ListEventsRequest {
  Scope: Scope;
  TimeWindow?: TimeWindow | undefined;
  Filters?: EventFilter[] | undefined;
  ApiPatternFilters?: ApiPatternFilter[] | undefined;
  Limit?: number | undefined;
  NextMarker?: string | undefined;
  SortOrder?: SortOrder | undefined;
  SortBy?: EventSortBy | undefined;
  Include?: EventIncludeField[] | undefined;
}
export type EventDetailSummaryList = EventDetailSummary[];
export interface ListEventsResponse {
  Events: EventDetailSummary[];
  NextMarker?: string | undefined;
}
export interface ListEventsByWebACLRequest {
  Scope: Scope;
  WebAclArn: string;
  TimeWindow?: TimeWindow | undefined;
  Filters?: EventFilter[] | undefined;
  ApiPatternFilters?: ApiPatternFilter[] | undefined;
  Limit?: number | undefined;
  NextMarker?: string | undefined;
  SortOrder?: SortOrder | undefined;
  SortBy?: EventSortBy | undefined;
  Include?: EventIncludeField[] | undefined;
}
export interface ListEventsByWebACLResponse {
  Events: EventDetailSummary[];
  NextMarker?: string | undefined;
}
export interface ListIPSetsRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export type IPSetSummaries = IPSetSummary[];
export interface ListIPSetsResponse {
  NextMarker?: string | undefined;
  IPSets?: IPSetSummary[] | undefined;
}
export interface ListLoggingConfigurationsRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
  LogScope?: LogScope | undefined;
}
export type LoggingConfigurations = LoggingConfiguration[];
export interface ListLoggingConfigurationsResponse {
  LoggingConfigurations?: LoggingConfiguration[] | undefined;
  NextMarker?: string | undefined;
}
export interface ListManagedRuleSetsRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export interface ManagedRuleSetSummary {
  Name?: string | undefined;
  Id?: string | undefined;
  Description?: string | undefined;
  LockToken?: string | undefined;
  ARN?: string | undefined;
  LabelNamespace?: string | undefined;
}
export type ManagedRuleSetSummaries = ManagedRuleSetSummary[];
export interface ListManagedRuleSetsResponse {
  NextMarker?: string | undefined;
  ManagedRuleSets?: ManagedRuleSetSummary[] | undefined;
}
export interface ListMobileSdkReleasesRequest {
  Platform: Platform;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export interface ReleaseSummary {
  ReleaseVersion?: string | undefined;
  Timestamp?: Date | undefined;
}
export type ReleaseSummaries = ReleaseSummary[];
export interface ListMobileSdkReleasesResponse {
  ReleaseSummaries?: ReleaseSummary[] | undefined;
  NextMarker?: string | undefined;
}
export interface ListRegexPatternSetsRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export type RegexPatternSetSummaries = RegexPatternSetSummary[];
export interface ListRegexPatternSetsResponse {
  NextMarker?: string | undefined;
  RegexPatternSets?: RegexPatternSetSummary[] | undefined;
}
export type ResourceType =
  | "APPLICATION_LOAD_BALANCER"
  | "API_GATEWAY"
  | "APPSYNC"
  | "COGNITO_USER_POOL"
  | "APP_RUNNER_SERVICE"
  | "VERIFIED_ACCESS_INSTANCE"
  | "AMPLIFY"
  | "AMPLIFY_GEN_3"
  | "ELB_PROXY"
  | "AGENTCORE_GATEWAY"
  | (string & {});
export interface ListResourcesForWebACLRequest {
  WebACLArn: string;
  ResourceType?: ResourceType | undefined;
}
export type ResourceArns = string[];
export interface ListResourcesForWebACLResponse {
  ResourceArns?: string[] | undefined;
}
export interface ListRuleGroupsRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export type RuleGroupSummaries = RuleGroupSummary[];
export interface ListRuleGroupsResponse {
  NextMarker?: string | undefined;
  RuleGroups?: RuleGroupSummary[] | undefined;
}
export type SettlementSortBy = "TIMESTAMP" | "AMOUNT" | "NAME" | "STATUS" | (string & {});
export type SettlementRecordLimit = number;
export interface ListSettlementRecordsRequest {
  TimeWindow: TimeWindow;
  Scope: Scope;
  Currency: Currency;
  Filters?: MonetizationFilter[] | undefined;
  SortBy?: SettlementSortBy | undefined;
  SortOrder?: SortOrder | undefined;
  Limit?: number | undefined;
  NextMarker?: string | undefined;
}
export type SettlementFilterString = string;
export type SettlementStatus =
  | "SETTLED"
  | "PENDING"
  | "FAILED"
  | "SERVICE_ERROR"
  | "SKIPPED_ORIGIN_ERROR"
  | "DUPLICATE"
  | (string & {});
export type SettlementIdString = string;
export interface SettlementRecord {
  Timestamp: Date;
  PayerAddress?: string | undefined;
  WalletAddress?: string | undefined;
  Status: SettlementStatus;
  Amount: string;
  Currency?: Currency | undefined;
  Network?: string | undefined;
  TransactionId?: string | undefined;
  RequestId?: string | undefined;
  SourceName?: string | undefined;
  Organization?: string | undefined;
  SourceCategory?: string | undefined;
  Intent?: string | undefined;
  Verified?: boolean | undefined;
  ContentPath?: string | undefined;
  WebAclArn?: string | undefined;
  RequestTimestamp?: Date | undefined;
}
export type SettlementRecordList = SettlementRecord[];
export interface ListSettlementRecordsResponse {
  Settlements?: SettlementRecord[] | undefined;
  NextMarker?: string | undefined;
}
export interface ListTagsForResourceRequest {
  NextMarker?: string | undefined;
  Limit?: number | undefined;
  ResourceARN: string;
}
export interface TagInfoForResource {
  ResourceARN?: string | undefined;
  TagList?: Tag[] | undefined;
}
export interface ListTagsForResourceResponse {
  NextMarker?: string | undefined;
  TagInfoForResource?: TagInfoForResource | undefined;
}
export interface ListWebACLsRequest {
  Scope: Scope;
  NextMarker?: string | undefined;
  Limit?: number | undefined;
}
export type WebACLSummaries = WebACLSummary[];
export interface ListWebACLsResponse {
  NextMarker?: string | undefined;
  WebACLs?: WebACLSummary[] | undefined;
}
export interface PutLoggingConfigurationRequest {
  LoggingConfiguration: LoggingConfiguration;
}
export interface PutLoggingConfigurationResponse {
  LoggingConfiguration?: LoggingConfiguration | undefined;
}
export interface VersionToPublish {
  AssociatedRuleGroupArn?: string | undefined;
  ForecastedLifetime?: number | undefined;
}
export type VersionsToPublish = { [key: string]: VersionToPublish | undefined };
export interface PutManagedRuleSetVersionsRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  LockToken: string;
  RecommendedVersion?: string | undefined;
  VersionsToPublish?: { [key: string]: VersionToPublish | undefined } | undefined;
}
export interface PutManagedRuleSetVersionsResponse {
  NextLockToken?: string | undefined;
}
export interface PutPermissionPolicyRequest {
  ResourceArn: string;
  Policy: string;
}
export interface PutPermissionPolicyResponse {}
export interface TagResourceRequest {
  ResourceARN: string;
  Tags: Tag[];
}
export interface TagResourceResponse {}
export type TagKeyList = string[];
export interface UntagResourceRequest {
  ResourceARN: string;
  TagKeys: string[];
}
export interface UntagResourceResponse {}
export interface UpdateIPSetRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  Description?: string | undefined;
  Addresses: string[];
  LockToken: string;
}
export interface UpdateIPSetResponse {
  NextLockToken?: string | undefined;
}
export interface UpdateManagedRuleSetVersionExpiryDateRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  LockToken: string;
  VersionToExpire: string;
  ExpiryTimestamp: Date;
}
export interface UpdateManagedRuleSetVersionExpiryDateResponse {
  ExpiringVersion?: string | undefined;
  ExpiryTimestamp?: Date | undefined;
  NextLockToken?: string | undefined;
}
export interface UpdateRegexPatternSetRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  Description?: string | undefined;
  RegularExpressionList: Regex[];
  LockToken: string;
}
export interface UpdateRegexPatternSetResponse {
  NextLockToken?: string | undefined;
}
export interface UpdateRuleGroupRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  Description?: string | undefined;
  Rules?: Rule[] | undefined;
  VisibilityConfig: VisibilityConfig;
  LockToken: string;
  CustomResponseBodies?: { [key: string]: CustomResponseBody | undefined } | undefined;
  MonetizationConfig?: MonetizationConfig | undefined;
}
export interface UpdateRuleGroupResponse {
  NextLockToken?: string | undefined;
}
export interface UpdateWebACLRequest {
  Name: string;
  Scope: Scope;
  Id: string;
  DefaultAction: DefaultAction;
  Description?: string | undefined;
  Rules?: Rule[] | undefined;
  VisibilityConfig: VisibilityConfig;
  DataProtectionConfig?: DataProtectionConfig | undefined;
  LockToken: string;
  CustomResponseBodies?: { [key: string]: CustomResponseBody | undefined } | undefined;
  CaptchaConfig?: CaptchaConfig | undefined;
  ChallengeConfig?: ChallengeConfig | undefined;
  TokenDomains?: string[] | undefined;
  AssociationConfig?: AssociationConfig | undefined;
  OnSourceDDoSProtectionConfig?: OnSourceDDoSProtectionConfig | undefined;
  ApplicationConfig?: ApplicationConfig | undefined;
  MonetizationConfig?: MonetizationConfig | undefined;
  AnalyticsConfig?: AnalyticsConfig | undefined;
}
export interface UpdateWebACLResponse {
  NextLockToken?: string | undefined;
}
export type ErrorMessage = string;
export type PricingPlanFeatureName = string;
export type RequiredPricingPlanName = string;
export interface DisallowedFeature {
  Feature?: string | undefined;
  RequiredPricingPlan?: string | undefined;
}
export type DisallowedFeatures = DisallowedFeature[];
export type ParameterExceptionField =
  | "WEB_ACL"
  | "RULE_GROUP"
  | "REGEX_PATTERN_SET"
  | "IP_SET"
  | "MANAGED_RULE_SET"
  | "RULE"
  | "EXCLUDED_RULE"
  | "STATEMENT"
  | "BYTE_MATCH_STATEMENT"
  | "SQLI_MATCH_STATEMENT"
  | "XSS_MATCH_STATEMENT"
  | "SIZE_CONSTRAINT_STATEMENT"
  | "GEO_MATCH_STATEMENT"
  | "RATE_BASED_STATEMENT"
  | "RULE_GROUP_REFERENCE_STATEMENT"
  | "REGEX_PATTERN_REFERENCE_STATEMENT"
  | "IP_SET_REFERENCE_STATEMENT"
  | "MANAGED_RULE_SET_STATEMENT"
  | "LABEL_MATCH_STATEMENT"
  | "AND_STATEMENT"
  | "OR_STATEMENT"
  | "NOT_STATEMENT"
  | "IP_ADDRESS"
  | "IP_ADDRESS_VERSION"
  | "FIELD_TO_MATCH"
  | "TEXT_TRANSFORMATION"
  | "SINGLE_QUERY_ARGUMENT"
  | "SINGLE_HEADER"
  | "DEFAULT_ACTION"
  | "RULE_ACTION"
  | "ENTITY_LIMIT"
  | "OVERRIDE_ACTION"
  | "SCOPE_VALUE"
  | "RESOURCE_ARN"
  | "RESOURCE_TYPE"
  | "TAGS"
  | "TAG_KEYS"
  | "METRIC_NAME"
  | "FIREWALL_MANAGER_STATEMENT"
  | "FALLBACK_BEHAVIOR"
  | "POSITION"
  | "FORWARDED_IP_CONFIG"
  | "IP_SET_FORWARDED_IP_CONFIG"
  | "HEADER_NAME"
  | "CUSTOM_REQUEST_HANDLING"
  | "RESPONSE_CONTENT_TYPE"
  | "CUSTOM_RESPONSE"
  | "CUSTOM_RESPONSE_BODY"
  | "JSON_MATCH_PATTERN"
  | "JSON_MATCH_SCOPE"
  | "BODY_PARSING_FALLBACK_BEHAVIOR"
  | "LOGGING_FILTER"
  | "FILTER_CONDITION"
  | "EXPIRE_TIMESTAMP"
  | "CHANGE_PROPAGATION_STATUS"
  | "ASSOCIABLE_RESOURCE"
  | "LOG_DESTINATION"
  | "MANAGED_RULE_GROUP_CONFIG"
  | "PAYLOAD_TYPE"
  | "HEADER_MATCH_PATTERN"
  | "COOKIE_MATCH_PATTERN"
  | "MAP_MATCH_SCOPE"
  | "OVERSIZE_HANDLING"
  | "CHALLENGE_CONFIG"
  | "TOKEN_DOMAIN"
  | "ATP_RULE_SET_RESPONSE_INSPECTION"
  | "ASSOCIATED_RESOURCE_TYPE"
  | "SCOPE_DOWN"
  | "CUSTOM_KEYS"
  | "ACP_RULE_SET_RESPONSE_INSPECTION"
  | "DATA_PROTECTION_CONFIG"
  | "LOW_REPUTATION_MODE"
  | "MONETIZATION_CONFIG"
  | "WALLET_ADDRESS"
  | "PRICE_AMOUNT"
  | "PAYMENT_NETWORK"
  | "PRE_PARSE_TEXT_TRANSFORMATION"
  | "CHALLENGE_JAVASCRIPT_SDK_INJECTION_CONFIG"
  | "BEDROCK_GUARDRAILS"
  | "ROLE_ARN"
  | (string & {});
export type ParameterExceptionParameter = string;
export type ErrorReason = string;
export type SourceType = string;
export type AssociateWebACLError =
  | WAFFeatureNotIncludedInPricingPlanException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Associates a web ACL with a resource, to protect the resource.
 *
 * Use this for all resource types except for Amazon CloudFront distributions. For Amazon CloudFront, call `UpdateDistribution` for the distribution and provide the Amazon Resource Name (ARN) of the web ACL in the web ACL ID. For information, see UpdateDistribution in the *Amazon CloudFront Developer Guide*.
 *
 * **Required permissions for customer-managed IAM policies**
 *
 * This call requires permissions that are specific to the protected resource type.
 * For details, see Permissions for AssociateWebACL in the *WAF Developer Guide*.
 *
 * **Temporary inconsistencies during updates**
 *
 * When you create or change a web ACL or other WAF resources, the changes take a small amount of time to propagate to all areas where the resources are stored. The propagation time can be from a few seconds to a number of minutes.
 *
 * The following are examples of the temporary inconsistencies that you might notice during change propagation:
 *
 * - After you create a web ACL, if you try to associate it with a resource, you might get an exception indicating that the web ACL is unavailable.
 *
 * - After you add a rule group to a web ACL, the new rule group rules might be in effect in one area where the web ACL is used and not in another.
 *
 * - After you change a rule action setting, you might see the old action in some places and the new action in others.
 *
 * - After you add an IP address to an IP set that is in use in a blocking rule, the new address might be blocked in one area while still allowed in another.
 */
export const associateWebACL: API.OperationMethod<
  AssociateWebACLRequest & RegionInput,
  AssociateWebACLResponse,
  AssociateWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<AssociateWebACLRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<AssociateWebACLResponse>,
  errors: [
    WAFFeatureNotIncludedInPricingPlanException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "AssociateWebACL",
  telemetry: TELEMETRY,
  span: "AssociateWebACL",
}));

export type CheckCapacityError =
  | WAFExpiredManagedRuleGroupVersionException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFInvalidResourceException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFSubscriptionNotFoundException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Returns the web ACL capacity unit (WCU) requirements for a specified scope and set of rules.
 * You can use this to check the capacity requirements for the rules you want to use in a
 * RuleGroup or WebACL.
 *
 * WAF uses WCUs to calculate and control the operating
 * resources that are used to run your rules, rule groups, and web ACLs. WAF
 * calculates capacity differently for each rule type, to reflect the relative cost of each rule.
 * Simple rules that cost little to run use fewer WCUs than more complex rules
 * that use more processing power.
 * Rule group capacity is fixed at creation, which helps users plan their
 * web ACL WCU usage when they use a rule group. For more information, see WAF web ACL capacity units (WCU)
 * in the *WAF Developer Guide*.
 */
export const checkCapacity: API.OperationMethod<
  CheckCapacityRequest & RegionInput,
  CheckCapacityResponse,
  CheckCapacityError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<CheckCapacityRequest>,
  output: __S(65, __c2, 1) as any as S.Schema<CheckCapacityResponse>,
  errors: [
    WAFExpiredManagedRuleGroupVersionException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFInvalidResourceException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFSubscriptionNotFoundException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CheckCapacity",
  telemetry: TELEMETRY,
  span: "CheckCapacity",
}));

export type CreateAPIKeyError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | CommonErrors;
/**
 * Creates an API key that contains a set of token domains.
 *
 * API keys are required for the integration of the CAPTCHA API in your JavaScript client applications.
 * The API lets you customize the placement and characteristics of the CAPTCHA puzzle for your end users.
 * For more information about the CAPTCHA JavaScript integration, see WAF client application integration in the *WAF Developer Guide*.
 *
 * You can use a single key for up to 5 domains. After you generate a key, you can copy it for use in your JavaScript
 * integration.
 */
export const createAPIKey: API.OperationMethod<
  CreateAPIKeyRequest & RegionInput,
  CreateAPIKeyResponse,
  CreateAPIKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(384, __c12, 0) as any as S.Schema<CreateAPIKeyRequest>,
  output: __S(385, __c12, 1) as any as S.Schema<CreateAPIKeyResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateAPIKey",
  telemetry: TELEMETRY,
  span: "CreateAPIKey",
}));

export type CreateIPSetError =
  | WAFDuplicateItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFOptimisticLockException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Creates an IPSet, which you use to identify web requests that
 * originate from specific IP addresses or ranges of IP addresses. For example, if you're
 * receiving a lot of requests from a ranges of IP addresses, you can configure WAF to
 * block them using an IPSet that lists those IP addresses.
 */
export const createIPSet: API.OperationMethod<
  CreateIPSetRequest & RegionInput,
  CreateIPSetResponse,
  CreateIPSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(416, __c13, 0) as any as S.Schema<CreateIPSetRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<CreateIPSetResponse>,
  errors: [
    WAFDuplicateItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFOptimisticLockException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateIPSet",
  telemetry: TELEMETRY,
  span: "CreateIPSet",
}));

export type CreateRegexPatternSetError =
  | WAFDuplicateItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFOptimisticLockException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Creates a RegexPatternSet, which you reference in a RegexPatternSetReferenceStatement, to have WAF inspect a web request
 * component for the specified patterns.
 */
export const createRegexPatternSet: API.OperationMethod<
  CreateRegexPatternSetRequest & RegionInput,
  CreateRegexPatternSetResponse,
  CreateRegexPatternSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<CreateRegexPatternSetRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<CreateRegexPatternSetResponse>,
  errors: [
    WAFDuplicateItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFOptimisticLockException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRegexPatternSet",
  telemetry: TELEMETRY,
  span: "CreateRegexPatternSet",
}));

export type CreateRuleGroupError =
  | WAFDuplicateItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFSubscriptionNotFoundException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Creates a RuleGroup per the specifications provided.
 *
 * A rule group defines a collection of rules to inspect and control web requests that you can use in a WebACL. When you create a rule group, you define an immutable capacity limit. If you update a rule group, you must stay within the capacity. This allows others to reuse the rule group with confidence in its capacity requirements.
 */
export const createRuleGroup: API.OperationMethod<
  CreateRuleGroupRequest & RegionInput,
  CreateRuleGroupResponse,
  CreateRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(576, __c18, 0) as any as S.Schema<CreateRuleGroupRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<CreateRuleGroupResponse>,
  errors: [
    WAFDuplicateItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFSubscriptionNotFoundException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateRuleGroup",
  telemetry: TELEMETRY,
  span: "CreateRuleGroup",
}));

export type CreateWebACLError =
  | WAFConfigurationWarningException
  | WAFDuplicateItemException
  | WAFExpiredManagedRuleGroupVersionException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFInvalidResourceException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFSubscriptionNotFoundException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Creates a WebACL per the specifications provided.
 *
 * A web ACL defines a collection of rules to use to inspect and control web requests. Each rule has a statement that defines what to look for in web requests and an action that WAF applies to requests that match the statement. In the web ACL, you assign a default action to take (allow, block) for any request that does not match any of the rules. The rules in a web ACL can be a combination of the types Rule, RuleGroup, and managed rule group. You can associate a web ACL with one or more Amazon Web Services resources to protect. The resource types include Amazon CloudFront distribution, Amazon API Gateway REST API, Application Load Balancer, Elastic Load Balancing for Envoy proxy, AppSync GraphQL API, Amazon Cognito user pool, App Runner service, Amplify application, Amazon Web Services Amplify Gen 3 application, Amazon Web Services Verified Access instance, and Amazon Bedrock AgentCore Gateway.
 */
export const createWebACL: API.OperationMethod<
  CreateWebACLRequest & RegionInput,
  CreateWebACLResponse,
  CreateWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(640, __c20, 0) as any as S.Schema<CreateWebACLRequest>,
  output: __S(448, __c14, 0) as any as S.Schema<CreateWebACLResponse>,
  errors: [
    WAFConfigurationWarningException,
    WAFDuplicateItemException,
    WAFExpiredManagedRuleGroupVersionException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFInvalidResourceException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFSubscriptionNotFoundException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "CreateWebACL",
  telemetry: TELEMETRY,
  span: "CreateWebACL",
}));

export type DeleteAPIKeyError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | CommonErrors;
/**
 * Deletes the specified API key.
 *
 * After you delete a key, it can take up to 24 hours for WAF to disallow use of the key in all regions.
 */
export const deleteAPIKey: API.OperationMethod<
  DeleteAPIKeyRequest & RegionInput,
  DeleteAPIKeyResponse,
  DeleteAPIKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(704, __c22, 0) as any as S.Schema<DeleteAPIKeyRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteAPIKeyResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteAPIKey",
  telemetry: TELEMETRY,
  span: "DeleteAPIKey",
}));

export type DeleteFirewallManagerRuleGroupsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | CommonErrors;
/**
 * Deletes all rule groups that are managed by Firewall Manager from the specified WebACL.
 *
 * You can only use this if `ManagedByFirewallManager` and `RetrofittedByFirewallManager` are both false in the web ACL.
 */
export const deleteFirewallManagerRuleGroups: API.OperationMethod<
  DeleteFirewallManagerRuleGroupsRequest & RegionInput,
  DeleteFirewallManagerRuleGroupsResponse,
  DeleteFirewallManagerRuleGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c23, 0) as any as S.Schema<DeleteFirewallManagerRuleGroupsRequest>,
  output: __S(737, __c23, 1) as any as S.Schema<DeleteFirewallManagerRuleGroupsResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteFirewallManagerRuleGroups",
  telemetry: TELEMETRY,
  span: "DeleteFirewallManagerRuleGroups",
}));

export type DeleteIPSetError =
  | WAFAssociatedItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Deletes the specified IPSet.
 */
export const deleteIPSet: API.OperationMethod<
  DeleteIPSetRequest & RegionInput,
  DeleteIPSetResponse,
  DeleteIPSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(768, __c24, 0) as any as S.Schema<DeleteIPSetRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteIPSetResponse>,
  errors: [
    WAFAssociatedItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteIPSet",
  telemetry: TELEMETRY,
  span: "DeleteIPSet",
}));

export type DeleteLoggingConfigurationError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | CommonErrors;
/**
 * Deletes the LoggingConfiguration from the specified web ACL.
 */
export const deleteLoggingConfiguration: API.OperationMethod<
  DeleteLoggingConfigurationRequest & RegionInput,
  DeleteLoggingConfigurationResponse,
  DeleteLoggingConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(800, __c25, 0) as any as S.Schema<DeleteLoggingConfigurationRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteLoggingConfigurationResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteLoggingConfiguration",
  telemetry: TELEMETRY,
  span: "DeleteLoggingConfiguration",
}));

export type DeletePermissionPolicyError =
  | WAFInternalErrorException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Permanently deletes an IAM policy from the specified rule group.
 *
 * You must be the owner of the rule group to perform this operation.
 */
export const deletePermissionPolicy: API.OperationMethod<
  DeletePermissionPolicyRequest & RegionInput,
  DeletePermissionPolicyResponse,
  DeletePermissionPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(832, __c26, 0) as any as S.Schema<DeletePermissionPolicyRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeletePermissionPolicyResponse>,
  errors: [WAFInternalErrorException, WAFInvalidParameterException, WAFNonexistentItemException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeletePermissionPolicy",
  telemetry: TELEMETRY,
  span: "DeletePermissionPolicy",
}));

export type DeleteRegexPatternSetError =
  | WAFAssociatedItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Deletes the specified RegexPatternSet.
 */
export const deleteRegexPatternSet: API.OperationMethod<
  DeleteRegexPatternSetRequest & RegionInput,
  DeleteRegexPatternSetResponse,
  DeleteRegexPatternSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(864, __c27, 0) as any as S.Schema<DeleteRegexPatternSetRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteRegexPatternSetResponse>,
  errors: [
    WAFAssociatedItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRegexPatternSet",
  telemetry: TELEMETRY,
  span: "DeleteRegexPatternSet",
}));

export type DeleteRuleGroupError =
  | WAFAssociatedItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Deletes the specified RuleGroup.
 */
export const deleteRuleGroup: API.OperationMethod<
  DeleteRuleGroupRequest & RegionInput,
  DeleteRuleGroupResponse,
  DeleteRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(896, __c28, 0) as any as S.Schema<DeleteRuleGroupRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteRuleGroupResponse>,
  errors: [
    WAFAssociatedItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteRuleGroup",
  telemetry: TELEMETRY,
  span: "DeleteRuleGroup",
}));

export type DeleteWebACLError =
  | WAFAssociatedItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Deletes the specified WebACL.
 *
 * You can only use this if `ManagedByFirewallManager` is false in the web ACL.
 *
 * Before deleting any web ACL, first disassociate it from all resources.
 *
 * - To retrieve a list of the resources that are associated with a web ACL, use the
 * following calls:
 *
 * - For Amazon CloudFront distributions, use the CloudFront call
 * `ListDistributionsByWebACLId`. For information, see ListDistributionsByWebACLId
 * in the *Amazon CloudFront API Reference*.
 *
 * - For all other resources, call ListResourcesForWebACL.
 *
 * - To disassociate a resource from a web ACL, use the following calls:
 *
 * - For Amazon CloudFront distributions, provide an empty web ACL ID in the CloudFront call
 * `UpdateDistribution`. For information, see UpdateDistribution
 * in the *Amazon CloudFront API Reference*.
 *
 * - For all other resources, call DisassociateWebACL.
 */
export const deleteWebACL: API.OperationMethod<
  DeleteWebACLRequest & RegionInput,
  DeleteWebACLResponse,
  DeleteWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(928, __c29, 0) as any as S.Schema<DeleteWebACLRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteWebACLResponse>,
  errors: [
    WAFAssociatedItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteWebACL",
  telemetry: TELEMETRY,
  span: "DeleteWebACL",
}));

export type DescribeAllManagedProductsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Provides high-level information for the Amazon Web Services Managed Rules rule groups and Amazon Web Services Marketplace managed rule groups.
 */
export const describeAllManagedProducts: API.OperationMethod<
  DescribeAllManagedProductsRequest & RegionInput,
  DescribeAllManagedProductsResponse,
  DescribeAllManagedProductsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(960, __c30, 0) as any as S.Schema<DescribeAllManagedProductsRequest>,
  output: __S(994, __c31, 2) as any as S.Schema<DescribeAllManagedProductsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeAllManagedProducts",
  telemetry: TELEMETRY,
  span: "DescribeAllManagedProducts",
}));

export type DescribeManagedProductsByVendorError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Provides high-level information for the managed rule groups owned by a specific vendor.
 */
export const describeManagedProductsByVendor: API.OperationMethod<
  DescribeManagedProductsByVendorRequest & RegionInput,
  DescribeManagedProductsByVendorResponse,
  DescribeManagedProductsByVendorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1024, __c32, 0) as any as S.Schema<DescribeManagedProductsByVendorRequest>,
  output: __S(994, __c31, 2) as any as S.Schema<DescribeManagedProductsByVendorResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeManagedProductsByVendor",
  telemetry: TELEMETRY,
  span: "DescribeManagedProductsByVendor",
}));

export type DescribeManagedRuleGroupError =
  | WAFExpiredManagedRuleGroupVersionException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFInvalidResourceException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Provides high-level information for a managed rule group, including descriptions of the rules.
 */
export const describeManagedRuleGroup: API.OperationMethod<
  DescribeManagedRuleGroupRequest & RegionInput,
  DescribeManagedRuleGroupResponse,
  DescribeManagedRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1056, __c33, 0) as any as S.Schema<DescribeManagedRuleGroupRequest>,
  output: __S(1059, __c33, 3) as any as S.Schema<DescribeManagedRuleGroupResponse>,
  errors: [
    WAFExpiredManagedRuleGroupVersionException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFInvalidResourceException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DescribeManagedRuleGroup",
  telemetry: TELEMETRY,
  span: "DescribeManagedRuleGroup",
}));

export type DisassociateWebACLError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Disassociates the specified resource from its web ACL
 * association, if it has one.
 *
 * Use this for all resource types except for Amazon CloudFront distributions. For Amazon CloudFront, call `UpdateDistribution` for the distribution and provide an empty web ACL ID. For information, see UpdateDistribution in the *Amazon CloudFront API Reference*.
 *
 * **Required permissions for customer-managed IAM policies**
 *
 * This call requires permissions that are specific to the protected resource type.
 * For details, see Permissions for DisassociateWebACL in the *WAF Developer Guide*.
 */
export const disassociateWebACL: API.OperationMethod<
  DisassociateWebACLRequest & RegionInput,
  DisassociateWebACLResponse,
  DisassociateWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1120, __c35, 0) as any as S.Schema<DisassociateWebACLRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DisassociateWebACLResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DisassociateWebACL",
  telemetry: TELEMETRY,
  span: "DisassociateWebACL",
}));

export type GenerateMobileSdkReleaseUrlError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Generates a presigned download URL for the specified release of the mobile SDK.
 *
 * The mobile SDK is not generally available. Customers who have access to the mobile SDK can use it to establish and manage WAF tokens for use in HTTP(S) requests from a mobile device to WAF. For more information, see
 * WAF client application integration in the *WAF Developer Guide*.
 */
export const generateMobileSdkReleaseUrl: API.OperationMethod<
  GenerateMobileSdkReleaseUrlRequest & RegionInput,
  GenerateMobileSdkReleaseUrlResponse,
  GenerateMobileSdkReleaseUrlError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1152, __c36, 0) as any as S.Schema<GenerateMobileSdkReleaseUrlRequest>,
  output: __S(1153, __c36, 1) as any as S.Schema<GenerateMobileSdkReleaseUrlResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GenerateMobileSdkReleaseUrl",
  telemetry: TELEMETRY,
  span: "GenerateMobileSdkReleaseUrl",
}));

export type GetDecryptedAPIKeyError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFInvalidResourceException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Returns your API key in decrypted form. Use this to check the token domains that you have defined for the key.
 *
 * API keys are required for the integration of the CAPTCHA API in your JavaScript client applications.
 * The API lets you customize the placement and characteristics of the CAPTCHA puzzle for your end users.
 * For more information about the CAPTCHA JavaScript integration, see WAF client application integration in the *WAF Developer Guide*.
 */
export const getDecryptedAPIKey: API.OperationMethod<
  GetDecryptedAPIKeyRequest & RegionInput,
  GetDecryptedAPIKeyResponse,
  GetDecryptedAPIKeyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1216, __c38, 0) as any as S.Schema<GetDecryptedAPIKeyRequest>,
  output: __S(1217, __c38, 1) as any as S.Schema<GetDecryptedAPIKeyResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFInvalidResourceException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetDecryptedAPIKey",
  telemetry: TELEMETRY,
  span: "GetDecryptedAPIKey",
}));

export type GetEventError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves the details of the specified event for the specified web ACL, including the event actors that are associated with the event and the event timeline. Currently, this operation supports API Security Amazon Web Services Managed Rules.
 */
export const getEvent: API.OperationMethod<
  GetEventRequest & RegionInput,
  GetEventResponse,
  GetEventError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1248, __c39, 0) as any as S.Schema<GetEventRequest>,
  output: __S(1249, __c39, 1) as any as S.Schema<GetEventResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEvent",
  telemetry: TELEMETRY,
  span: "GetEvent",
}));

export type GetEventActorError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves the details of the specified event actor. An event actor is a client that is associated with one or more events. The details include the latest observed attributes of the event actor, the events that it's associated with, and the history of changes to its attributes. Currently, this operation supports API Security Amazon Web Services Managed Rules.
 */
export const getEventActor: API.OperationMethod<
  GetEventActorRequest & RegionInput,
  GetEventActorResponse,
  GetEventActorError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1344, __c42, 0) as any as S.Schema<GetEventActorRequest>,
  output: __S(1351, __c42, 7) as any as S.Schema<GetEventActorResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetEventActor",
  telemetry: TELEMETRY,
  span: "GetEventActor",
}));

export type GetIPSetError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves the specified IPSet.
 */
export const getIPSet: API.OperationMethod<
  GetIPSetRequest & RegionInput,
  GetIPSetResponse,
  GetIPSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1376, __c43, 0) as any as S.Schema<GetIPSetRequest>,
  output: __S(1378, __c43, 2) as any as S.Schema<GetIPSetResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetIPSet",
  telemetry: TELEMETRY,
  span: "GetIPSet",
}));

export type GetLoggingConfigurationError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Returns the LoggingConfiguration for the specified web ACL.
 */
export const getLoggingConfiguration: API.OperationMethod<
  GetLoggingConfigurationRequest & RegionInput,
  GetLoggingConfigurationResponse,
  GetLoggingConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1408, __c44, 0) as any as S.Schema<GetLoggingConfigurationRequest>,
  output: __S(1472, __c46, 0) as any as S.Schema<GetLoggingConfigurationResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetLoggingConfiguration",
  telemetry: TELEMETRY,
  span: "GetLoggingConfiguration",
}));

export type GetManagedRuleSetError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves the specified managed rule set.
 *
 * This is intended for use only by vendors of managed rule sets. Vendors are Amazon Web Services and Amazon Web Services Marketplace sellers.
 *
 * Vendors, you can use the managed rule set APIs to provide controlled rollout of your versioned managed rule group offerings for your customers. The APIs are `ListManagedRuleSets`, `GetManagedRuleSet`, `PutManagedRuleSetVersions`, and `UpdateManagedRuleSetVersionExpiryDate`.
 */
export const getManagedRuleSet: API.OperationMethod<
  GetManagedRuleSetRequest & RegionInput,
  GetManagedRuleSetResponse,
  GetManagedRuleSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1504, __c47, 0) as any as S.Schema<GetManagedRuleSetRequest>,
  output: __S(1508, __c47, 4) as any as S.Schema<GetManagedRuleSetResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetManagedRuleSet",
  telemetry: TELEMETRY,
  span: "GetManagedRuleSet",
}));

export type GetMobileSdkReleaseError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves information for the specified mobile SDK release, including release notes and
 * tags.
 *
 * The mobile SDK is not generally available. Customers who have access to the mobile SDK can use it to establish and manage WAF tokens for use in HTTP(S) requests from a mobile device to WAF. For more information, see
 * WAF client application integration in the *WAF Developer Guide*.
 */
export const getMobileSdkRelease: API.OperationMethod<
  GetMobileSdkReleaseRequest & RegionInput,
  GetMobileSdkReleaseResponse,
  GetMobileSdkReleaseError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1536, __c48, 0) as any as S.Schema<GetMobileSdkReleaseRequest>,
  output: __S(1538, __c48, 2) as any as S.Schema<GetMobileSdkReleaseResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetMobileSdkRelease",
  telemetry: TELEMETRY,
  span: "GetMobileSdkRelease",
}));

export type GetPermissionPolicyError =
  | WAFInternalErrorException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Returns the IAM policy that is attached to the specified rule group.
 *
 * You must be the owner of the rule group to perform this operation.
 */
export const getPermissionPolicy: API.OperationMethod<
  GetPermissionPolicyRequest & RegionInput,
  GetPermissionPolicyResponse,
  GetPermissionPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1568, __c49, 0) as any as S.Schema<GetPermissionPolicyRequest>,
  output: __S(1569, __c49, 1) as any as S.Schema<GetPermissionPolicyResponse>,
  errors: [WAFInternalErrorException, WAFInvalidParameterException, WAFNonexistentItemException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetPermissionPolicy",
  telemetry: TELEMETRY,
  span: "GetPermissionPolicy",
}));

export type GetRateBasedStatementManagedKeysError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFUnsupportedAggregateKeyTypeException
  | CommonErrors;
/**
 * Retrieves the IP addresses that are currently blocked by a rate-based rule instance. This
 * is only available for rate-based rules that aggregate solely on the IP address or on the forwarded IP
 * address.
 *
 * The maximum
 * number of addresses that can be blocked for a single rate-based rule instance is 10,000.
 * If more than 10,000 addresses exceed the rate limit, those with the highest rates are
 * blocked.
 *
 * For a rate-based rule that you've defined inside a rule group, provide the name of the
 * rule group reference statement in your request, in addition to the rate-based rule name and
 * the web ACL name.
 *
 * WAF monitors web requests and manages keys independently for each unique combination
 * of web ACL, optional rule group, and rate-based rule. For example, if you define a
 * rate-based rule inside a rule group, and then use the rule group in a web ACL, WAF
 * monitors web requests and manages keys for that web ACL, rule group reference statement,
 * and rate-based rule instance. If you use the same rule group in a second web ACL, WAF
 * monitors web requests and manages keys for this second usage completely independent of your
 * first.
 */
export const getRateBasedStatementManagedKeys: API.OperationMethod<
  GetRateBasedStatementManagedKeysRequest & RegionInput,
  GetRateBasedStatementManagedKeysResponse,
  GetRateBasedStatementManagedKeysError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1600, __c50, 0) as any as S.Schema<GetRateBasedStatementManagedKeysRequest>,
  output: __S(1602, __c50, 2) as any as S.Schema<GetRateBasedStatementManagedKeysResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFUnsupportedAggregateKeyTypeException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRateBasedStatementManagedKeys",
  telemetry: TELEMETRY,
  span: "GetRateBasedStatementManagedKeys",
}));

export type GetRegexPatternSetError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves the specified RegexPatternSet.
 */
export const getRegexPatternSet: API.OperationMethod<
  GetRegexPatternSetRequest & RegionInput,
  GetRegexPatternSetResponse,
  GetRegexPatternSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1632, __c51, 0) as any as S.Schema<GetRegexPatternSetRequest>,
  output: __S(1634, __c51, 2) as any as S.Schema<GetRegexPatternSetResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRegexPatternSet",
  telemetry: TELEMETRY,
  span: "GetRegexPatternSet",
}));

export type GetRevenueStatisticsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves ranked monetization statistics. Use the `StatisticType` parameter to specify the ranking: `TOP_SOURCES_BY_REVENUE` for top sources by revenue, or `TOP_PATHS_BY_REVENUE` for top content paths by revenue. This operation is only available for `CLOUDFRONT` scope. The maximum supported time window is 90 days. When no `CurrencyMode` filter is provided, results default to `REAL`. To retrieve test data, include a `CurrencyMode` filter with the value `TEST`.
 */
export const getRevenueStatistics: API.OperationMethod<
  GetRevenueStatisticsRequest & RegionInput,
  GetRevenueStatisticsResponse,
  GetRevenueStatisticsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1664, __c52, 0) as any as S.Schema<GetRevenueStatisticsRequest>,
  output: __S(1669, __c52, 5) as any as S.Schema<GetRevenueStatisticsResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRevenueStatistics",
  telemetry: TELEMETRY,
  span: "GetRevenueStatistics",
}));

export type GetRevenueStatisticsSummaryError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves a summary of monetization revenue for the specified time window. Returns total revenue, revenue by verification tier, total settlements, and total HTTP 402 responses served. This operation is only available for `CLOUDFRONT` scope. The maximum supported time window is 90 days. When no `CurrencyMode` filter is provided, results default to `REAL`. To retrieve test data, include a `CurrencyMode` filter with the value `TEST`.
 */
export const getRevenueStatisticsSummary: API.OperationMethod<
  GetRevenueStatisticsSummaryRequest & RegionInput,
  GetRevenueStatisticsSummaryResponse,
  GetRevenueStatisticsSummaryError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1760, __c55, 0) as any as S.Schema<GetRevenueStatisticsSummaryRequest>,
  output: __S(1762, __c55, 2) as any as S.Schema<GetRevenueStatisticsSummaryResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRevenueStatisticsSummary",
  telemetry: TELEMETRY,
  span: "GetRevenueStatisticsSummary",
}));

export type GetRevenueStatisticsTimeSeriesError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves time series data for monetization revenue. Returns data points aggregated at the specified interval for the given time window. This operation is only available for `CLOUDFRONT` scope. The maximum supported time window is 90 days. When no `CurrencyMode` filter is provided, results default to `REAL`. To retrieve test data, include a `CurrencyMode` filter with the value `TEST`.
 */
export const getRevenueStatisticsTimeSeries: API.OperationMethod<
  GetRevenueStatisticsTimeSeriesRequest & RegionInput,
  GetRevenueStatisticsTimeSeriesResponse,
  GetRevenueStatisticsTimeSeriesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1792, __c56, 0) as any as S.Schema<GetRevenueStatisticsTimeSeriesRequest>,
  output: __S(1795, __c56, 3) as any as S.Schema<GetRevenueStatisticsTimeSeriesResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRevenueStatisticsTimeSeries",
  telemetry: TELEMETRY,
  span: "GetRevenueStatisticsTimeSeries",
}));

export type GetRuleGroupError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves the specified RuleGroup.
 */
export const getRuleGroup: API.OperationMethod<
  GetRuleGroupRequest & RegionInput,
  GetRuleGroupResponse,
  GetRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1824, __c57, 0) as any as S.Schema<GetRuleGroupRequest>,
  output: __S(1826, __c57, 2) as any as S.Schema<GetRuleGroupResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetRuleGroup",
  telemetry: TELEMETRY,
  span: "GetRuleGroup",
}));

export type GetSampledRequestsError =
  | WAFInternalErrorException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Gets detailed information about a specified number of requests--a sample--that WAF
 * randomly selects from among the first 5,000 requests that your Amazon Web Services resource received
 * during a time range that you choose. You can specify a sample size of up to 500 requests,
 * and you can specify any time range in the previous three hours.
 *
 * `GetSampledRequests` returns a time range, which is usually the time range that
 * you specified. However, if your resource (such as a CloudFront distribution) received 5,000
 * requests before the specified time range elapsed, `GetSampledRequests` returns
 * an updated time range. This new time range indicates the actual period during which WAF
 * selected the requests in the sample.
 */
export const getSampledRequests: API.OperationMethod<
  GetSampledRequestsRequest & RegionInput,
  GetSampledRequestsResponse,
  GetSampledRequestsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1856, __c58, 0) as any as S.Schema<GetSampledRequestsRequest>,
  output: __S(1863, __c58, 7) as any as S.Schema<GetSampledRequestsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidParameterException, WAFNonexistentItemException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetSampledRequests",
  telemetry: TELEMETRY,
  span: "GetSampledRequests",
}));

export type GetTopPathStatisticsByTrafficError =
  | WAFFeatureNotIncludedInPricingPlanException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves aggregated statistics about the top URI paths accessed by bot traffic for a specified web ACL and time window.
 * You can use this operation to analyze which paths on your web application receive the most bot traffic and identify the specific bots accessing those paths.
 * The operation supports filtering by bot category, organization, or name, and allows you to drill down into specific path prefixes to view detailed URI-level statistics.
 */
export const getTopPathStatisticsByTraffic: API.OperationMethod<
  GetTopPathStatisticsByTrafficRequest & RegionInput,
  GetTopPathStatisticsByTrafficResponse,
  GetTopPathStatisticsByTrafficError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1888, __c59, 0) as any as S.Schema<GetTopPathStatisticsByTrafficRequest>,
  output: __S(1894, __c59, 6) as any as S.Schema<GetTopPathStatisticsByTrafficResponse>,
  errors: [
    WAFFeatureNotIncludedInPricingPlanException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTopPathStatisticsByTraffic",
  telemetry: TELEMETRY,
  span: "GetTopPathStatisticsByTraffic",
}));

export type GetWebACLError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves the specified WebACL.
 */
export const getWebACL: API.OperationMethod<
  GetWebACLRequest & RegionInput,
  GetWebACLResponse,
  GetWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1920, __c60, 0) as any as S.Schema<GetWebACLRequest>,
  output: __S(1921, __c60, 1) as any as S.Schema<GetWebACLResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWebACL",
  telemetry: TELEMETRY,
  span: "GetWebACL",
}));

export type GetWebACLForResourceError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Retrieves the WebACL for the specified resource.
 *
 * This call uses `GetWebACL`, to verify that your account has permission to access the retrieved web ACL.
 * If you get an error that indicates that your account isn't authorized to perform `wafv2:GetWebACL` on the resource,
 * that error won't be included in your CloudTrail event history.
 *
 * For Amazon CloudFront, don't use this call. Instead, call the CloudFront action
 * `GetDistributionConfig`. For information, see GetDistributionConfig in the *Amazon CloudFront API Reference*.
 *
 * **Required permissions for customer-managed IAM policies**
 *
 * This call requires permissions that are specific to the protected resource type.
 * For details, see Permissions for GetWebACLForResource in the *WAF Developer Guide*.
 */
export const getWebACLForResource: API.OperationMethod<
  GetWebACLForResourceRequest & RegionInput,
  GetWebACLForResourceResponse,
  GetWebACLForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(1984, __c62, 0) as any as S.Schema<GetWebACLForResourceRequest>,
  output: __S(1985, __c62, 1) as any as S.Schema<GetWebACLForResourceResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetWebACLForResource",
  telemetry: TELEMETRY,
  span: "GetWebACLForResource",
}));

export type ListAPIKeysError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFInvalidResourceException
  | CommonErrors;
/**
 * Retrieves a list of the API keys that you've defined for the specified scope.
 *
 * API keys are required for the integration of the CAPTCHA API in your JavaScript client applications.
 * The API lets you customize the placement and characteristics of the CAPTCHA puzzle for your end users.
 * For more information about the CAPTCHA JavaScript integration, see WAF client application integration in the *WAF Developer Guide*.
 */
export const listAPIKeys: API.OperationMethod<
  ListAPIKeysRequest & RegionInput,
  ListAPIKeysResponse,
  ListAPIKeysError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2016, __c63, 0) as any as S.Schema<ListAPIKeysRequest>,
  output: __S(2019, __c63, 3) as any as S.Schema<ListAPIKeysResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFInvalidResourceException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAPIKeys",
  telemetry: TELEMETRY,
  span: "ListAPIKeys",
}));

export type ListAvailableManagedRuleGroupsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves an array of managed rule groups that are available for you to use. This list
 * includes all Amazon Web Services Managed Rules rule groups and all of the Amazon Web Services Marketplace managed rule groups that you're
 * subscribed to.
 */
export const listAvailableManagedRuleGroups: API.OperationMethod<
  ListAvailableManagedRuleGroupsRequest & RegionInput,
  ListAvailableManagedRuleGroupsResponse,
  ListAvailableManagedRuleGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2048, __c64, 0) as any as S.Schema<ListAvailableManagedRuleGroupsRequest>,
  output: __S(2051, __c64, 3) as any as S.Schema<ListAvailableManagedRuleGroupsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAvailableManagedRuleGroups",
  telemetry: TELEMETRY,
  span: "ListAvailableManagedRuleGroups",
}));

export type ListAvailableManagedRuleGroupVersionsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Returns a list of the available versions for the specified managed rule group.
 */
export const listAvailableManagedRuleGroupVersions: API.OperationMethod<
  ListAvailableManagedRuleGroupVersionsRequest & RegionInput,
  ListAvailableManagedRuleGroupVersionsResponse,
  ListAvailableManagedRuleGroupVersionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2080, __c65, 0) as any as S.Schema<ListAvailableManagedRuleGroupVersionsRequest>,
  output: __S(2083, __c65, 3) as any as S.Schema<ListAvailableManagedRuleGroupVersionsResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListAvailableManagedRuleGroupVersions",
  telemetry: TELEMETRY,
  span: "ListAvailableManagedRuleGroupVersions",
}));

export type ListEventActorsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves a paginated list of the event actors in your account that are associated with events in the specified time window. An event actor is a client that is associated with one or more events. The operation returns up to the top 100 event actors by event count. Results are paginated. Use the `NextMarker` value from the response to retrieve the next batch of results. Currently, this operation supports API Security Amazon Web Services Managed Rules.
 */
export const listEventActors: API.OperationMethod<
  ListEventActorsRequest & RegionInput,
  ListEventActorsResponse,
  ListEventActorsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2112, __c66, 0) as any as S.Schema<ListEventActorsRequest>,
  output: __S(2115, __c66, 3) as any as S.Schema<ListEventActorsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEventActors",
  telemetry: TELEMETRY,
  span: "ListEventActors",
}));

export type ListEventsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves a paginated list of event summaries for your account. Use this operation to monitor and investigate potential threats to the resources that your web ACLs protect. Results are paginated. Use the `NextMarker` value from the response to retrieve the next batch of results. Currently, this operation supports API Security Amazon Web Services Managed Rules.
 *
 * You can filter the results by time window, event category, resource, and API pattern, and sort them by start time, end time, or confidence.
 *
 * To retrieve the events for a single web ACL, use ListEventsByWebACL. To retrieve the full details of a single event, use GetEvent.
 */
export const listEvents: API.OperationMethod<
  ListEventsRequest & RegionInput,
  ListEventsResponse,
  ListEventsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2144, __c67, 0) as any as S.Schema<ListEventsRequest>,
  output: __S(2179, __c68, 3) as any as S.Schema<ListEventsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEvents",
  telemetry: TELEMETRY,
  span: "ListEvents",
}));

export type ListEventsByWebACLError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves a paginated list of event summaries for the specified web ACL. Use this operation to monitor and investigate potential threats to the resources that the web ACL protects. Results are paginated. Use the `NextMarker` value from the response to retrieve the next batch of results. Currently, this operation supports API Security Amazon Web Services Managed Rules.
 *
 * You can filter the results by time window, event category, resource, and API pattern, and sort them by start time, end time, or confidence.
 *
 * To retrieve the events for all of the web ACLs in your account, use ListEvents. To retrieve the full details of a single event, use GetEvent.
 */
export const listEventsByWebACL: API.OperationMethod<
  ListEventsByWebACLRequest & RegionInput,
  ListEventsByWebACLResponse,
  ListEventsByWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2208, __c69, 0) as any as S.Schema<ListEventsByWebACLRequest>,
  output: __S(2179, __c68, 3) as any as S.Schema<ListEventsByWebACLResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListEventsByWebACL",
  telemetry: TELEMETRY,
  span: "ListEventsByWebACL",
}));

export type ListIPSetsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves an array of IPSetSummary objects for the IP sets that you
 * manage.
 */
export const listIPSets: API.OperationMethod<
  ListIPSetsRequest & RegionInput,
  ListIPSetsResponse,
  ListIPSetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2240, __c70, 0) as any as S.Schema<ListIPSetsRequest>,
  output: __S(2241, __c70, 1) as any as S.Schema<ListIPSetsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListIPSets",
  telemetry: TELEMETRY,
  span: "ListIPSets",
}));

export type ListLoggingConfigurationsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves an array of your LoggingConfiguration objects.
 */
export const listLoggingConfigurations: API.OperationMethod<
  ListLoggingConfigurationsRequest & RegionInput,
  ListLoggingConfigurationsResponse,
  ListLoggingConfigurationsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2304, __c72, 0) as any as S.Schema<ListLoggingConfigurationsRequest>,
  output: __S(2306, __c72, 2) as any as S.Schema<ListLoggingConfigurationsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListLoggingConfigurations",
  telemetry: TELEMETRY,
  span: "ListLoggingConfigurations",
}));

export type ListManagedRuleSetsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves the managed rule sets that you own.
 *
 * This is intended for use only by vendors of managed rule sets. Vendors are Amazon Web Services and Amazon Web Services Marketplace sellers.
 *
 * Vendors, you can use the managed rule set APIs to provide controlled rollout of your versioned managed rule group offerings for your customers. The APIs are `ListManagedRuleSets`, `GetManagedRuleSet`, `PutManagedRuleSetVersions`, and `UpdateManagedRuleSetVersionExpiryDate`.
 */
export const listManagedRuleSets: API.OperationMethod<
  ListManagedRuleSetsRequest & RegionInput,
  ListManagedRuleSetsResponse,
  ListManagedRuleSetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2336, __c73, 0) as any as S.Schema<ListManagedRuleSetsRequest>,
  output: __S(2339, __c73, 3) as any as S.Schema<ListManagedRuleSetsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListManagedRuleSets",
  telemetry: TELEMETRY,
  span: "ListManagedRuleSets",
}));

export type ListMobileSdkReleasesError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves a list of the available releases for the mobile SDK and the specified device
 * platform.
 *
 * The mobile SDK is not generally available. Customers who have access to the mobile SDK can use it to establish and manage WAF tokens for use in HTTP(S) requests from a mobile device to WAF. For more information, see
 * WAF client application integration in the *WAF Developer Guide*.
 */
export const listMobileSdkReleases: API.OperationMethod<
  ListMobileSdkReleasesRequest & RegionInput,
  ListMobileSdkReleasesResponse,
  ListMobileSdkReleasesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2368, __c74, 0) as any as S.Schema<ListMobileSdkReleasesRequest>,
  output: __S(2371, __c74, 3) as any as S.Schema<ListMobileSdkReleasesResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListMobileSdkReleases",
  telemetry: TELEMETRY,
  span: "ListMobileSdkReleases",
}));

export type ListRegexPatternSetsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves an array of RegexPatternSetSummary objects for the regex
 * pattern sets that you manage.
 */
export const listRegexPatternSets: API.OperationMethod<
  ListRegexPatternSetsRequest & RegionInput,
  ListRegexPatternSetsResponse,
  ListRegexPatternSetsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2400, __c75, 0) as any as S.Schema<ListRegexPatternSetsRequest>,
  output: __S(2401, __c75, 1) as any as S.Schema<ListRegexPatternSetsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRegexPatternSets",
  telemetry: TELEMETRY,
  span: "ListRegexPatternSets",
}));

export type ListResourcesForWebACLError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves an array of the Amazon Resource Names (ARNs) for the resources that
 * are associated with the specified web ACL.
 *
 * For Amazon CloudFront, don't use this call. Instead, use the CloudFront call
 * `ListDistributionsByWebACLId`. For information, see ListDistributionsByWebACLId
 * in the *Amazon CloudFront API Reference*.
 *
 * **Required permissions for customer-managed IAM policies**
 *
 * This call requires permissions that are specific to the protected resource type.
 * For details, see Permissions for ListResourcesForWebACL in the *WAF Developer Guide*.
 */
export const listResourcesForWebACL: API.OperationMethod<
  ListResourcesForWebACLRequest & RegionInput,
  ListResourcesForWebACLResponse,
  ListResourcesForWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2432, __c76, 0) as any as S.Schema<ListResourcesForWebACLRequest>,
  output: __S(2433, __c76, 1) as any as S.Schema<ListResourcesForWebACLResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListResourcesForWebACL",
  telemetry: TELEMETRY,
  span: "ListResourcesForWebACL",
}));

export type ListRuleGroupsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves an array of RuleGroupSummary objects for the rule groups
 * that you manage.
 */
export const listRuleGroups: API.OperationMethod<
  ListRuleGroupsRequest & RegionInput,
  ListRuleGroupsResponse,
  ListRuleGroupsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2464, __c77, 0) as any as S.Schema<ListRuleGroupsRequest>,
  output: __S(2465, __c77, 1) as any as S.Schema<ListRuleGroupsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListRuleGroups",
  telemetry: TELEMETRY,
  span: "ListRuleGroups",
}));

export type ListSettlementRecordsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Retrieves individual settlement transaction records for monetization. Each record represents a single payment transaction between a client and your protected resource. This operation is only available for `CLOUDFRONT` scope. The maximum supported time window is 90 days. When no `CurrencyMode` filter is provided, results default to `REAL`. To retrieve test data, include a `CurrencyMode` filter with the value `TEST`.
 */
export const listSettlementRecords: API.OperationMethod<
  ListSettlementRecordsRequest & RegionInput,
  ListSettlementRecordsResponse,
  ListSettlementRecordsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2496, __c78, 0) as any as S.Schema<ListSettlementRecordsRequest>,
  output: __S(2499, __c78, 3) as any as S.Schema<ListSettlementRecordsResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSettlementRecords",
  telemetry: TELEMETRY,
  span: "ListSettlementRecords",
}));

export type ListTagsForResourceError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Retrieves the TagInfoForResource for the specified resource. Tags are
 * key:value pairs that you can use to categorize and manage your resources, for purposes like
 * billing. For example, you might set the tag key to "customer" and the value to the customer
 * name or ID. You can specify one or more tags to add to each Amazon Web Services resource, up to 50 tags
 * for a resource.
 *
 * You can tag the Amazon Web Services resources that you manage through WAF: web ACLs, rule
 * groups, IP sets, and regex pattern sets. You can't manage or view tags through the WAF
 * console.
 */
export const listTagsForResource: API.OperationMethod<
  ListTagsForResourceRequest & RegionInput,
  ListTagsForResourceResponse,
  ListTagsForResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2528, __c79, 0) as any as S.Schema<ListTagsForResourceRequest>,
  output: __S(2530, __c79, 2) as any as S.Schema<ListTagsForResourceResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTagsForResource",
  telemetry: TELEMETRY,
  span: "ListTagsForResource",
}));

export type ListWebACLsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | CommonErrors;
/**
 * Retrieves an array of WebACLSummary objects for the web ACLs that you
 * manage.
 */
export const listWebACLs: API.OperationMethod<
  ListWebACLsRequest & RegionInput,
  ListWebACLsResponse,
  ListWebACLsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2560, __c80, 0) as any as S.Schema<ListWebACLsRequest>,
  output: __S(2561, __c80, 1) as any as S.Schema<ListWebACLsResponse>,
  errors: [WAFInternalErrorException, WAFInvalidOperationException, WAFInvalidParameterException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListWebACLs",
  telemetry: TELEMETRY,
  span: "ListWebACLs",
}));

export type PutLoggingConfigurationError =
  | WAFFeatureNotIncludedInPricingPlanException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFLogDestinationPermissionIssueException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFServiceLinkedRoleErrorException
  | CommonErrors;
/**
 * Enables the specified LoggingConfiguration, to start logging from a
 * web ACL, according to the configuration provided.
 *
 * If you configure data protection for the web ACL, the protection applies to the data that WAF sends to the logs.
 *
 * This operation completely replaces any mutable specifications that you already have for a logging configuration with the ones that you provide to this call.
 *
 * To modify an existing logging configuration, do the following:
 *
 * - Retrieve it by calling GetLoggingConfiguration
 *
 * - Update its settings as needed
 *
 * - Provide the complete logging configuration specification to this call
 *
 * You can define one logging destination per web ACL.
 *
 * You can access information about the traffic that WAF inspects using the following
 * steps:
 *
 * - Create your logging destination. You can use an Amazon CloudWatch Logs log group, an Amazon Simple Storage Service (Amazon S3) bucket, or an Amazon Kinesis Data Firehose.
 *
 * The name that you give the destination must start with `aws-waf-logs-`. Depending on the type of destination, you might need to configure additional settings or permissions.
 *
 * For configuration requirements and pricing information for each destination type, see
 * Logging web ACL traffic
 * in the *WAF Developer Guide*.
 *
 * - Associate your logging destination to your web ACL using a
 * `PutLoggingConfiguration` request.
 *
 * When you successfully enable logging using a `PutLoggingConfiguration`
 * request, WAF creates an additional role or policy that is required to write
 * logs to the logging destination. For an Amazon CloudWatch Logs log group, WAF creates a resource policy on the log group.
 * For an Amazon S3 bucket, WAF creates a bucket policy. For an Amazon Kinesis Data Firehose, WAF creates a service-linked role.
 *
 * For additional information about web ACL logging, see
 * Logging web ACL traffic information
 * in the *WAF Developer Guide*.
 */
export const putLoggingConfiguration: API.OperationMethod<
  PutLoggingConfigurationRequest & RegionInput,
  PutLoggingConfigurationResponse,
  PutLoggingConfigurationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2592, __c81, 0) as any as S.Schema<PutLoggingConfigurationRequest>,
  output: __S(1472, __c46, 0) as any as S.Schema<PutLoggingConfigurationResponse>,
  errors: [
    WAFFeatureNotIncludedInPricingPlanException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFLogDestinationPermissionIssueException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFServiceLinkedRoleErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutLoggingConfiguration",
  telemetry: TELEMETRY,
  span: "PutLoggingConfiguration",
}));

export type PutManagedRuleSetVersionsError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | CommonErrors;
/**
 * Defines the versions of your managed rule set that you are offering to the customers.
 * Customers see your offerings as managed rule groups with versioning.
 *
 * This is intended for use only by vendors of managed rule sets. Vendors are Amazon Web Services and Amazon Web Services Marketplace sellers.
 *
 * Vendors, you can use the managed rule set APIs to provide controlled rollout of your versioned managed rule group offerings for your customers. The APIs are `ListManagedRuleSets`, `GetManagedRuleSet`, `PutManagedRuleSetVersions`, and `UpdateManagedRuleSetVersionExpiryDate`.
 *
 * Customers retrieve their managed rule group list by calling ListAvailableManagedRuleGroups. The name that you provide here for your
 * managed rule set is the name the customer sees for the corresponding managed rule group.
 * Customers can retrieve the available versions for a managed rule group by calling ListAvailableManagedRuleGroupVersions. You provide a rule group
 * specification for each version. For each managed rule set, you must specify a version that
 * you recommend using.
 *
 * To initiate the expiration of a managed rule group version, use UpdateManagedRuleSetVersionExpiryDate.
 */
export const putManagedRuleSetVersions: API.OperationMethod<
  PutManagedRuleSetVersionsRequest & RegionInput,
  PutManagedRuleSetVersionsResponse,
  PutManagedRuleSetVersionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2626, __c82, 2) as any as S.Schema<PutManagedRuleSetVersionsRequest>,
  output: __S(2656, __c83, 0) as any as S.Schema<PutManagedRuleSetVersionsResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutManagedRuleSetVersions",
  telemetry: TELEMETRY,
  span: "PutManagedRuleSetVersions",
}));

export type PutPermissionPolicyError =
  | WAFInternalErrorException
  | WAFInvalidParameterException
  | WAFInvalidPermissionPolicyException
  | WAFNonexistentItemException
  | CommonErrors;
/**
 * Use this to share a rule group with other accounts.
 *
 * This action attaches an IAM policy to the specified resource. You must be the owner of the rule group to perform this operation.
 *
 * This action is subject to the following restrictions:
 *
 * - You can attach only one policy with each `PutPermissionPolicy`
 * request.
 *
 * - The ARN in the request must be a valid WAF RuleGroup ARN and the
 * rule group must exist in the same Region.
 *
 * - The user making the request must be the owner of the rule group.
 *
 * If a rule group has been shared with your account, you can access it through the call `GetRuleGroup`,
 * and you can reference it in `CreateWebACL` and `UpdateWebACL`.
 * Rule groups that are shared with you don't appear in your WAF console rule groups listing.
 */
export const putPermissionPolicy: API.OperationMethod<
  PutPermissionPolicyRequest & RegionInput,
  PutPermissionPolicyResponse,
  PutPermissionPolicyError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2688, __c84, 0) as any as S.Schema<PutPermissionPolicyRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<PutPermissionPolicyResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidParameterException,
    WAFInvalidPermissionPolicyException,
    WAFNonexistentItemException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutPermissionPolicy",
  telemetry: TELEMETRY,
  span: "PutPermissionPolicy",
}));

export type TagResourceError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Associates tags with the specified Amazon Web Services resource. Tags are key:value pairs that you can
 * use to categorize and manage your resources, for purposes like billing. For example, you
 * might set the tag key to "customer" and the value to the customer name or ID. You can
 * specify one or more tags to add to each Amazon Web Services resource, up to 50 tags for a
 * resource.
 *
 * You can tag the Amazon Web Services resources that you manage through WAF: web ACLs, rule
 * groups, IP sets, and regex pattern sets. You can't manage or view tags through the WAF
 * console.
 */
export const tagResource: API.OperationMethod<
  TagResourceRequest & RegionInput,
  TagResourceResponse,
  TagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2720, __c85, 0) as any as S.Schema<TagResourceRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<TagResourceResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "TagResource",
  telemetry: TELEMETRY,
  span: "TagResource",
}));

export type UntagResourceError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFTagOperationException
  | WAFTagOperationInternalErrorException
  | CommonErrors;
/**
 * Disassociates tags from an Amazon Web Services resource. Tags are key:value pairs that you can
 * associate with Amazon Web Services resources. For example, the tag key might be "customer" and the tag
 * value might be "companyA." You can specify one or more tags to add to each container. You
 * can add up to 50 tags to each Amazon Web Services resource.
 */
export const untagResource: API.OperationMethod<
  UntagResourceRequest & RegionInput,
  UntagResourceResponse,
  UntagResourceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2752, __c86, 0) as any as S.Schema<UntagResourceRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<UntagResourceResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFTagOperationException,
    WAFTagOperationInternalErrorException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UntagResource",
  telemetry: TELEMETRY,
  span: "UntagResource",
}));

export type UpdateIPSetError =
  | WAFDuplicateItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | CommonErrors;
/**
 * Updates the specified IPSet.
 *
 * This operation completely replaces the mutable specifications that you already have for the IP set with the ones that you provide to this call.
 *
 * To modify an IP set, do the following:
 *
 * - Retrieve it by calling GetIPSet
 *
 * - Update its settings as needed
 *
 * - Provide the complete IP set specification to this call
 *
 * **Temporary inconsistencies during updates**
 *
 * When you create or change a web ACL or other WAF resources, the changes take a small amount of time to propagate to all areas where the resources are stored. The propagation time can be from a few seconds to a number of minutes.
 *
 * The following are examples of the temporary inconsistencies that you might notice during change propagation:
 *
 * - After you create a web ACL, if you try to associate it with a resource, you might get an exception indicating that the web ACL is unavailable.
 *
 * - After you add a rule group to a web ACL, the new rule group rules might be in effect in one area where the web ACL is used and not in another.
 *
 * - After you change a rule action setting, you might see the old action in some places and the new action in others.
 *
 * - After you add an IP address to an IP set that is in use in a blocking rule, the new address might be blocked in one area while still allowed in another.
 */
export const updateIPSet: API.OperationMethod<
  UpdateIPSetRequest & RegionInput,
  UpdateIPSetResponse,
  UpdateIPSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2784, __c87, 0) as any as S.Schema<UpdateIPSetRequest>,
  output: __S(2656, __c83, 0) as any as S.Schema<UpdateIPSetResponse>,
  errors: [
    WAFDuplicateItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateIPSet",
  telemetry: TELEMETRY,
  span: "UpdateIPSet",
}));

export type UpdateManagedRuleSetVersionExpiryDateError =
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | CommonErrors;
/**
 * Updates the expiration information for your managed rule set. Use this to initiate the
 * expiration of a managed rule group version. After you initiate expiration for a version,
 * WAF excludes it from the response to ListAvailableManagedRuleGroupVersions for the managed rule group.
 *
 * This is intended for use only by vendors of managed rule sets. Vendors are Amazon Web Services and Amazon Web Services Marketplace sellers.
 *
 * Vendors, you can use the managed rule set APIs to provide controlled rollout of your versioned managed rule group offerings for your customers. The APIs are `ListManagedRuleSets`, `GetManagedRuleSet`, `PutManagedRuleSetVersions`, and `UpdateManagedRuleSetVersionExpiryDate`.
 */
export const updateManagedRuleSetVersionExpiryDate: API.OperationMethod<
  UpdateManagedRuleSetVersionExpiryDateRequest & RegionInput,
  UpdateManagedRuleSetVersionExpiryDateResponse,
  UpdateManagedRuleSetVersionExpiryDateError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2816, __c88, 0) as any as S.Schema<UpdateManagedRuleSetVersionExpiryDateRequest>,
  output: __S(2817, __c88, 1) as any as S.Schema<UpdateManagedRuleSetVersionExpiryDateResponse>,
  errors: [
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateManagedRuleSetVersionExpiryDate",
  telemetry: TELEMETRY,
  span: "UpdateManagedRuleSetVersionExpiryDate",
}));

export type UpdateRegexPatternSetError =
  | WAFDuplicateItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | CommonErrors;
/**
 * Updates the specified RegexPatternSet.
 *
 * This operation completely replaces the mutable specifications that you already have for the regex pattern set with the ones that you provide to this call.
 *
 * To modify a regex pattern set, do the following:
 *
 * - Retrieve it by calling GetRegexPatternSet
 *
 * - Update its settings as needed
 *
 * - Provide the complete regex pattern set specification to this call
 *
 * **Temporary inconsistencies during updates**
 *
 * When you create or change a web ACL or other WAF resources, the changes take a small amount of time to propagate to all areas where the resources are stored. The propagation time can be from a few seconds to a number of minutes.
 *
 * The following are examples of the temporary inconsistencies that you might notice during change propagation:
 *
 * - After you create a web ACL, if you try to associate it with a resource, you might get an exception indicating that the web ACL is unavailable.
 *
 * - After you add a rule group to a web ACL, the new rule group rules might be in effect in one area where the web ACL is used and not in another.
 *
 * - After you change a rule action setting, you might see the old action in some places and the new action in others.
 *
 * - After you add an IP address to an IP set that is in use in a blocking rule, the new address might be blocked in one area while still allowed in another.
 */
export const updateRegexPatternSet: API.OperationMethod<
  UpdateRegexPatternSetRequest & RegionInput,
  UpdateRegexPatternSetResponse,
  UpdateRegexPatternSetError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2848, __c89, 0) as any as S.Schema<UpdateRegexPatternSetRequest>,
  output: __S(2656, __c83, 0) as any as S.Schema<UpdateRegexPatternSetResponse>,
  errors: [
    WAFDuplicateItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRegexPatternSet",
  telemetry: TELEMETRY,
  span: "UpdateRegexPatternSet",
}));

export type UpdateRuleGroupError =
  | WAFConfigurationWarningException
  | WAFDuplicateItemException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFSubscriptionNotFoundException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Updates the specified RuleGroup.
 *
 * This operation completely replaces the mutable specifications that you already have for the rule group with the ones that you provide to this call.
 *
 * To modify a rule group, do the following:
 *
 * - Retrieve it by calling GetRuleGroup
 *
 * - Update its settings as needed
 *
 * - Provide the complete rule group specification to this call
 *
 * A rule group defines a collection of rules to inspect and control web requests that you can use in a WebACL. When you create a rule group, you define an immutable capacity limit. If you update a rule group, you must stay within the capacity. This allows others to reuse the rule group with confidence in its capacity requirements.
 *
 * **Temporary inconsistencies during updates**
 *
 * When you create or change a web ACL or other WAF resources, the changes take a small amount of time to propagate to all areas where the resources are stored. The propagation time can be from a few seconds to a number of minutes.
 *
 * The following are examples of the temporary inconsistencies that you might notice during change propagation:
 *
 * - After you create a web ACL, if you try to associate it with a resource, you might get an exception indicating that the web ACL is unavailable.
 *
 * - After you add a rule group to a web ACL, the new rule group rules might be in effect in one area where the web ACL is used and not in another.
 *
 * - After you change a rule action setting, you might see the old action in some places and the new action in others.
 *
 * - After you add an IP address to an IP set that is in use in a blocking rule, the new address might be blocked in one area while still allowed in another.
 */
export const updateRuleGroup: API.OperationMethod<
  UpdateRuleGroupRequest & RegionInput,
  UpdateRuleGroupResponse,
  UpdateRuleGroupError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2880, __c90, 0) as any as S.Schema<UpdateRuleGroupRequest>,
  output: __S(2656, __c83, 0) as any as S.Schema<UpdateRuleGroupResponse>,
  errors: [
    WAFConfigurationWarningException,
    WAFDuplicateItemException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFSubscriptionNotFoundException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateRuleGroup",
  telemetry: TELEMETRY,
  span: "UpdateRuleGroup",
}));

export type UpdateWebACLError =
  | WAFConfigurationWarningException
  | WAFDuplicateItemException
  | WAFExpiredManagedRuleGroupVersionException
  | WAFFeatureNotIncludedInPricingPlanException
  | WAFInternalErrorException
  | WAFInvalidOperationException
  | WAFInvalidParameterException
  | WAFInvalidResourceException
  | WAFLimitsExceededException
  | WAFNonexistentItemException
  | WAFOptimisticLockException
  | WAFSubscriptionNotFoundException
  | WAFUnavailableEntityException
  | CommonErrors;
/**
 * Updates the specified WebACL. While updating a web ACL, WAF provides
 * continuous coverage to the resources that you have associated with the web ACL.
 *
 * This operation completely replaces the mutable specifications that you already have for the web ACL with the ones that you provide to this call.
 *
 * To modify a web ACL, do the following:
 *
 * - Retrieve it by calling GetWebACL
 *
 * - Update its settings as needed
 *
 * - Provide the complete web ACL specification to this call
 *
 * A web ACL defines a collection of rules to use to inspect and control web requests. Each rule has a statement that defines what to look for in web requests and an action that WAF applies to requests that match the statement. In the web ACL, you assign a default action to take (allow, block) for any request that does not match any of the rules. The rules in a web ACL can be a combination of the types Rule, RuleGroup, and managed rule group. You can associate a web ACL with one or more Amazon Web Services resources to protect. The resource types include Amazon CloudFront distribution, Amazon API Gateway REST API, Application Load Balancer, Elastic Load Balancing for Envoy proxy, AppSync GraphQL API, Amazon Cognito user pool, App Runner service, Amplify application, Amazon Web Services Amplify Gen 3 application, Amazon Web Services Verified Access instance, and Amazon Bedrock AgentCore Gateway.
 *
 * **Temporary inconsistencies during updates**
 *
 * When you create or change a web ACL or other WAF resources, the changes take a small amount of time to propagate to all areas where the resources are stored. The propagation time can be from a few seconds to a number of minutes.
 *
 * The following are examples of the temporary inconsistencies that you might notice during change propagation:
 *
 * - After you create a web ACL, if you try to associate it with a resource, you might get an exception indicating that the web ACL is unavailable.
 *
 * - After you add a rule group to a web ACL, the new rule group rules might be in effect in one area where the web ACL is used and not in another.
 *
 * - After you change a rule action setting, you might see the old action in some places and the new action in others.
 *
 * - After you add an IP address to an IP set that is in use in a blocking rule, the new address might be blocked in one area while still allowed in another.
 */
export const updateWebACL: API.OperationMethod<
  UpdateWebACLRequest & RegionInput,
  UpdateWebACLResponse,
  UpdateWebACLError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(2912, __c91, 0) as any as S.Schema<UpdateWebACLRequest>,
  output: __S(2656, __c83, 0) as any as S.Schema<UpdateWebACLResponse>,
  errors: [
    WAFConfigurationWarningException,
    WAFDuplicateItemException,
    WAFExpiredManagedRuleGroupVersionException,
    WAFFeatureNotIncludedInPricingPlanException,
    WAFInternalErrorException,
    WAFInvalidOperationException,
    WAFInvalidParameterException,
    WAFInvalidResourceException,
    WAFLimitsExceededException,
    WAFNonexistentItemException,
    WAFOptimisticLockException,
    WAFSubscriptionNotFoundException,
    WAFUnavailableEntityException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "UpdateWebACL",
  telemetry: TELEMETRY,
  span: "UpdateWebACL",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WebACLArn: S.String, ResourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "AssociateWebACLRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({}).pipe(ns)).annotate({
        identifier: "AssociateWebACLResponse",
      });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Scope: S.String, Rules: __S(374, __c11, 22) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CheckCapacityRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Capacity: S.optional(S.Number) }).pipe(ns)).annotate({
        identifier: "CheckCapacityResponse",
      });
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
      return S.suspend(() => S.Struct({ RegexString: S.optional(S.String) })).annotate({
        identifier: "Regex",
      });
    case 1:
      return S.Array(__S(128, __c4, 0));
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String, Value: S.String })).annotate({
        identifier: "CustomHTTPHeader",
      });
    case 1:
      return S.Array(__S(160, __c5, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ResponseCode: S.Number,
          CustomResponseBodyKey: S.optional(S.String),
          ResponseHeaders: S.optional(__S(161, __c5, 1)),
        }),
      ).annotate({ identifier: "CustomResponse" });
    case 3:
      return S.suspend(() => S.Struct({ CustomResponse: S.optional(__S(162, __c5, 2)) })).annotate({
        identifier: "BlockAction",
      });
    case 4:
      return S.suspend(() => S.Struct({ InsertHeaders: __S(161, __c5, 1) })).annotate({
        identifier: "CustomRequestHandling",
      });
    case 5:
      return S.suspend(() =>
        S.Struct({ CustomRequestHandling: S.optional(__S(164, __c5, 4)) }),
      ).annotate({ identifier: "AllowAction" });
    case 6:
      return S.suspend(() => S.Struct({ PriceMultiplier: S.optional(S.String) })).annotate({
        identifier: "MonetizeAction",
      });
    case 7:
      return S.suspend(() =>
        S.Struct({
          Block: S.optional(__S(163, __c5, 3)),
          Allow: S.optional(__S(165, __c5, 5)),
          Count: S.optional(__S(165, __c5, 5)),
          Captcha: S.optional(__S(165, __c5, 5)),
          Challenge: S.optional(__S(165, __c5, 5)),
          Monetize: S.optional(__S(166, __c5, 6)),
        }),
      ).annotate({ identifier: "RuleAction" });
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String })).annotate({ identifier: "SingleHeader" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({ identifier: "AllQueryArguments" });
    case 1:
      return S.suspend(() => S.Struct({ OversizeHandling: S.optional(S.String) })).annotate({
        identifier: "Body",
      });
    case 2:
      return S.suspend(() =>
        S.Struct({
          All: S.optional(__S(224, __c7, 0)),
          IncludedPaths: S.optional(__S(96, __c3, 0)),
        }),
      ).annotate({ identifier: "JsonMatchPattern" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          MatchPattern: __S(226, __c7, 2),
          MatchScope: S.String,
          InvalidFallbackBehavior: S.optional(S.String),
          OversizeHandling: S.optional(S.String),
        }),
      ).annotate({ identifier: "JsonBody" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          All: S.optional(__S(224, __c7, 0)),
          IncludedHeaders: S.optional(__S(96, __c3, 0)),
          ExcludedHeaders: S.optional(__S(96, __c3, 0)),
        }),
      ).annotate({ identifier: "HeaderMatchPattern" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          MatchPattern: __S(228, __c7, 4),
          MatchScope: S.String,
          OversizeHandling: S.String,
        }),
      ).annotate({ identifier: "Headers" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          All: S.optional(__S(224, __c7, 0)),
          IncludedCookies: S.optional(__S(96, __c3, 0)),
          ExcludedCookies: S.optional(__S(96, __c3, 0)),
        }),
      ).annotate({ identifier: "CookieMatchPattern" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          MatchPattern: __S(230, __c7, 6),
          MatchScope: S.String,
          OversizeHandling: S.String,
        }),
      ).annotate({ identifier: "Cookies" });
    case 8:
      return S.suspend(() => S.Struct({ OversizeHandling: S.String })).annotate({
        identifier: "HeaderOrder",
      });
    case 9:
      return S.suspend(() => S.Struct({ FallbackBehavior: S.String })).annotate({
        identifier: "JA3Fingerprint",
      });
    case 10:
      return S.suspend(() => S.Struct({ FallbackBehavior: S.optional(S.String) })).annotate({
        identifier: "UriFragment",
      });
    case 11:
      return S.suspend(() =>
        S.Struct({
          SingleHeader: S.optional(__S(192, __c6, 0)),
          SingleQueryArgument: S.optional(__S(192, __c6, 0)),
          AllQueryArguments: S.optional(__S(224, __c7, 0)),
          UriPath: S.optional(__S(224, __c7, 0)),
          QueryString: S.optional(__S(224, __c7, 0)),
          Body: S.optional(__S(225, __c7, 1)),
          Method: S.optional(__S(224, __c7, 0)),
          JsonBody: S.optional(__S(227, __c7, 3)),
          Headers: S.optional(__S(229, __c7, 5)),
          Cookies: S.optional(__S(231, __c7, 7)),
          HeaderOrder: S.optional(__S(232, __c7, 8)),
          JA3Fingerprint: S.optional(__S(233, __c7, 9)),
          JA4Fingerprint: S.optional(__S(233, __c7, 9)),
          UriFragment: S.optional(__S(234, __c7, 10)),
        }),
      ).annotate({ identifier: "FieldToMatch" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(192, __c6, 0));
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Priority: S.Number, Type: S.String })).annotate({
        identifier: "TextTransformation",
      });
    case 1:
      return S.Array(__S(320, __c10, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          SearchString: T.Blob,
          FieldToMatch: __S(235, __c7, 11),
          TextTransformations: __S(321, __c10, 1),
          PreParseTextTransformations: S.optional(__S(321, __c10, 1)),
          PositionalConstraint: S.String,
        }),
      ).annotate({ identifier: "ByteMatchStatement" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          FieldToMatch: __S(235, __c7, 11),
          TextTransformations: __S(321, __c10, 1),
          PreParseTextTransformations: S.optional(__S(321, __c10, 1)),
          SensitivityLevel: S.optional(S.String),
        }),
      ).annotate({ identifier: "SqliMatchStatement" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          FieldToMatch: __S(235, __c7, 11),
          TextTransformations: __S(321, __c10, 1),
          PreParseTextTransformations: S.optional(__S(321, __c10, 1)),
        }),
      ).annotate({ identifier: "XssMatchStatement" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          FieldToMatch: __S(235, __c7, 11),
          ComparisonOperator: S.String,
          Size: S.Number,
          TextTransformations: __S(321, __c10, 1),
          PreParseTextTransformations: S.optional(__S(321, __c10, 1)),
        }),
      ).annotate({ identifier: "SizeConstraintStatement" });
    case 6:
      return S.suspend(() =>
        S.Struct({ HeaderName: S.String, FallbackBehavior: S.String }),
      ).annotate({ identifier: "ForwardedIPConfig" });
    case 7:
      return S.suspend(() =>
        S.Struct({
          CountryCodes: S.optional(__S(288, __c9, 0)),
          ForwardedIPConfig: S.optional(__S(326, __c10, 6)),
        }),
      ).annotate({ identifier: "GeoMatchStatement" });
    case 8:
      return S.suspend(() => S.Struct({ Name: S.String, ActionToUse: __S(167, __c5, 7) })).annotate(
        { identifier: "RuleActionOverride" },
      );
    case 9:
      return S.Array(__S(328, __c10, 8));
    case 10:
      return S.suspend(() =>
        S.Struct({
          ARN: S.String,
          ExcludedRules: S.optional(__S(256, __c8, 0)),
          RuleActionOverrides: S.optional(__S(329, __c10, 9)),
        }),
      ).annotate({ identifier: "RuleGroupReferenceStatement" });
    case 11:
      return S.suspend(() =>
        S.Struct({ HeaderName: S.String, FallbackBehavior: S.String, Position: S.String }),
      ).annotate({ identifier: "IPSetForwardedIPConfig" });
    case 12:
      return S.suspend(() =>
        S.Struct({ ARN: S.String, IPSetForwardedIPConfig: S.optional(__S(331, __c10, 11)) }),
      ).annotate({ identifier: "IPSetReferenceStatement" });
    case 13:
      return S.suspend(() =>
        S.Struct({
          ARN: S.String,
          FieldToMatch: __S(235, __c7, 11),
          TextTransformations: __S(321, __c10, 1),
          PreParseTextTransformations: S.optional(__S(321, __c10, 1)),
        }),
      ).annotate({ identifier: "RegexPatternSetReferenceStatement" });
    case 14:
      return S.suspend(() =>
        S.Struct({ Name: S.String, TextTransformations: __S(321, __c10, 1) }),
      ).annotate({ identifier: "RateLimitHeader" });
    case 15:
      return S.suspend(() => S.Struct({ TextTransformations: __S(321, __c10, 1) })).annotate({
        identifier: "RateLimitQueryString",
      });
    case 16:
      return S.suspend(() => S.Struct({ Namespace: S.String })).annotate({
        identifier: "RateLimitLabelNamespace",
      });
    case 17:
      return S.suspend(() =>
        S.Struct({
          Header: S.optional(__S(334, __c10, 14)),
          Cookie: S.optional(__S(334, __c10, 14)),
          QueryArgument: S.optional(__S(334, __c10, 14)),
          QueryString: S.optional(__S(335, __c10, 15)),
          HTTPMethod: S.optional(__S(224, __c7, 0)),
          ForwardedIP: S.optional(__S(224, __c7, 0)),
          IP: S.optional(__S(224, __c7, 0)),
          LabelNamespace: S.optional(__S(336, __c10, 16)),
          UriPath: S.optional(__S(335, __c10, 15)),
          JA3Fingerprint: S.optional(__S(233, __c7, 9)),
          JA4Fingerprint: S.optional(__S(233, __c7, 9)),
          ASN: S.optional(__S(224, __c7, 0)),
        }),
      ).annotate({ identifier: "RateBasedStatementCustomKey" });
    case 18:
      return S.Array(__S(337, __c10, 17));
    case 19:
      return S.suspend(() =>
        S.Struct({
          Limit: S.Number,
          EvaluationWindowSec: S.optional(S.Number),
          AggregateKeyType: S.String,
          ScopeDownStatement: S.optional(
            S.suspend((): S.Schema<Statement> => __S(368, __c11, 16)).annotate({
              identifier: "Statement",
            }),
          ),
          ForwardedIPConfig: S.optional(__S(326, __c10, 6)),
          CustomKeys: S.optional(__S(338, __c10, 18)),
        }),
      ).annotate({ identifier: "RateBasedStatement" });
    case 20:
      return S.Array(
        /*@__PURE__*/ S.suspend((): S.Schema<Statement> => __S(368, __c11, 16)).annotate({
          identifier: "Statement",
        }),
      );
    case 21:
      return S.suspend(() =>
        S.Struct({
          Statements: S.suspend(() => __S(340, __c10, 20)).annotate({ identifier: "Statements" }),
        }),
      ).annotate({ identifier: "AndStatement" });
    case 22:
      return S.suspend(() =>
        S.Struct({
          Statement: S.suspend((): S.Schema<Statement> => __S(368, __c11, 16)).annotate({
            identifier: "Statement",
          }),
        }),
      ).annotate({ identifier: "NotStatement" });
    case 23:
      return S.suspend(() => S.Struct({ Identifier: S.String })).annotate({
        identifier: "UsernameField",
      });
    case 24:
      return S.suspend(() =>
        S.Struct({ InspectionLevel: S.String, EnableMachineLearning: S.optional(S.Boolean) }),
      ).annotate({ identifier: "AWSManagedRulesBotControlRuleSet" });
    case 25:
      return S.suspend(() =>
        S.Struct({
          PayloadType: S.String,
          UsernameField: __S(343, __c10, 23),
          PasswordField: __S(343, __c10, 23),
        }),
      ).annotate({ identifier: "RequestInspection" });
    case 26:
      return S.Array(S.Number);
    case 27:
      return S.suspend(() =>
        S.Struct({ SuccessCodes: __S(346, __c10, 26), FailureCodes: __S(346, __c10, 26) }),
      ).annotate({ identifier: "ResponseInspectionStatusCode" });
    case 28:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          SuccessValues: __S(96, __c3, 0),
          FailureValues: __S(96, __c3, 0),
        }),
      ).annotate({ identifier: "ResponseInspectionHeader" });
    case 29:
      return S.suspend(() =>
        S.Struct({ SuccessStrings: __S(96, __c3, 0), FailureStrings: __S(96, __c3, 0) }),
      ).annotate({ identifier: "ResponseInspectionBodyContains" });
    case 30:
      return S.suspend(() =>
        S.Struct({
          Identifier: S.String,
          SuccessValues: __S(96, __c3, 0),
          FailureValues: __S(96, __c3, 0),
        }),
      ).annotate({ identifier: "ResponseInspectionJson" });
    case 31:
      return S.suspend(() =>
        S.Struct({
          StatusCode: S.optional(__S(347, __c10, 27)),
          Header: S.optional(__S(348, __c10, 28)),
          BodyContains: S.optional(__S(349, __c10, 29)),
          Json: S.optional(__S(350, __c10, 30)),
        }),
      ).annotate({ identifier: "ResponseInspection" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          LoginPath: S.String,
          RequestInspection: S.optional(__S(345, __c10, 25)),
          ResponseInspection: S.optional(__S(351, __c10, 31)),
          EnableRegexInPath: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AWSManagedRulesATPRuleSet" });
    case 1:
      return S.Array(__S(343, __c10, 23));
    case 2:
      return S.suspend(() =>
        S.Struct({
          PayloadType: S.String,
          UsernameField: S.optional(__S(343, __c10, 23)),
          PasswordField: S.optional(__S(343, __c10, 23)),
          EmailField: S.optional(__S(343, __c10, 23)),
          PhoneNumberFields: S.optional(__S(353, __c11, 1)),
          AddressFields: S.optional(__S(353, __c11, 1)),
        }),
      ).annotate({ identifier: "RequestInspectionACFP" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          CreationPath: S.String,
          RegistrationPagePath: S.String,
          RequestInspection: __S(354, __c11, 2),
          ResponseInspection: S.optional(__S(351, __c10, 31)),
          EnableRegexInPath: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "AWSManagedRulesACFPRuleSet" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          UsageOfAction: S.String,
          Sensitivity: S.optional(S.String),
          ExemptUriRegularExpressions: S.optional(__S(129, __c4, 1)),
        }),
      ).annotate({ identifier: "ClientSideAction" });
    case 5:
      return S.suspend(() => S.Struct({ Challenge: __S(356, __c11, 4) })).annotate({
        identifier: "ClientSideActionConfig",
      });
    case 6:
      return S.suspend(() =>
        S.Struct({
          ClientSideActionConfig: __S(357, __c11, 5),
          SensitivityToBlock: S.optional(S.String),
        }),
      ).annotate({ identifier: "AWSManagedRulesAntiDDoSRuleSet" });
    case 7:
      return S.suspend(() => S.Struct({ RoleArn: S.String })).annotate({
        identifier: "BedrockGuardrailsRequestOnly",
      });
    case 8:
      return S.suspend(() =>
        S.Struct({
          Disable: S.optional(__S(224, __c7, 0)),
          ProtectRequestOnly: S.optional(__S(359, __c11, 7)),
          ProtectRequestAndResponse: S.optional(__S(359, __c11, 7)),
        }),
      ).annotate({ identifier: "BedrockGuardrails" });
    case 9:
      return S.suspend(() => S.Struct({ BedrockGuardrails: __S(360, __c11, 8) })).annotate({
        identifier: "AWSManagedRulesAISecurityRuleSet",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({
          LoginPath: S.optional(S.String),
          PayloadType: S.optional(S.String),
          UsernameField: S.optional(__S(343, __c10, 23)),
          PasswordField: S.optional(__S(343, __c10, 23)),
          AWSManagedRulesBotControlRuleSet: S.optional(__S(344, __c10, 24)),
          AWSManagedRulesATPRuleSet: S.optional(__S(352, __c11, 0)),
          AWSManagedRulesACFPRuleSet: S.optional(__S(355, __c11, 3)),
          AWSManagedRulesAntiDDoSRuleSet: S.optional(__S(358, __c11, 6)),
          AWSManagedRulesAISecurityRuleSet: S.optional(__S(361, __c11, 9)),
        }),
      ).annotate({ identifier: "ManagedRuleGroupConfig" });
    case 11:
      return S.Array(__S(362, __c11, 10));
    case 12:
      return S.suspend(() =>
        S.Struct({
          VendorName: S.String,
          Name: S.String,
          Version: S.optional(S.String),
          ExcludedRules: S.optional(__S(256, __c8, 0)),
          ScopeDownStatement: S.optional(
            S.suspend((): S.Schema<Statement> => __S(368, __c11, 16)).annotate({
              identifier: "Statement",
            }),
          ),
          ManagedRuleGroupConfigs: S.optional(__S(363, __c11, 11)),
          RuleActionOverrides: S.optional(__S(329, __c10, 9)),
        }),
      ).annotate({ identifier: "ManagedRuleGroupStatement" });
    case 13:
      return S.suspend(() => S.Struct({ Scope: S.String, Key: S.String })).annotate({
        identifier: "LabelMatchStatement",
      });
    case 14:
      return S.suspend(() =>
        S.Struct({
          RegexString: S.String,
          FieldToMatch: __S(235, __c7, 11),
          TextTransformations: __S(321, __c10, 1),
          PreParseTextTransformations: S.optional(__S(321, __c10, 1)),
        }),
      ).annotate({ identifier: "RegexMatchStatement" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          AsnList: __S(346, __c10, 26),
          ForwardedIPConfig: S.optional(__S(326, __c10, 6)),
        }),
      ).annotate({ identifier: "AsnMatchStatement" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          ByteMatchStatement: S.optional(__S(322, __c10, 2)),
          SqliMatchStatement: S.optional(__S(323, __c10, 3)),
          XssMatchStatement: S.optional(__S(324, __c10, 4)),
          SizeConstraintStatement: S.optional(__S(325, __c10, 5)),
          GeoMatchStatement: S.optional(__S(327, __c10, 7)),
          RuleGroupReferenceStatement: S.optional(__S(330, __c10, 10)),
          IPSetReferenceStatement: S.optional(__S(332, __c10, 12)),
          RegexPatternSetReferenceStatement: S.optional(__S(333, __c10, 13)),
          RateBasedStatement: S.optional(
            S.suspend((): S.Schema<RateBasedStatement> => __S(339, __c10, 19)).annotate({
              identifier: "RateBasedStatement",
            }),
          ),
          AndStatement: S.optional(
            S.suspend((): S.Schema<AndStatement> => __S(341, __c10, 21)).annotate({
              identifier: "AndStatement",
            }),
          ),
          OrStatement: S.optional(
            S.suspend((): S.Schema<OrStatement> => __S(341, __c10, 21)).annotate({
              identifier: "OrStatement",
            }),
          ),
          NotStatement: S.optional(
            S.suspend((): S.Schema<NotStatement> => __S(342, __c10, 22)).annotate({
              identifier: "NotStatement",
            }),
          ),
          ManagedRuleGroupStatement: S.optional(
            S.suspend((): S.Schema<ManagedRuleGroupStatement> => __S(364, __c11, 12)).annotate({
              identifier: "ManagedRuleGroupStatement",
            }),
          ),
          LabelMatchStatement: S.optional(__S(365, __c11, 13)),
          RegexMatchStatement: S.optional(__S(366, __c11, 14)),
          AsnMatchStatement: S.optional(__S(367, __c11, 15)),
        }),
      ).annotate({ identifier: "Statement" });
    case 17:
      return S.suspend(() =>
        S.Struct({ Count: S.optional(__S(165, __c5, 5)), None: S.optional(__S(224, __c7, 0)) }),
      ).annotate({ identifier: "OverrideAction" });
    case 18:
      return S.suspend(() =>
        S.Struct({
          SampledRequestsEnabled: S.Boolean,
          CloudWatchMetricsEnabled: S.Boolean,
          MetricName: S.String,
        }),
      ).annotate({ identifier: "VisibilityConfig" });
    case 19:
      return S.suspend(() => S.Struct({ ImmunityTime: S.Number })).annotate({
        identifier: "ImmunityTimeProperty",
      });
    case 20:
      return S.suspend(() =>
        S.Struct({ ImmunityTimeProperty: S.optional(__S(371, __c11, 19)) }),
      ).annotate({ identifier: "CaptchaConfig" });
    case 21:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Priority: S.Number,
          Statement: __S(368, __c11, 16),
          Action: S.optional(__S(167, __c5, 7)),
          OverrideAction: S.optional(__S(369, __c11, 17)),
          RuleLabels: S.optional(__S(256, __c8, 0)),
          VisibilityConfig: __S(370, __c11, 18),
          CaptchaConfig: S.optional(__S(372, __c11, 20)),
          ChallengeConfig: S.optional(__S(372, __c11, 20)),
        }),
      ).annotate({ identifier: "Rule" });
    case 22:
      return S.Array(__S(373, __c11, 21));
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Scope: S.String, TokenDomains: __S(96, __c3, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "CreateAPIKeyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ APIKey: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "CreateAPIKeyResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Description: S.optional(S.String),
          IPAddressVersion: S.String,
          Addresses: __S(96, __c3, 0),
          Tags: S.optional(__S(481, __c15, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateIPSetRequest" });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Summary: S.optional(__S(512, __c16, 0)) }).pipe(ns),
      ).annotate({ identifier: "CreateIPSetResponse" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Key: S.String, Value: S.String })).annotate({
        identifier: "Tag",
      });
    case 1:
      return S.Array(__S(480, __c15, 0));
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Id: S.optional(S.String),
          Description: S.optional(S.String),
          LockToken: S.optional(S.String),
          ARN: S.optional(S.String),
        }),
      ).annotate({ identifier: "IPSetSummary" });
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Description: S.optional(S.String),
          RegularExpressionList: __S(129, __c4, 1),
          Tags: S.optional(__S(481, __c15, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRegexPatternSetRequest" });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Capacity: S.Number,
          Description: S.optional(S.String),
          Rules: S.optional(__S(374, __c11, 22)),
          VisibilityConfig: __S(370, __c11, 18),
          Tags: S.optional(__S(481, __c15, 1)),
          CustomResponseBodies: S.optional(__S(609, __c19, 1)),
          MonetizationConfig: S.optional(__S(619, __c19, 11)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateRuleGroupRequest" });
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ ContentType: S.String, Content: S.String })).annotate({
        identifier: "CustomResponseBody",
      });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(608, __c19, 0).pipe(S.optional));
    case 2:
      return S.suspend(() => S.Struct({ Amount: S.String, Currency: S.String })).annotate({
        identifier: "Price",
      });
    case 3:
      return S.Array(__S(610, __c19, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({ Chain: S.String, WalletAddress: S.String, Prices: __S(611, __c19, 3) }),
      ).annotate({ identifier: "PaymentNetwork" });
    case 5:
      return S.Array(__S(612, __c19, 4));
    case 6:
      return S.suspend(() => S.Struct({ PaymentNetworks: __S(613, __c19, 5) })).annotate({
        identifier: "CryptoConfig",
      });
    case 7:
      return S.suspend(() => S.Struct({ Chain: S.String, Prices: __S(611, __c19, 3) })).annotate({
        identifier: "ConnectedAccountChainConfig",
      });
    case 8:
      return S.Array(__S(615, __c19, 7));
    case 9:
      return S.suspend(() =>
        S.Struct({ ConnectedAccountArn: S.String, PaymentNetworks: __S(616, __c19, 8) }),
      ).annotate({ identifier: "ConnectedAccountConfig" });
    case 10:
      return S.Array(__S(617, __c19, 9));
    case 11:
      return S.suspend(() =>
        S.Struct({
          CryptoConfig: S.optional(__S(614, __c19, 6)),
          ConnectedAccountConfigs: S.optional(__S(618, __c19, 10)),
          CurrencyMode: S.optional(S.String),
        }),
      ).annotate({ identifier: "MonetizationConfig" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          DefaultAction: __S(672, __c21, 0),
          Description: S.optional(S.String),
          Rules: S.optional(__S(374, __c11, 22)),
          VisibilityConfig: __S(370, __c11, 18),
          DataProtectionConfig: S.optional(__S(676, __c21, 4)),
          Tags: S.optional(__S(481, __c15, 1)),
          CustomResponseBodies: S.optional(__S(609, __c19, 1)),
          CaptchaConfig: S.optional(__S(372, __c11, 20)),
          ChallengeConfig: S.optional(__S(372, __c11, 20)),
          TokenDomains: S.optional(__S(96, __c3, 0)),
          AssociationConfig: S.optional(__S(680, __c21, 8)),
          OnSourceDDoSProtectionConfig: S.optional(__S(681, __c21, 9)),
          ApplicationConfig: S.optional(__S(684, __c21, 12)),
          MonetizationConfig: S.optional(__S(619, __c19, 11)),
          AnalyticsConfig: S.optional(__S(685, __c21, 13)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "CreateWebACLRequest" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Block: S.optional(__S(163, __c5, 3)), Allow: S.optional(__S(165, __c5, 5)) }),
      ).annotate({ identifier: "DefaultAction" });
    case 1:
      return S.suspend(() =>
        S.Struct({ FieldType: S.String, FieldKeys: S.optional(__S(96, __c3, 0)) }),
      ).annotate({ identifier: "FieldToProtect" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          Field: __S(673, __c21, 1),
          Action: S.String,
          ExcludeRuleMatchDetails: S.optional(S.Boolean),
          ExcludeRateBasedDetails: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "DataProtection" });
    case 3:
      return S.Array(__S(674, __c21, 2));
    case 4:
      return S.suspend(() => S.Struct({ DataProtections: __S(675, __c21, 3) })).annotate({
        identifier: "DataProtectionConfig",
      });
    case 5:
      return S.suspend(() => S.Struct({ DefaultSizeInspectionLimit: S.String })).annotate({
        identifier: "RequestBodyAssociatedResourceTypeConfig",
      });
    case 6:
      return S.Record(S.String, /*@__PURE__*/ __S(677, __c21, 5).pipe(S.optional));
    case 7:
      return S.Record(S.String, /*@__PURE__*/ __S(224, __c7, 0).pipe(S.optional));
    case 8:
      return S.suspend(() =>
        S.Struct({
          RequestBody: S.optional(__S(678, __c21, 6)),
          ChallengeJavascriptSdkInjection: S.optional(__S(679, __c21, 7)),
        }),
      ).annotate({ identifier: "AssociationConfig" });
    case 9:
      return S.suspend(() => S.Struct({ ALBLowReputationMode: S.String })).annotate({
        identifier: "OnSourceDDoSProtectionConfig",
      });
    case 10:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Values: S.optional(__S(96, __c3, 0)) }),
      ).annotate({ identifier: "ApplicationAttribute" });
    case 11:
      return S.Array(__S(682, __c21, 10));
    case 12:
      return S.suspend(() => S.Struct({ Attributes: S.optional(__S(683, __c21, 11)) })).annotate({
        identifier: "ApplicationConfig",
      });
    case 13:
      return S.suspend(() => S.Struct({ Mode: S.String })).annotate({
        identifier: "AnalyticsConfig",
      });
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Scope: S.String, APIKey: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteAPIKeyRequest" });
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WebACLArn: S.String, WebACLLockToken: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteFirewallManagerRuleGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ NextWebACLLockToken: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "DeleteFirewallManagerRuleGroupsResponse" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Scope: S.String, Id: S.String, LockToken: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteIPSetRequest" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String,
          LogType: S.optional(S.String),
          LogScope: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DeleteLoggingConfigurationRequest" });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeletePermissionPolicyRequest" });
  }
}
function __c27(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Scope: S.String, Id: S.String, LockToken: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRegexPatternSetRequest" });
  }
}
function __c28(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Scope: S.String, Id: S.String, LockToken: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteRuleGroupRequest" });
  }
}
function __c29(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Scope: S.String, Id: S.String, LockToken: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DeleteWebACLRequest" });
  }
}
function __c30(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Scope: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeAllManagedProductsRequest" });
  }
}
function __c31(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VendorName: S.optional(S.String),
          ManagedRuleSetName: S.optional(S.String),
          ProductId: S.optional(S.String),
          ProductLink: S.optional(S.String),
          ProductTitle: S.optional(S.String),
          ProductDescription: S.optional(S.String),
          SnsTopicArn: S.optional(S.String),
          IsVersioningSupported: S.optional(S.Boolean),
          IsAdvancedManagedRuleSet: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "ManagedProductDescriptor" });
    case 1:
      return S.Array(__S(992, __c31, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({ ManagedProducts: S.optional(__S(993, __c31, 1)) }).pipe(ns),
      ).annotate({ identifier: "DescribeAllManagedProductsResponse" });
  }
}
function __c32(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ VendorName: S.String, Scope: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DescribeManagedProductsByVendorRequest" });
  }
}
function __c33(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VendorName: S.String,
          Name: S.String,
          Scope: S.String,
          VersionName: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "DescribeManagedRuleGroupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Action: S.optional(__S(167, __c5, 7)) }),
      ).annotate({ identifier: "RuleSummary" });
    case 2:
      return S.Array(__S(1057, __c33, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          VersionName: S.optional(S.String),
          SnsTopicArn: S.optional(S.String),
          Capacity: S.optional(S.Number),
          Rules: S.optional(__S(1058, __c33, 2)),
          LabelNamespace: S.optional(S.String),
          AvailableLabels: S.optional(__S(1089, __c34, 1)),
          ConsumedLabels: S.optional(__S(1089, __c34, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "DescribeManagedRuleGroupResponse" });
  }
}
function __c34(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.optional(S.String) })).annotate({
        identifier: "LabelSummary",
      });
    case 1:
      return S.Array(__S(1088, __c34, 0));
  }
}
function __c35(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "DisassociateWebACLRequest" });
  }
}
function __c36(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Platform: S.String, ReleaseVersion: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GenerateMobileSdkReleaseUrlRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Url: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GenerateMobileSdkReleaseUrlResponse",
      });
  }
}
function __c37(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Feature: S.optional(S.String), RequiredPricingPlan: S.optional(S.String) }),
      ).annotate({ identifier: "DisallowedFeature" });
    case 1:
      return S.Array(__S(1184, __c37, 0));
  }
}
function __c38(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Scope: S.String, APIKey: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetDecryptedAPIKeyRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TokenDomains: S.optional(__S(96, __c3, 0)),
          CreationTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }).pipe(ns),
      ).annotate({ identifier: "GetDecryptedAPIKeyResponse" });
  }
}
function __c39(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Scope: S.String, EventId: S.String, WebAclArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetEventRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Event: S.optional(__S(1317, __c41, 5)) }).pipe(ns),
      ).annotate({ identifier: "GetEventResponse" });
  }
}
function __c40(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Method: S.optional(S.String),
          PathPattern: S.optional(S.String),
          Port: S.optional(S.Number),
          Domains: S.optional(__S(96, __c3, 0)),
        }),
      ).annotate({ identifier: "ApiPattern" });
    case 1:
      return S.Array(__S(1280, __c40, 0));
  }
}
function __c41(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ EventActorId: S.optional(S.String), EventActorValue: S.optional(S.String) }),
      ).annotate({ identifier: "EventActorReference" });
    case 1:
      return S.Array(__S(1312, __c41, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          ChangeTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Label: S.optional(S.String),
          Confidence: S.optional(S.String),
          ApiPatterns: S.optional(__S(1281, __c40, 1)),
        }),
      ).annotate({ identifier: "EventTimelineEntry" });
    case 3:
      return S.Array(__S(1314, __c41, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          Label: S.optional(S.String),
          Category: S.optional(S.String),
          Confidence: S.optional(S.String),
          ApiPatterns: S.optional(__S(1281, __c40, 1)),
          EventActors: S.optional(__S(1313, __c41, 1)),
          Timeline: S.optional(__S(1315, __c41, 3)),
        }),
      ).annotate({ identifier: "ApiSecurityEventDetail" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          EventId: S.String,
          EventStatus: S.optional(S.String),
          EventCategory: S.optional(S.String),
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdatedTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EndTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ResourceArn: S.optional(S.String),
          WebAclArn: S.optional(S.String),
          ApiSecurityEventDetail: S.optional(__S(1316, __c41, 4)),
        }),
      ).annotate({ identifier: "EventDetailSummary" });
  }
}
function __c42(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Scope: S.String, EventActorId: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetEventActorRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EventActorId: S.String,
          ClientIp: S.optional(S.String),
          TlsFingerprint: S.optional(S.String),
          Asn: S.optional(S.String),
          AsnOrganization: S.optional(S.String),
          Country: S.optional(S.String),
          AuthFingerprint: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "EventActorDetailSummary" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          EventId: S.optional(S.String),
          StartTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Label: S.optional(S.String),
          Category: S.optional(S.String),
          Confidence: S.optional(S.String),
          ApiPatterns: S.optional(__S(1281, __c40, 1)),
        }),
      ).annotate({ identifier: "RelatedEvent" });
    case 3:
      return S.Array(__S(1346, __c42, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          ChangeTime: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ClientIp: S.optional(S.String),
          TlsFingerprint: S.optional(S.String),
          Asn: S.optional(S.String),
          AsnOrganization: S.optional(S.String),
          Country: S.optional(S.String),
        }),
      ).annotate({ identifier: "EventActorChange" });
    case 5:
      return S.Array(__S(1348, __c42, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          Summary: __S(1345, __c42, 1),
          Events: S.optional(__S(1347, __c42, 3)),
          Changes: S.optional(__S(1349, __c42, 5)),
        }),
      ).annotate({ identifier: "EventActorDetail" });
    case 7:
      return S.suspend(() =>
        S.Struct({ EventActor: S.optional(__S(1350, __c42, 6)) }).pipe(ns),
      ).annotate({ identifier: "GetEventActorResponse" });
  }
}
function __c43(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Scope: S.String, Id: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetIPSetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Id: S.String,
          ARN: S.String,
          Description: S.optional(S.String),
          IPAddressVersion: S.String,
          Addresses: __S(96, __c3, 0),
        }),
      ).annotate({ identifier: "IPSet" });
    case 2:
      return S.suspend(() =>
        S.Struct({ IPSet: S.optional(__S(1377, __c43, 1)), LockToken: S.optional(S.String) }).pipe(
          ns,
        ),
      ).annotate({ identifier: "GetIPSetResponse" });
  }
}
function __c44(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String,
          LogType: S.optional(S.String),
          LogScope: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetLoggingConfigurationRequest" });
  }
}
function __c45(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(235, __c7, 11));
    case 1:
      return S.suspend(() => S.Struct({ Action: S.String })).annotate({
        identifier: "ActionCondition",
      });
    case 2:
      return S.suspend(() => S.Struct({ LabelName: S.String })).annotate({
        identifier: "LabelNameCondition",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          ActionCondition: S.optional(__S(1441, __c45, 1)),
          LabelNameCondition: S.optional(__S(1442, __c45, 2)),
        }),
      ).annotate({ identifier: "Condition" });
    case 4:
      return S.Array(__S(1443, __c45, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({ Behavior: S.String, Requirement: S.String, Conditions: __S(1444, __c45, 4) }),
      ).annotate({ identifier: "Filter" });
    case 6:
      return S.Array(__S(1445, __c45, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({ Filters: __S(1446, __c45, 6), DefaultBehavior: S.String }),
      ).annotate({ identifier: "LoggingFilter" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          ResourceArn: S.String,
          LogDestinationConfigs: __S(96, __c3, 0),
          RedactedFields: S.optional(__S(1440, __c45, 0)),
          ManagedByFirewallManager: S.optional(S.Boolean),
          LoggingFilter: S.optional(__S(1447, __c45, 7)),
          LogType: S.optional(S.String),
          LogScope: S.optional(S.String),
        }),
      ).annotate({ identifier: "LoggingConfiguration" });
  }
}
function __c46(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LoggingConfiguration: S.optional(__S(1448, __c45, 8)) }).pipe(ns),
      ).annotate({ identifier: "GetLoggingConfigurationResponse" });
  }
}
function __c47(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Scope: S.String, Id: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetManagedRuleSetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          AssociatedRuleGroupArn: S.optional(S.String),
          Capacity: S.optional(S.Number),
          ForecastedLifetime: S.optional(S.Number),
          PublishTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          LastUpdateTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ExpiryTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ManagedRuleSetVersion" });
    case 2:
      return S.Record(S.String, /*@__PURE__*/ __S(1505, __c47, 1).pipe(S.optional));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Id: S.String,
          ARN: S.String,
          Description: S.optional(S.String),
          PublishedVersions: S.optional(__S(1506, __c47, 2)),
          RecommendedVersion: S.optional(S.String),
          LabelNamespace: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedRuleSet" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          ManagedRuleSet: S.optional(__S(1507, __c47, 3)),
          LockToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetManagedRuleSetResponse" });
  }
}
function __c48(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Platform: S.String, ReleaseVersion: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetMobileSdkReleaseRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ReleaseVersion: S.optional(S.String),
          Timestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          ReleaseNotes: S.optional(S.String),
          Tags: S.optional(__S(481, __c15, 1)),
        }),
      ).annotate({ identifier: "MobileSdkRelease" });
    case 2:
      return S.suspend(() =>
        S.Struct({ MobileSdkRelease: S.optional(__S(1537, __c48, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetMobileSdkReleaseResponse" });
  }
}
function __c49(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetPermissionPolicyRequest" });
    case 1:
      return S.suspend(() => S.Struct({ Policy: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "GetPermissionPolicyResponse",
      });
  }
}
function __c50(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          WebACLName: S.String,
          WebACLId: S.String,
          RuleGroupRuleName: S.optional(S.String),
          RuleName: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetRateBasedStatementManagedKeysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          IPAddressVersion: S.optional(S.String),
          Addresses: S.optional(__S(96, __c3, 0)),
        }),
      ).annotate({ identifier: "RateBasedStatementManagedKeysIPSet" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          ManagedKeysIPV4: S.optional(__S(1601, __c50, 1)),
          ManagedKeysIPV6: S.optional(__S(1601, __c50, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "GetRateBasedStatementManagedKeysResponse" });
  }
}
function __c51(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ Name: S.String, Scope: S.String, Id: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetRegexPatternSetRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Id: S.optional(S.String),
          ARN: S.optional(S.String),
          Description: S.optional(S.String),
          RegularExpressionList: S.optional(__S(129, __c4, 1)),
        }),
      ).annotate({ identifier: "RegexPatternSet" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RegexPatternSet: S.optional(__S(1633, __c51, 1)),
          LockToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetRegexPatternSetResponse" });
  }
}
function __c52(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StatisticType: S.String,
          TimeWindow: __S(1696, __c53, 0),
          Scope: S.String,
          Currency: S.String,
          GroupBy: S.optional(S.String),
          Filters: S.optional(__S(1729, __c54, 1)),
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetRevenueStatisticsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          SourceName: S.String,
          Percentage: S.Number,
          Amount: S.String,
          RequestCount: S.Number,
          SourceCategory: S.optional(S.String),
          Intent: S.optional(S.String),
          Organization: S.optional(S.String),
          Verified: S.optional(S.Boolean),
          GroupByValue: S.optional(S.String),
        }),
      ).annotate({ identifier: "SourceStatistics" });
    case 2:
      return S.Array(__S(1665, __c52, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Path: S.String,
          Percentage: S.Number,
          Amount: S.String,
          RequestCount: S.Number,
        }),
      ).annotate({ identifier: "RevenuePathStatistics" });
    case 4:
      return S.Array(__S(1667, __c52, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          SourceStatistics: S.optional(__S(1666, __c52, 2)),
          RevenuePathStatistics: S.optional(__S(1668, __c52, 4)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetRevenueStatisticsResponse" });
  }
}
function __c53(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StartTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          EndTime: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }),
      ).annotate({ identifier: "TimeWindow" });
  }
}
function __c54(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String, Values: __S(96, __c3, 0) })).annotate({
        identifier: "MonetizationFilter",
      });
    case 1:
      return S.Array(__S(1728, __c54, 0));
  }
}
function __c55(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TimeWindow: __S(1696, __c53, 0),
          Scope: S.String,
          Currency: S.String,
          Filters: S.optional(__S(1729, __c54, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetRevenueStatisticsSummaryRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TotalAmount: S.optional(S.String),
          VerifiedAmount: S.optional(S.String),
          UnverifiedAmount: S.optional(S.String),
          Currency: S.optional(S.String),
          TotalSettled: S.optional(S.Number),
          TotalMonetizeServed: S.optional(S.Number),
        }),
      ).annotate({ identifier: "RevenueBreakdown" });
    case 2:
      return S.suspend(() =>
        S.Struct({ RevenueBreakdown: S.optional(__S(1761, __c55, 1)) }).pipe(ns),
      ).annotate({ identifier: "GetRevenueStatisticsSummaryResponse" });
  }
}
function __c56(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          StatisticType: S.String,
          TimeWindow: __S(1696, __c53, 0),
          Scope: S.String,
          Interval: S.String,
          Currency: S.String,
          GroupBy: S.optional(S.String),
          Filters: S.optional(__S(1729, __c54, 1)),
          Limit: S.optional(S.Number),
          NextMarker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetRevenueStatisticsTimeSeriesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Date: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          MonetizeServedCount: S.optional(S.Number),
          SettledCount: S.optional(S.Number),
          TotalAmount: S.optional(S.String),
          Category: S.optional(S.String),
          Intent: S.optional(S.String),
          GroupByValue: S.optional(S.String),
        }),
      ).annotate({ identifier: "DataPointEntry" });
    case 2:
      return S.Array(__S(1793, __c56, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          DataPoints: S.optional(__S(1794, __c56, 2)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetRevenueStatisticsTimeSeriesResponse" });
  }
}
function __c57(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Scope: S.optional(S.String),
          Id: S.optional(S.String),
          ARN: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetRuleGroupRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Id: S.String,
          Capacity: S.Number,
          ARN: S.String,
          Description: S.optional(S.String),
          Rules: S.optional(__S(374, __c11, 22)),
          VisibilityConfig: __S(370, __c11, 18),
          LabelNamespace: S.optional(S.String),
          CustomResponseBodies: S.optional(__S(609, __c19, 1)),
          AvailableLabels: S.optional(__S(1089, __c34, 1)),
          ConsumedLabels: S.optional(__S(1089, __c34, 1)),
          MonetizationConfig: S.optional(__S(619, __c19, 11)),
        }),
      ).annotate({ identifier: "RuleGroup" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          RuleGroup: S.optional(__S(1825, __c57, 1)),
          LockToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetRuleGroupResponse" });
  }
}
function __c58(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WebAclArn: S.String,
          RuleMetricName: S.String,
          Scope: S.String,
          TimeWindow: __S(1696, __c53, 0),
          MaxItems: S.Number,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetSampledRequestsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ Name: S.optional(S.String), Value: S.optional(S.String) }),
      ).annotate({ identifier: "HTTPHeader" });
    case 2:
      return S.Array(__S(1857, __c58, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ClientIP: S.optional(S.String),
          Country: S.optional(S.String),
          URI: S.optional(S.String),
          Method: S.optional(S.String),
          HTTPVersion: S.optional(S.String),
          Headers: S.optional(__S(1858, __c58, 2)),
        }),
      ).annotate({ identifier: "HTTPRequest" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          ResponseCode: S.optional(S.Number),
          SolveTimestamp: S.optional(S.Number),
          FailureReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "CaptchaResponse" });
    case 5:
      return S.suspend(() =>
        S.Struct({
          Request: __S(1859, __c58, 3),
          Weight: S.Number,
          Timestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Action: S.optional(S.String),
          RuleNameWithinRuleGroup: S.optional(S.String),
          RequestHeadersInserted: S.optional(__S(1858, __c58, 2)),
          ResponseCodeSent: S.optional(S.Number),
          Labels: S.optional(__S(256, __c8, 0)),
          CaptchaResponse: S.optional(__S(1860, __c58, 4)),
          ChallengeResponse: S.optional(__S(1860, __c58, 4)),
          OverriddenAction: S.optional(S.String),
        }),
      ).annotate({ identifier: "SampledHTTPRequest" });
    case 6:
      return S.Array(__S(1861, __c58, 5));
    case 7:
      return S.suspend(() =>
        S.Struct({
          SampledRequests: S.optional(__S(1862, __c58, 6)),
          PopulationSize: S.optional(S.Number),
          TimeWindow: S.optional(__S(1696, __c53, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "GetSampledRequestsResponse" });
  }
}
function __c59(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          WebAclArn: S.String,
          Scope: S.String,
          UriPathPrefix: S.optional(S.String),
          TimeWindow: __S(1696, __c53, 0),
          BotCategory: S.optional(S.String),
          BotOrganization: S.optional(S.String),
          BotName: S.optional(S.String),
          Limit: S.Number,
          NumberOfTopTrafficBotsPerPath: S.Number,
          NextMarker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetTopPathStatisticsByTrafficRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          BotCategory: S.optional(S.String),
          BotOrganization: S.optional(S.String),
          BotName: S.optional(S.String),
        }),
      ).annotate({ identifier: "FilterSource" });
    case 2:
      return S.suspend(() =>
        S.Struct({ BotName: S.String, RequestCount: S.Number, Percentage: S.Number }),
      ).annotate({ identifier: "BotStatistics" });
    case 3:
      return S.Array(__S(1890, __c59, 2));
    case 4:
      return S.suspend(() =>
        S.Struct({
          Source: S.optional(__S(1889, __c59, 1)),
          Path: S.String,
          RequestCount: S.Number,
          Percentage: S.Number,
          TopBots: S.optional(__S(1891, __c59, 3)),
        }),
      ).annotate({ identifier: "PathStatistics" });
    case 5:
      return S.Array(__S(1892, __c59, 4));
    case 6:
      return S.suspend(() =>
        S.Struct({
          PathStatistics: __S(1893, __c59, 5),
          TotalRequestCount: S.Number,
          NextMarker: S.optional(S.String),
          TopCategories: S.optional(__S(1893, __c59, 5)),
        }).pipe(ns),
      ).annotate({ identifier: "GetTopPathStatisticsByTrafficResponse" });
  }
}
function __c60(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Scope: S.optional(S.String),
          Id: S.optional(S.String),
          ARN: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "GetWebACLRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          WebACL: S.optional(__S(1955, __c61, 3)),
          LockToken: S.optional(S.String),
          ApplicationIntegrationURL: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "GetWebACLResponse" });
  }
}
function __c61(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          ManagedRuleGroupStatement: S.optional(__S(364, __c11, 12)),
          RuleGroupReferenceStatement: S.optional(__S(330, __c10, 10)),
        }),
      ).annotate({ identifier: "FirewallManagerStatement" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Priority: S.Number,
          FirewallManagerStatement: __S(1952, __c61, 0),
          OverrideAction: __S(369, __c11, 17),
          VisibilityConfig: __S(370, __c11, 18),
        }),
      ).annotate({ identifier: "FirewallManagerRuleGroup" });
    case 2:
      return S.Array(__S(1953, __c61, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Id: S.String,
          ARN: S.String,
          DefaultAction: __S(672, __c21, 0),
          Description: S.optional(S.String),
          Rules: S.optional(__S(374, __c11, 22)),
          VisibilityConfig: __S(370, __c11, 18),
          DataProtectionConfig: S.optional(__S(676, __c21, 4)),
          Capacity: S.optional(S.Number),
          PreProcessFirewallManagerRuleGroups: S.optional(__S(1954, __c61, 2)),
          PostProcessFirewallManagerRuleGroups: S.optional(__S(1954, __c61, 2)),
          ManagedByFirewallManager: S.optional(S.Boolean),
          LabelNamespace: S.optional(S.String),
          CustomResponseBodies: S.optional(__S(609, __c19, 1)),
          CaptchaConfig: S.optional(__S(372, __c11, 20)),
          ChallengeConfig: S.optional(__S(372, __c11, 20)),
          TokenDomains: S.optional(__S(96, __c3, 0)),
          AssociationConfig: S.optional(__S(680, __c21, 8)),
          RetrofittedByFirewallManager: S.optional(S.Boolean),
          OnSourceDDoSProtectionConfig: S.optional(__S(681, __c21, 9)),
          ApplicationConfig: S.optional(__S(684, __c21, 12)),
          MonetizationConfig: S.optional(__S(619, __c19, 11)),
          AnalyticsConfig: S.optional(__S(685, __c21, 13)),
        }),
      ).annotate({ identifier: "WebACL" });
  }
}
function __c62(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "GetWebACLForResourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ WebACL: S.optional(__S(1955, __c61, 3)) }).pipe(ns),
      ).annotate({ identifier: "GetWebACLForResourceResponse" });
  }
}
function __c63(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAPIKeysRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          TokenDomains: S.optional(__S(96, __c3, 0)),
          APIKey: S.optional(S.String),
          CreationTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          Version: S.optional(S.Number),
        }),
      ).annotate({ identifier: "APIKeySummary" });
    case 2:
      return S.Array(__S(2017, __c63, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          APIKeySummaries: S.optional(__S(2018, __c63, 2)),
          ApplicationIntegrationURL: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAPIKeysResponse" });
  }
}
function __c64(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAvailableManagedRuleGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          VendorName: S.optional(S.String),
          Name: S.optional(S.String),
          VersioningSupported: S.optional(S.Boolean),
          Description: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedRuleGroupSummary" });
    case 2:
      return S.Array(__S(2049, __c64, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          ManagedRuleGroups: S.optional(__S(2050, __c64, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "ListAvailableManagedRuleGroupsResponse" });
  }
}
function __c65(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          VendorName: S.String,
          Name: S.String,
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListAvailableManagedRuleGroupVersionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          LastUpdateTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ManagedRuleGroupVersion" });
    case 2:
      return S.Array(__S(2081, __c65, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          Versions: S.optional(__S(2082, __c65, 2)),
          CurrentDefaultVersion: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListAvailableManagedRuleGroupVersionsResponse" });
  }
}
function __c66(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          TimeWindow: __S(1696, __c53, 0),
          SortBy: S.optional(S.String),
          Limit: S.optional(S.Number),
          NextMarker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListEventActorsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          EventActorId: S.String,
          ClientIp: S.optional(S.String),
          TlsFingerprint: S.optional(S.String),
          Asn: S.optional(S.String),
          AsnOrganization: S.optional(S.String),
          Country: S.optional(S.String),
          AuthFingerprint: S.optional(S.String),
          CreatedAt: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          EventCount: S.optional(S.Number),
        }),
      ).annotate({ identifier: "EventActorSummary" });
    case 2:
      return S.Array(__S(2113, __c66, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ EventActors: __S(2114, __c66, 2), NextMarker: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListEventActorsResponse" });
  }
}
function __c67(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          TimeWindow: S.optional(__S(1696, __c53, 0)),
          Filters: S.optional(__S(2177, __c68, 1)),
          ApiPatternFilters: S.optional(__S(1281, __c40, 1)),
          Limit: S.optional(S.Number),
          NextMarker: S.optional(S.String),
          SortOrder: S.optional(S.String),
          SortBy: S.optional(S.String),
          Include: S.optional(__S(288, __c9, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListEventsRequest" });
  }
}
function __c68(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ Name: S.String, Values: __S(96, __c3, 0) })).annotate({
        identifier: "EventFilter",
      });
    case 1:
      return S.Array(__S(2176, __c68, 0));
    case 2:
      return S.Array(__S(1317, __c41, 5));
    case 3:
      return S.suspend(() =>
        S.Struct({ Events: __S(2178, __c68, 2), NextMarker: S.optional(S.String) }).pipe(ns),
      ).annotate({ identifier: "ListEventsResponse" });
  }
}
function __c69(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          WebAclArn: S.String,
          TimeWindow: S.optional(__S(1696, __c53, 0)),
          Filters: S.optional(__S(2177, __c68, 1)),
          ApiPatternFilters: S.optional(__S(1281, __c40, 1)),
          Limit: S.optional(S.Number),
          NextMarker: S.optional(S.String),
          SortOrder: S.optional(S.String),
          SortBy: S.optional(S.String),
          Include: S.optional(__S(288, __c9, 0)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListEventsByWebACLRequest" });
  }
}
function __c70(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListIPSetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          IPSets: S.optional(__S(2272, __c71, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "ListIPSetsResponse" });
  }
}
function __c71(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(512, __c16, 0));
  }
}
function __c72(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
          LogScope: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListLoggingConfigurationsRequest" });
    case 1:
      return S.Array(__S(1448, __c45, 8));
    case 2:
      return S.suspend(() =>
        S.Struct({
          LoggingConfigurations: S.optional(__S(2305, __c72, 1)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListLoggingConfigurationsResponse" });
  }
}
function __c73(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListManagedRuleSetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Name: S.optional(S.String),
          Id: S.optional(S.String),
          Description: S.optional(S.String),
          LockToken: S.optional(S.String),
          ARN: S.optional(S.String),
          LabelNamespace: S.optional(S.String),
        }),
      ).annotate({ identifier: "ManagedRuleSetSummary" });
    case 2:
      return S.Array(__S(2337, __c73, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          ManagedRuleSets: S.optional(__S(2338, __c73, 2)),
        }).pipe(ns),
      ).annotate({ identifier: "ListManagedRuleSetsResponse" });
  }
}
function __c74(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Platform: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListMobileSdkReleasesRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ReleaseVersion: S.optional(S.String),
          Timestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "ReleaseSummary" });
    case 2:
      return S.Array(__S(2369, __c74, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          ReleaseSummaries: S.optional(__S(2370, __c74, 2)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListMobileSdkReleasesResponse" });
  }
}
function __c75(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRegexPatternSetsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          RegexPatternSets: S.optional(__S(2272, __c71, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "ListRegexPatternSetsResponse" });
  }
}
function __c76(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ WebACLArn: S.String, ResourceType: S.optional(S.String) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "ListResourcesForWebACLRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourceArns: S.optional(__S(96, __c3, 0)) }).pipe(ns),
      ).annotate({ identifier: "ListResourcesForWebACLResponse" });
  }
}
function __c77(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListRuleGroupsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          RuleGroups: S.optional(__S(2272, __c71, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "ListRuleGroupsResponse" });
  }
}
function __c78(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          TimeWindow: __S(1696, __c53, 0),
          Scope: S.String,
          Currency: S.String,
          Filters: S.optional(__S(1729, __c54, 1)),
          SortBy: S.optional(S.String),
          SortOrder: S.optional(S.String),
          Limit: S.optional(S.Number),
          NextMarker: S.optional(S.String),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListSettlementRecordsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          Timestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
          PayerAddress: S.optional(S.String),
          WalletAddress: S.optional(S.String),
          Status: S.String,
          Amount: S.String,
          Currency: S.optional(S.String),
          Network: S.optional(S.String),
          TransactionId: S.optional(S.String),
          RequestId: S.optional(S.String),
          SourceName: S.optional(S.String),
          Organization: S.optional(S.String),
          SourceCategory: S.optional(S.String),
          Intent: S.optional(S.String),
          Verified: S.optional(S.Boolean),
          ContentPath: S.optional(S.String),
          WebAclArn: S.optional(S.String),
          RequestTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
        }),
      ).annotate({ identifier: "SettlementRecord" });
    case 2:
      return S.Array(__S(2497, __c78, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({
          Settlements: S.optional(__S(2498, __c78, 2)),
          NextMarker: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "ListSettlementRecordsResponse" });
  }
}
function __c79(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
          ResourceARN: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListTagsForResourceRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ ResourceARN: S.optional(S.String), TagList: S.optional(__S(481, __c15, 1)) }),
      ).annotate({ identifier: "TagInfoForResource" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          TagInfoForResource: S.optional(__S(2529, __c79, 1)),
        }).pipe(ns),
      ).annotate({ identifier: "ListTagsForResourceResponse" });
  }
}
function __c80(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Scope: S.String,
          NextMarker: S.optional(S.String),
          Limit: S.optional(S.Number),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "ListWebACLsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          NextMarker: S.optional(S.String),
          WebACLs: S.optional(__S(2272, __c71, 0)),
        }).pipe(ns),
      ).annotate({ identifier: "ListWebACLsResponse" });
  }
}
function __c81(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ LoggingConfiguration: __S(1448, __c45, 8) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutLoggingConfigurationRequest" });
  }
}
function __c82(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          AssociatedRuleGroupArn: S.optional(S.String),
          ForecastedLifetime: S.optional(S.Number),
        }),
      ).annotate({ identifier: "VersionToPublish" });
    case 1:
      return S.Record(S.String, /*@__PURE__*/ __S(2624, __c82, 0).pipe(S.optional));
    case 2:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Id: S.String,
          LockToken: S.String,
          RecommendedVersion: S.optional(S.String),
          VersionsToPublish: S.optional(__S(2625, __c82, 1)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "PutManagedRuleSetVersionsRequest" });
  }
}
function __c83(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ NextLockToken: S.optional(S.String) }).pipe(ns)).annotate({
        identifier: "PutManagedRuleSetVersionsResponse",
      });
  }
}
function __c84(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceArn: S.String, Policy: S.String }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutPermissionPolicyRequest" });
  }
}
function __c85(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceARN: S.String, Tags: __S(481, __c15, 1) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "TagResourceRequest" });
  }
}
function __c86(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ ResourceARN: S.String, TagKeys: __S(96, __c3, 0) }).pipe(
          T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "UntagResourceRequest" });
  }
}
function __c87(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Id: S.String,
          Description: S.optional(S.String),
          Addresses: __S(96, __c3, 0),
          LockToken: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateIPSetRequest" });
  }
}
function __c88(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Id: S.String,
          LockToken: S.String,
          VersionToExpire: S.String,
          ExpiryTimestamp: S.Date.pipe(T.TimestampFormat("epoch-seconds")),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateManagedRuleSetVersionExpiryDateRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          ExpiringVersion: S.optional(S.String),
          ExpiryTimestamp: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          NextLockToken: S.optional(S.String),
        }).pipe(ns),
      ).annotate({ identifier: "UpdateManagedRuleSetVersionExpiryDateResponse" });
  }
}
function __c89(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Id: S.String,
          Description: S.optional(S.String),
          RegularExpressionList: __S(129, __c4, 1),
          LockToken: S.String,
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateRegexPatternSetRequest" });
  }
}
function __c90(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Id: S.String,
          Description: S.optional(S.String),
          Rules: S.optional(__S(374, __c11, 22)),
          VisibilityConfig: __S(370, __c11, 18),
          LockToken: S.String,
          CustomResponseBodies: S.optional(__S(609, __c19, 1)),
          MonetizationConfig: S.optional(__S(619, __c19, 11)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateRuleGroupRequest" });
  }
}
function __c91(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          Name: S.String,
          Scope: S.String,
          Id: S.String,
          DefaultAction: __S(672, __c21, 0),
          Description: S.optional(S.String),
          Rules: S.optional(__S(374, __c11, 22)),
          VisibilityConfig: __S(370, __c11, 18),
          DataProtectionConfig: S.optional(__S(676, __c21, 4)),
          LockToken: S.String,
          CustomResponseBodies: S.optional(__S(609, __c19, 1)),
          CaptchaConfig: S.optional(__S(372, __c11, 20)),
          ChallengeConfig: S.optional(__S(372, __c11, 20)),
          TokenDomains: S.optional(__S(96, __c3, 0)),
          AssociationConfig: S.optional(__S(680, __c21, 8)),
          OnSourceDDoSProtectionConfig: S.optional(__S(681, __c21, 9)),
          ApplicationConfig: S.optional(__S(684, __c21, 12)),
          MonetizationConfig: S.optional(__S(619, __c19, 11)),
          AnalyticsConfig: S.optional(__S(685, __c21, 13)),
        }).pipe(T.all(ns, T.Http({ method: "POST", uri: "/" }), svc, auth, proto, ver, rules)),
      ).annotate({ identifier: "UpdateWebACLRequest" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
