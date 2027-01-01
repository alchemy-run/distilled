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
  sdkId: "TaxSettings",
  serviceShapeName: "TaxSettings",
});
const auth = /*@__PURE__*/ T.AwsAuthSigv4({ name: "tax" });
const ver = /*@__PURE__*/ T.ServiceVersion("2018-05-10");
const proto = /*@__PURE__*/ T.AwsProtocolsRestJson1();
const rules = /*@__PURE__*/ T.EndpointResolver(
  (p, _) => {
    const { UseDualStack = false, UseFIPS = false, Endpoint, Region } = p;
    const e = (u: unknown, p = {}, h = {}): T.EndpointResolverResult => ({
      type: "endpoint" as const,
      endpoint: { url: u as string, properties: p, headers: h },
    });
    const err = (m: unknown): T.EndpointResolverResult => ({
      type: "error" as const,
      message: m as string,
    });
    const _p0 = (_0: unknown) => ({
      authSchemes: [{ name: "sigv4", signingRegion: `${_.getAttr(_0, "implicitGlobalRegion")}` }],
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
                `https://tax-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                _p0(PartitionResult),
                {},
              );
            }
            return err(
              "FIPS and DualStack are enabled, but this partition does not support one or both",
            );
          }
          if (UseFIPS === true && UseDualStack === false) {
            if (_.getAttr(PartitionResult, "supportsFIPS") === true) {
              return e(
                `https://tax-fips.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
                _p0(PartitionResult),
                {},
              );
            }
            return err("FIPS is enabled but this partition does not support FIPS");
          }
          if (UseFIPS === false && UseDualStack === true) {
            if (true === _.getAttr(PartitionResult, "supportsDualStack")) {
              return e(
                `https://tax.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dualStackDnsSuffix")}`,
                _p0(PartitionResult),
                {},
              );
            }
            return err("DualStack is enabled but this partition does not support DualStack");
          }
          return e(
            `https://tax.${_.getAttr(PartitionResult, "implicitGlobalRegion")}.${_.getAttr(PartitionResult, "dnsSuffix")}`,
            _p0(PartitionResult),
            {},
          );
        }
      }
    }
    return err("Invalid Configuration: Missing Region");
  },
  '{"url":"https://tax.us-east-1.{D}","properties":{"authSchemes":[{"name":"sigv4","signingRegion":"us-east-1"}]},"headers":{}}',
  [
    "us-gov-west-1",
    "us-gov-east-1",
    "aws-us-gov-global",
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
  prefix: "TaxSettings",
  service: "TaxSettings",
  propagate: TxXray.propagate,
} as const;

export class AccessDeniedException
  extends /*@__PURE__*/ S.TaggedError<AccessDeniedException>()(
    "AccessDeniedException",
    { message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(401),
  ).pipe(C.withAuthError) {}
export class AttachmentUploadException
  extends /*@__PURE__*/ S.TaggedError<AttachmentUploadException>()(
    "AttachmentUploadException",
    { message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export class CaseCreationLimitExceededException
  extends /*@__PURE__*/ S.TaggedError<CaseCreationLimitExceededException>()(
    "CaseCreationLimitExceededException",
    { message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()) },
    /*@__PURE__*/ T.HttpError(413),
  ).pipe(C.withBadRequestError) {}
export class ConflictException
  extends /*@__PURE__*/ S.TaggedError<ConflictException>()(
    "ConflictException",
    {
      message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: S.String,
    },
    /*@__PURE__*/ T.HttpError(409),
  ).pipe(C.withConflictError) {}
export class InternalServerException
  extends /*@__PURE__*/ S.TaggedError<InternalServerException>()(
    "InternalServerException",
    {
      message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: S.String,
    },
    /*@__PURE__*/ T.HttpError(500),
  ).pipe(C.withServerError, C.withRetryableError) {}
export class ResourceNotFoundException
  extends /*@__PURE__*/ S.TaggedError<ResourceNotFoundException>()(
    "ResourceNotFoundException",
    {
      message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: S.String,
    },
    /*@__PURE__*/ T.HttpError(404),
  ).pipe(C.withNotFoundError) {}
export class ValidationException
  extends /*@__PURE__*/ S.TaggedError<ValidationException>()(
    "ValidationException",
    {
      message: /*@__PURE__*/ SensitiveString.pipe(/*@__PURE__*/ T.ErrorMessage()),
      errorCode: /*@__PURE__*/ S.suspend(() => S.String).annotate({
        identifier: "ValidationExceptionErrorCode",
      }),
      fieldList: /*@__PURE__*/ S.optional(
        /*@__PURE__*/ S.suspend(() => __S(513, __c16, 1)).annotate({
          identifier: "ValidationExceptionFieldList",
        }),
      ),
    },
    /*@__PURE__*/ T.HttpError(400),
  ).pipe(C.withBadRequestError) {}
export type AccountId = string;
export type AccountIds = string[];
export interface BatchDeleteTaxRegistrationRequest {
  accountIds: string[];
}
export type ErrorMessage = redacted.Redacted<string>;
export type ErrorCode = string;
export interface BatchDeleteTaxRegistrationError_ {
  accountId: string;
  message: redacted.Redacted<string>;
  code?: string | undefined;
}
export type BatchDeleteTaxRegistrationErrors = BatchDeleteTaxRegistrationError_[];
export interface BatchDeleteTaxRegistrationResponse {
  errors: BatchDeleteTaxRegistrationError_[];
}
export interface BatchGetTaxExemptionsRequest {
  accountIds: string[];
}
export type CountryCode = string;
export type State = string;
export interface Authority {
  country: string;
  state?: string | undefined;
}
export type DisplayName = string;
export type Authorities = Authority[];
export interface TaxExemptionType {
  displayName?: string | undefined;
  description?: string | undefined;
  applicableJurisdictions?: Authority[] | undefined;
}
export type EntityExemptionAccountStatus = "None" | "Valid" | "Expired" | "Pending" | (string & {});
export interface TaxExemption {
  authority: Authority;
  taxExemptionType: TaxExemptionType;
  effectiveDate?: Date | undefined;
  expirationDate?: Date | undefined;
  systemEffectiveDate?: Date | undefined;
  status?: EntityExemptionAccountStatus | undefined;
}
export type TaxExemptions = TaxExemption[];
export interface TaxExemptionDetails {
  taxExemptions?: TaxExemption[] | undefined;
  heritageObtainedDetails?: boolean | undefined;
  heritageObtainedParentEntity?: string | undefined;
  heritageObtainedReason?: string | undefined;
}
export type TaxExemptionDetailsMap = { [key: string]: TaxExemptionDetails | undefined };
export interface BatchGetTaxExemptionsResponse {
  taxExemptionDetailsMap?: { [key: string]: TaxExemptionDetails | undefined } | undefined;
  failedAccounts?: string[] | undefined;
}
export type RegistrationId = string;
export type TaxRegistrationType =
  | "VAT"
  | "GST"
  | "CPF"
  | "CNPJ"
  | "SST"
  | "TIN"
  | "NRIC"
  | "PAN"
  | "NIP"
  | "CUIT"
  | "CDI"
  | "RUT"
  | "NIE"
  | "CI"
  | (string & {});
export type LegalName = string;
export type AddressLine1 = string;
export type AddressLine2 = string;
export type AddressLine3 = string;
export type District = string;
export type City = string;
export type PostalCode = string;
export interface Address {
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  addressLine3?: string | undefined;
  districtOrCounty?: string | undefined;
  city?: string | undefined;
  stateOrRegion?: string | undefined;
  postalCode: string;
  countryCode: string;
}
export type Sector = "Business" | "Individual" | "Government" | (string & {});
export type MalaysiaServiceTaxCode =
  | "Consultancy"
  | "Digital Service And Electronic Medium"
  | "IT Services"
  | "Training Or Coaching"
  | (string & {});
export type MalaysiaServiceTaxCodesList = MalaysiaServiceTaxCode[];
export type TaxInformationNumber = string;
export type BusinessRegistrationNumber = string;
export interface MalaysiaAdditionalInfo {
  serviceTaxCodes?: MalaysiaServiceTaxCode[] | undefined;
  taxInformationNumber?: string | undefined;
  businessRegistrationNumber?: string | undefined;
}
export type IsraelDealerType = "Authorized" | "Non-authorized" | (string & {});
export type IsraelCustomerType = "Business" | "Individual" | (string & {});
export interface IsraelAdditionalInfo {
  dealerType: IsraelDealerType;
  customerType: IsraelCustomerType;
}
export type RegistryCommercialCode = string;
export interface EstoniaAdditionalInfo {
  registryCommercialCode: string;
}
export type CanadaProvincialSalesTaxIdString = string;
export type CanadaQuebecSalesTaxNumberString = string;
export type CanadaRetailSalesTaxNumberString = string;
export interface CanadaAdditionalInfo {
  provincialSalesTaxId?: string | undefined;
  canadaQuebecSalesTaxNumber?: string | undefined;
  canadaRetailSalesTaxNumber?: string | undefined;
  isResellerAccount?: boolean | undefined;
}
export type RegistrationType = "Intra-EU" | "Local" | (string & {});
export interface SpainAdditionalInfo {
  registrationType: RegistrationType;
}
export type PersonType = "Legal Person" | "Physical Person" | "Business" | (string & {});
export interface KenyaAdditionalInfo {
  personType: PersonType;
}
export type BusinessRepresentativeName = string;
export type LineOfBusiness = string;
export type ItemOfBusiness = string;
export interface SouthKoreaAdditionalInfo {
  businessRepresentativeName: string;
  lineOfBusiness: string;
  itemOfBusiness: string;
}
export type TaxOffice = string;
export type KepEmailId = string;
export type SecondaryTaxId = string;
export type Industries =
  | "CirculatingOrg"
  | "ProfessionalOrg"
  | "Banks"
  | "Insurance"
  | "PensionAndBenefitFunds"
  | "DevelopmentAgencies"
  | (string & {});
export interface TurkeyAdditionalInfo {
  taxOffice?: string | undefined;
  kepEmailId?: string | undefined;
  secondaryTaxId?: string | undefined;
  industries?: Industries | undefined;
}
export interface GeorgiaAdditionalInfo {
  personType: PersonType;
}
export type SdiAccountId = string;
export type CigNumber = string;
export type CupNumber = string;
export type TaxCode = string;
export type CustomerType = "Business" | "Individual" | (string & {});
export interface ItalyAdditionalInfo {
  sdiAccountId?: string | undefined;
  cigNumber?: string | undefined;
  cupNumber?: string | undefined;
  taxCode?: string | undefined;
  customerType?: CustomerType | undefined;
}
export type TaxRegistrationNumberType =
  | "TaxRegistrationNumber"
  | "LocalRegistrationNumber"
  | (string & {});
export interface RomaniaAdditionalInfo {
  taxRegistrationNumberType: TaxRegistrationNumberType;
}
export type UkraineTrnType = "Business" | "Individual" | (string & {});
export interface UkraineAdditionalInfo {
  ukraineTrnType: UkraineTrnType;
}
export type IndividualRegistrationNumber = string;
export type PolandTaxRegistrationNumberType =
  | "EUTaxRegistrationNumber"
  | "LocalTaxRegistrationNumber"
  | "LocalRegistrationNumber"
  | (string & {});
export interface PolandAdditionalInfo {
  individualRegistrationNumber?: string | undefined;
  isGroupVatEnabled?: boolean | undefined;
  taxRegistrationNumberType?: PolandTaxRegistrationNumberType | undefined;
}
export type SaudiArabiaTaxRegistrationNumberType =
  | "TaxRegistrationNumber"
  | "TaxIdentificationNumber"
  | "CommercialRegistrationNumber"
  | (string & {});
export interface SaudiArabiaAdditionalInfo {
  taxRegistrationNumberType?: SaudiArabiaTaxRegistrationNumberType | undefined;
}
export type IndonesiaTaxRegistrationNumberType =
  | "NIK"
  | "PassportNumber"
  | "NPWP"
  | "NITKU"
  | (string & {});
export type PpnExceptionDesignationCode = string;
export type DecisionNumber = string;
export interface IndonesiaAdditionalInfo {
  taxRegistrationNumberType?: IndonesiaTaxRegistrationNumberType | undefined;
  ppnExceptionDesignationCode?: string | undefined;
  decisionNumber?: string | undefined;
}
export type EnterpriseIdentificationNumber = string;
export type ElectronicTransactionCodeNumber = string;
export type PaymentVoucherNumber = string;
export type DateString = string;
export interface VietnamAdditionalInfo {
  enterpriseIdentificationNumber?: string | undefined;
  electronicTransactionCodeNumber?: string | undefined;
  paymentVoucherNumber?: string | undefined;
  paymentVoucherNumberDate?: string | undefined;
  vatCreditMethod?: boolean | undefined;
}
export type UniqueIdentificationNumber = string;
export interface EgyptAdditionalInfo {
  uniqueIdentificationNumber?: string | undefined;
  uniqueIdentificationNumberExpirationDate?: string | undefined;
}
export type ContractingAuthorityCode = string;
export interface GreeceAdditionalInfo {
  contractingAuthorityCode?: string | undefined;
}
export type UzbekistanTaxRegistrationNumberType = "Business" | "Individual" | (string & {});
export type VatRegistrationNumber = string;
export interface UzbekistanAdditionalInfo {
  taxRegistrationNumberType?: UzbekistanTaxRegistrationNumberType | undefined;
  vatRegistrationNumber?: string | undefined;
}
export interface PhilippinesAdditionalInfo {
  isVatRegistered?: boolean | undefined;
}
export type PeppolId = string;
export interface BelgiumAdditionalInfo {
  peppolId?: string | undefined;
  isMercuriusBoxEnabled?: boolean | undefined;
}
export type ChileDocumentType = "Invoice" | "Receipt" | (string & {});
export interface ChileAdditionalInfo {
  documentType?: ChileDocumentType | undefined;
  businessActivity?: string | undefined;
}
export type SirenNumber = string;
export interface FranceAdditionalInfo {
  sirenNumber: string;
  eInvoiceRoutingCode?: string | undefined;
}
export type BusinessNumber = string;
export interface MonacoAdditionalInfo {
  businessNumber: string;
}
export type EconomicIdentificationNumber = string;
export type Steuernummer = string;
export interface GermanyAdditionalInfo {
  economicIdentificationNumber?: string | undefined;
  steuernummer?: string | undefined;
}
export type MexicoTaxRegimeCode = string;
export type MexicoTaxRegimeFullName = string;
export type MexicoCfdiUsageCode = string;
export interface MexicoAdditionalInfo {
  taxRegime?: string | undefined;
  taxRegimeFullName?: string | undefined;
  cfdiUsageCode?: string | undefined;
}
export type UaeTaxRegistrationNumberType =
  | "VATTaxRegistrationNumber"
  | "LocalTaxRegistrationNumber"
  | (string & {});
export type UaePeppolId = string;
export type UaeTradeLicenseNumber = string;
export type UaeEmiratesId = string;
export interface UnitedArabEmiratesAdditionalInfo {
  taxRegistrationNumberType?: UaeTaxRegistrationNumberType | undefined;
  peppolId?: string | undefined;
  tradeLicenseNumber?: string | undefined;
  emiratesId?: string | undefined;
}
export type NorwayTaxRegistrationNumberType =
  | "TaxRegistrationNumber"
  | "LocalRegistrationNumber"
  | (string & {});
export type NorwayPeppolId = string;
export interface NorwayAdditionalInfo {
  taxRegistrationNumberType?: NorwayTaxRegistrationNumberType | undefined;
  peppolId?: string | undefined;
}
export type NewZealandPeppolId = string;
export interface NewZealandAdditionalInfo {
  peppolId?: string | undefined;
}
export interface AdditionalInfoRequest {
  malaysiaAdditionalInfo?: MalaysiaAdditionalInfo | undefined;
  israelAdditionalInfo?: IsraelAdditionalInfo | undefined;
  estoniaAdditionalInfo?: EstoniaAdditionalInfo | undefined;
  canadaAdditionalInfo?: CanadaAdditionalInfo | undefined;
  spainAdditionalInfo?: SpainAdditionalInfo | undefined;
  kenyaAdditionalInfo?: KenyaAdditionalInfo | undefined;
  southKoreaAdditionalInfo?: SouthKoreaAdditionalInfo | undefined;
  turkeyAdditionalInfo?: TurkeyAdditionalInfo | undefined;
  georgiaAdditionalInfo?: GeorgiaAdditionalInfo | undefined;
  italyAdditionalInfo?: ItalyAdditionalInfo | undefined;
  romaniaAdditionalInfo?: RomaniaAdditionalInfo | undefined;
  ukraineAdditionalInfo?: UkraineAdditionalInfo | undefined;
  polandAdditionalInfo?: PolandAdditionalInfo | undefined;
  saudiArabiaAdditionalInfo?: SaudiArabiaAdditionalInfo | undefined;
  indonesiaAdditionalInfo?: IndonesiaAdditionalInfo | undefined;
  vietnamAdditionalInfo?: VietnamAdditionalInfo | undefined;
  egyptAdditionalInfo?: EgyptAdditionalInfo | undefined;
  greeceAdditionalInfo?: GreeceAdditionalInfo | undefined;
  uzbekistanAdditionalInfo?: UzbekistanAdditionalInfo | undefined;
  philippinesAdditionalInfo?: PhilippinesAdditionalInfo | undefined;
  belgiumAdditionalInfo?: BelgiumAdditionalInfo | undefined;
  chileAdditionalInfo?: ChileAdditionalInfo | undefined;
  franceAdditionalInfo?: FranceAdditionalInfo | undefined;
  monacoAdditionalInfo?: MonacoAdditionalInfo | undefined;
  germanyAdditionalInfo?: GermanyAdditionalInfo | undefined;
  mexicoAdditionalInfo?: MexicoAdditionalInfo | undefined;
  unitedArabEmiratesAdditionalInfo?: UnitedArabEmiratesAdditionalInfo | undefined;
  norwayAdditionalInfo?: NorwayAdditionalInfo | undefined;
  newZealandAdditionalInfo?: NewZealandAdditionalInfo | undefined;
}
export type DateOfBirth = string;
export type S3BucketName = string;
export type S3Key = string;
export interface SourceS3Location {
  bucket: string;
  key: string;
}
export type TaxDocumentName = string;
export type FileBlob = Uint8Array;
export interface TaxRegistrationDocFile {
  fileName: string;
  fileContent: Uint8Array;
}
export interface TaxRegistrationDocument {
  s3Location?: SourceS3Location | undefined;
  file?: TaxRegistrationDocFile | undefined;
}
export type TaxRegistrationDocuments = TaxRegistrationDocument[];
export interface VerificationDetails {
  dateOfBirth?: string | undefined;
  taxRegistrationDocuments?: TaxRegistrationDocument[] | undefined;
}
export type CertifiedEmailId = string;
export interface TaxRegistrationEntry {
  registrationId: redacted.Redacted<string>;
  registrationType: TaxRegistrationType;
  legalName?: redacted.Redacted<string> | undefined;
  legalAddress?: Address | undefined;
  sector?: Sector | undefined;
  additionalTaxInformation?: AdditionalInfoRequest | undefined;
  verificationDetails?: VerificationDetails | undefined;
  certifiedEmailId?: redacted.Redacted<string> | undefined;
}
export interface BatchPutTaxRegistrationRequest {
  accountIds: string[];
  taxRegistrationEntry: TaxRegistrationEntry;
}
export type TaxRegistrationStatus = "Verified" | "Pending" | "Deleted" | "Rejected" | (string & {});
export interface BatchPutTaxRegistrationError_ {
  accountId: string;
  message: redacted.Redacted<string>;
  code?: string | undefined;
}
export type BatchPutTaxRegistrationErrors = BatchPutTaxRegistrationError_[];
export interface BatchPutTaxRegistrationResponse {
  status?: TaxRegistrationStatus | undefined;
  errors: BatchPutTaxRegistrationError_[];
}
export interface DeleteSupplementalTaxRegistrationRequest {
  authorityId: string;
}
export interface DeleteSupplementalTaxRegistrationResponse {}
export interface DeleteTaxRegistrationRequest {
  accountId?: string | undefined;
}
export interface DeleteTaxRegistrationResponse {}
export interface GetTaxExemptionTypesRequest {}
export type TaxExemptionTypes = TaxExemptionType[];
export interface GetTaxExemptionTypesResponse {
  taxExemptionTypes?: TaxExemptionType[] | undefined;
}
export interface GetTaxInheritanceRequest {}
export type HeritageStatus = "OptIn" | "OptOut" | (string & {});
export interface GetTaxInheritanceResponse {
  heritageStatus?: HeritageStatus | undefined;
}
export interface GetTaxRegistrationRequest {
  accountId?: string | undefined;
}
export type TaxDocumentAccessToken = string;
export interface TaxDocumentMetadata {
  taxDocumentAccessToken: redacted.Redacted<string>;
  taxDocumentName: string;
}
export type TaxDocumentMetadatas = TaxDocumentMetadata[];
export type CcmCode = string;
export type LegalNatureCode = string;
export interface BrazilAdditionalInfo {
  ccmCode?: string | undefined;
  legalNatureCode?: string | undefined;
}
export type Pan = string;
export interface IndiaAdditionalInfo {
  pan?: string | undefined;
}
export type ColombiaResponsabilidadCode = string;
export type ColombiaResponsabilidadesList = string[];
export type ColombiaTipoContribuyenteCode = string;
export interface ColombiaAdditionalInfo {
  responsibilityCodes?: string[] | undefined;
  taxpayerTypeCode?: string | undefined;
  issueDate?: string | undefined;
}
export interface AdditionalInfoResponse {
  malaysiaAdditionalInfo?: MalaysiaAdditionalInfo | undefined;
  israelAdditionalInfo?: IsraelAdditionalInfo | undefined;
  estoniaAdditionalInfo?: EstoniaAdditionalInfo | undefined;
  canadaAdditionalInfo?: CanadaAdditionalInfo | undefined;
  brazilAdditionalInfo?: BrazilAdditionalInfo | undefined;
  spainAdditionalInfo?: SpainAdditionalInfo | undefined;
  kenyaAdditionalInfo?: KenyaAdditionalInfo | undefined;
  southKoreaAdditionalInfo?: SouthKoreaAdditionalInfo | undefined;
  turkeyAdditionalInfo?: TurkeyAdditionalInfo | undefined;
  georgiaAdditionalInfo?: GeorgiaAdditionalInfo | undefined;
  italyAdditionalInfo?: ItalyAdditionalInfo | undefined;
  romaniaAdditionalInfo?: RomaniaAdditionalInfo | undefined;
  ukraineAdditionalInfo?: UkraineAdditionalInfo | undefined;
  polandAdditionalInfo?: PolandAdditionalInfo | undefined;
  saudiArabiaAdditionalInfo?: SaudiArabiaAdditionalInfo | undefined;
  indiaAdditionalInfo?: IndiaAdditionalInfo | undefined;
  indonesiaAdditionalInfo?: IndonesiaAdditionalInfo | undefined;
  vietnamAdditionalInfo?: VietnamAdditionalInfo | undefined;
  egyptAdditionalInfo?: EgyptAdditionalInfo | undefined;
  greeceAdditionalInfo?: GreeceAdditionalInfo | undefined;
  uzbekistanAdditionalInfo?: UzbekistanAdditionalInfo | undefined;
  philippinesAdditionalInfo?: PhilippinesAdditionalInfo | undefined;
  belgiumAdditionalInfo?: BelgiumAdditionalInfo | undefined;
  chileAdditionalInfo?: ChileAdditionalInfo | undefined;
  franceAdditionalInfo?: FranceAdditionalInfo | undefined;
  monacoAdditionalInfo?: MonacoAdditionalInfo | undefined;
  germanyAdditionalInfo?: GermanyAdditionalInfo | undefined;
  mexicoAdditionalInfo?: MexicoAdditionalInfo | undefined;
  colombiaAdditionalInfo?: ColombiaAdditionalInfo | undefined;
  unitedArabEmiratesAdditionalInfo?: UnitedArabEmiratesAdditionalInfo | undefined;
  norwayAdditionalInfo?: NorwayAdditionalInfo | undefined;
  newZealandAdditionalInfo?: NewZealandAdditionalInfo | undefined;
}
export type StatusReasonCode = string;
export type StatusReasonMessage = string;
export interface TaxRegistrationStatusReason {
  code?: string | undefined;
  message?: string | undefined;
}
export interface TaxRegistration {
  registrationId: redacted.Redacted<string>;
  registrationType: TaxRegistrationType;
  legalName: redacted.Redacted<string>;
  status: TaxRegistrationStatus;
  sector?: Sector | undefined;
  taxDocumentMetadatas?: TaxDocumentMetadata[] | undefined;
  certifiedEmailId?: redacted.Redacted<string> | undefined;
  additionalTaxInformation?: AdditionalInfoResponse | undefined;
  statusReason?: TaxRegistrationStatusReason | undefined;
  legalAddress: Address;
}
export interface GetTaxRegistrationResponse {
  taxRegistration?: TaxRegistration | undefined;
}
export type S3Prefix = string;
export interface DestinationS3Location {
  bucket: string;
  prefix?: string | undefined;
}
export interface GetTaxRegistrationDocumentRequest {
  destinationS3Location?: DestinationS3Location | undefined;
  taxDocumentMetadata: TaxDocumentMetadata;
}
export type DestinationFilePath = string;
export type Url = string;
export interface GetTaxRegistrationDocumentResponse {
  destinationFilePath?: string | undefined;
  presignedS3Url?: string | undefined;
}
export type MaxResults = number;
export type PaginationTokenString = string;
export interface ListSupplementalTaxRegistrationsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export type SupplementalTaxRegistrationType = "VAT" | (string & {});
export interface SupplementalTaxRegistration {
  registrationId: redacted.Redacted<string>;
  registrationType: SupplementalTaxRegistrationType;
  legalName: redacted.Redacted<string>;
  address: Address;
  authorityId: redacted.Redacted<string>;
  status: TaxRegistrationStatus;
}
export type SupplementalTaxRegistrationList = SupplementalTaxRegistration[];
export interface ListSupplementalTaxRegistrationsResponse {
  taxRegistrations: SupplementalTaxRegistration[];
  nextToken?: string | undefined;
}
export interface ListTaxExemptionsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface ListTaxExemptionsResponse {
  nextToken?: string | undefined;
  taxExemptionDetailsMap?: { [key: string]: TaxExemptionDetails | undefined } | undefined;
}
export interface ListTaxRegistrationsRequest {
  maxResults?: number | undefined;
  nextToken?: string | undefined;
}
export interface Jurisdiction {
  stateOrRegion?: string | undefined;
  countryCode: string;
}
export interface TaxRegistrationWithJurisdiction {
  registrationId: redacted.Redacted<string>;
  registrationType: TaxRegistrationType;
  legalName: redacted.Redacted<string>;
  status: TaxRegistrationStatus;
  sector?: Sector | undefined;
  taxDocumentMetadatas?: TaxDocumentMetadata[] | undefined;
  certifiedEmailId?: redacted.Redacted<string> | undefined;
  additionalTaxInformation?: AdditionalInfoResponse | undefined;
  statusReason?: TaxRegistrationStatusReason | undefined;
  jurisdiction: Jurisdiction;
}
export type InheritanceObtainedReason = string;
export interface TaxInheritanceDetails {
  parentEntityId?: string | undefined;
  inheritanceObtainedReason?: string | undefined;
}
export type AccountName = string;
export type Seller = string;
export type AddressRoleType = "TaxAddress" | "BillingAddress" | "ContactAddress" | (string & {});
export type AddressRoleMap = { [key in AddressRoleType]?: Jurisdiction | undefined };
export interface AccountMetaData {
  accountName?: redacted.Redacted<string> | undefined;
  seller?: redacted.Redacted<string> | undefined;
  address?: Address | undefined;
  addressType?: AddressRoleType | undefined;
  addressRoleMap?: { [key: string]: Jurisdiction | undefined } | undefined;
}
export interface AccountDetails {
  accountId?: redacted.Redacted<string> | undefined;
  taxRegistration?: TaxRegistrationWithJurisdiction | undefined;
  taxInheritanceDetails?: TaxInheritanceDetails | undefined;
  accountMetaData?: AccountMetaData | undefined;
}
export type AccountDetailsList = AccountDetails[];
export interface ListTaxRegistrationsResponse {
  accountDetails: AccountDetails[];
  nextToken?: string | undefined;
}
export interface SupplementalTaxRegistrationEntry {
  registrationId: redacted.Redacted<string>;
  registrationType: SupplementalTaxRegistrationType;
  legalName: redacted.Redacted<string>;
  address: Address;
}
export interface PutSupplementalTaxRegistrationRequest {
  taxRegistrationEntry: SupplementalTaxRegistrationEntry;
}
export interface PutSupplementalTaxRegistrationResponse {
  authorityId: string;
  status: TaxRegistrationStatus;
}
export type ExemptionDocumentName = string;
export type ExemptionFileBlob = Uint8Array;
export interface ExemptionCertificate {
  documentName: string;
  documentFile: Uint8Array;
}
export interface PutTaxExemptionRequest {
  accountIds: string[];
  authority: Authority;
  exemptionType: string;
  exemptionCertificate: ExemptionCertificate;
}
export interface PutTaxExemptionResponse {
  caseId?: string | undefined;
}
export interface PutTaxInheritanceRequest {
  heritageStatus?: HeritageStatus | undefined;
}
export interface PutTaxInheritanceResponse {}
export interface PutTaxRegistrationRequest {
  accountId?: string | undefined;
  taxRegistrationEntry: TaxRegistrationEntry;
}
export interface PutTaxRegistrationResponse {
  status?: TaxRegistrationStatus | undefined;
}
export type ValidationExceptionErrorCode =
  | "MalformedToken"
  | "ExpiredToken"
  | "InvalidToken"
  | "FieldValidationFailed"
  | "MissingInput"
  | "NonIndiaCustomerCanNotSetPAN"
  | "GSTExistenceBlockSetPAN"
  | (string & {});
export type FieldName = string;
export interface ValidationExceptionField {
  name: string;
}
export type ValidationExceptionFieldList = ValidationExceptionField[];
export type BatchDeleteTaxRegistrationError =
  | ConflictException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Deletes tax registration for multiple accounts in batch. This can be used to delete tax registrations for up to five accounts in one batch.
 *
 * This API operation can't be used to delete your tax registration in Brazil. Use the Payment preferences page in the Billing and Cost Management console instead.
 */
export const batchDeleteTaxRegistration: API.OperationMethod<
  BatchDeleteTaxRegistrationRequest & RegionInput,
  BatchDeleteTaxRegistrationResponse,
  BatchDeleteTaxRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(544, __c17, 0) as any as S.Schema<BatchDeleteTaxRegistrationRequest>,
  output: __S(547, __c17, 3) as any as S.Schema<BatchDeleteTaxRegistrationResponse>,
  errors: [ConflictException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchDeleteTaxRegistration",
  telemetry: TELEMETRY,
  span: "BatchDeleteTaxRegistration",
}));

export type BatchGetTaxExemptionsError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Get the active tax exemptions for a given list of accounts. The IAM action is `tax:GetExemptions`.
 */
export const batchGetTaxExemptions: API.OperationMethod<
  BatchGetTaxExemptionsRequest & RegionInput,
  BatchGetTaxExemptionsResponse,
  BatchGetTaxExemptionsError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(608, __c19, 0) as any as S.Schema<BatchGetTaxExemptionsRequest>,
  output: __S(609, __c19, 1) as any as S.Schema<BatchGetTaxExemptionsResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchGetTaxExemptions",
  telemetry: TELEMETRY,
  span: "BatchGetTaxExemptions",
}));

export type BatchPutTaxRegistrationError =
  | ConflictException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Adds or updates tax registration for multiple accounts in batch. This can be used to add or update tax registrations for up to five accounts in one batch. You can't set a TRN if there's a pending TRN. You'll need to delete the pending TRN first.
 *
 * To call this API operation for specific countries, see the following country-specific requirements.
 *
 * **Argentina**
 *
 * - `RegistrationType` valid values are `CUIT` (Clave Única de Identificación Tributaria) and `CDI` (Clave de Identificación).
 *
 * **Bangladesh**
 *
 * - You must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * **Brazil**
 *
 * - You must complete the tax registration process in the Payment preferences page in the Billing and Cost Management console. After your TRN and billing address are verified, you can call this API operation.
 *
 * - For Amazon Web Services accounts created through Organizations, you can call this API operation when you don't have a billing address.
 *
 * **Colombia**
 *
 * - You can provide a Registro Único Tributario (RUT) document in the **verificationDetails** field.
 *
 * - If you provide the RUT document, you do not need to provide address and legal name. These will be populated based on your document.
 *
 * **Georgia**
 *
 * - The valid `personType` values are `Physical Person` and `Business`.
 *
 * **Indonesia**
 *
 * - `PutTaxRegistration`: The use of this operation to submit tax information is subject to the Amazon Web Services service terms. By submitting, you're providing consent for Amazon Web Services to validate NIK, NPWP, and NITKU data, provided by you with the Directorate General of Taxes of Indonesia in accordance with the Minister of Finance Regulation (PMK) Number 112/PMK.03/2022.
 *
 * - `BatchPutTaxRegistration`: The use of this operation to submit tax information is subject to the Amazon Web Services service terms. By submitting, you're providing consent for Amazon Web Services to validate NIK, NPWP, and NITKU data, provided by you with the Directorate General of Taxes of Indonesia in accordance with the Minister of Finance Regulation (PMK) Number 112/PMK.03/2022, through our third-party partner PT Achilles Advanced Management (OnlinePajak).
 *
 * - You must specify the `taxRegistrationNumberType` in the `indonesiaAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If you specify `decisionNumber`, you must specify the `ppnExceptionDesignationCode` in the `indonesiaAdditionalInfo` field of the `additionalTaxInformation` object. If the `taxRegistrationNumberType` is set to NPWP or NITKU, valid values for `ppnExceptionDesignationCode` are either `01`, `02`, `03`, `07`, or `08`.
 *
 * For other `taxRegistrationNumberType` values, `ppnExceptionDesignationCode` must be either `01`, `07`, or `08`.
 *
 * - If `ppnExceptionDesignationCode` is `07` or `08`, you must specify the `decisionNumber` in the `indonesiaAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Kenya**
 *
 * - You must specify the `personType` in the `kenyaAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If the `personType` is `Physical Person`, you must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * **Malaysia**
 *
 * - The sector valid values are `Business` and `Individual`.
 *
 * - `RegistrationType` valid values are `NRIC` for individual, and TIN and sales and service tax (SST) for Business.
 *
 * - For individual, you can specify the `taxInformationNumber` in `MalaysiaAdditionalInfo` with NRIC type, and a valid `MyKad` or NRIC number.
 *
 * - For business, you must specify a `businessRegistrationNumber` in `MalaysiaAdditionalInfo` with a TIN type and tax identification number.
 *
 * - For business resellers, you must specify a `businessRegistrationNumber` and `taxInformationNumber` in `MalaysiaAdditionalInfo` with a sales and service tax (SST) type and a valid SST number.
 *
 * - For business resellers with service codes, you must specify `businessRegistrationNumber`, `taxInformationNumber`, and distinct `serviceTaxCodes` in `MalaysiaAdditionalInfo` with a SST type and valid sales and service tax (SST) number. By using this API operation, Amazon Web Services registers your self-declaration that you're an authorized business reseller registered with the Royal Malaysia Customs Department (RMCD), and have a valid SST number.
 *
 * - Amazon Web Services reserves the right to seek additional information and/or take other actions to support your self-declaration as appropriate.
 *
 * - Amazon Web Services is currently registered under the following service tax codes. You must include at least one of the service tax codes in the service tax code strings to declare yourself as an authorized registered business reseller.
 *
 * Taxable service and service tax codes:
 *
 * Consultancy - 9907061674
 *
 * Training or coaching service - 9907071685
 *
 * IT service - 9907101676
 *
 * Digital services and electronic medium - 9907121690
 *
 * **Mexico**
 *
 * - You must provide a Constancia de Situación fiscal (CSF) document in the **verificationDetails** field.
 *
 * - You do not need to provide address and legal name. These will be populated based on your tax registration number.
 *
 * **Nepal**
 *
 * - The sector valid values are `Business` and `Individual`.
 *
 * **New Zealand**
 *
 * - You can optionally specify the `sector`. Valid values are `Government` and `Business`. Non-government customers use `Business`.
 *
 * - If your `sector` is `Government`, you can optionally specify the `peppolId` in the `newZealandAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Norway**
 *
 * - You can optionally specify the `taxRegistrationNumberType` in the `norwayAdditionalInfo` field of the `additionalTaxInformation` object. Valid values are `TaxRegistrationNumber` and `LocalRegistrationNumber`. Use `LocalRegistrationNumber` to register a Norwegian Organisation Number for a business that isn't VAT registered. In that case, the `registrationId` must be the 9-digit Organisation Number.
 *
 * - You can optionally specify the `peppolId` in the `norwayAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Saudi Arabia**
 *
 * - For `address`, you must specify `addressLine3`.
 *
 * **South Korea**
 *
 * - You must specify the `certifiedEmailId` and `legalName` in the `TaxRegistrationEntry` object. Use Korean characters for `legalName`.
 *
 * - You must specify the `businessRepresentativeName`, `itemOfBusiness`, and `lineOfBusiness` in the `southKoreaAdditionalInfo` field of the `additionalTaxInformation` object. Use Korean characters for these fields.
 *
 * - You must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * - For the `address` object, use Korean characters for `addressLine1`, `addressLine2` `city`, `postalCode`, and `stateOrRegion`.
 *
 * **Spain**
 *
 * - You must specify the `registrationType` in the `spainAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If the `registrationType` is `Local`, you must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * **Turkey**
 *
 * - You must specify the `sector` in the `taxRegistrationEntry` object.
 *
 * - If your `sector` is `Business`, `Individual`, or `Government`:
 *
 * - Specify the `taxOffice`. If your `sector` is `Individual`, don't enter this value.
 *
 * - (Optional) Specify the `kepEmailId`. If your `sector` is `Individual`, don't enter this value.
 *
 * - **Note:** In the **Tax Settings** page of the Billing console, `Government` appears as **Public institutions**
 *
 * - If your `sector` is `Business` and you're subject to KDV tax, you must specify your industry in the `industries` field.
 *
 * - For `address`, you must specify `districtOrCounty`.
 *
 * **Ukraine**
 *
 * - The sector valid values are `Business` and `Individual`.
 *
 * **United Arab Emirates**
 *
 * - You must specify the `taxRegistrationNumberType` in the `unitedArabEmiratesAdditionalInfo` field of the `additionalTaxInformation` object. Valid values are `VATTaxRegistrationNumber` and `LocalTaxRegistrationNumber` (Corporate Tax).
 *
 * - You can optionally specify the `peppolId`, `tradeLicenseNumber`, and `emiratesId` in the `unitedArabEmiratesAdditionalInfo` field.
 *
 * **Uruguay**
 *
 * - `RegistrationType` valid values are `RUT` (Registro Único Tributario), `NIE` (Numero de Identificacion del Extranjero), and `CI` (Cedula Identidad).
 *
 * **Vietnam**
 *
 * - You must specify the `vatCreditMethod` in the `vietnamAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If `vatCreditMethod` is `true`, the sector must be `Business`, and you must specify the `enterpriseIdentificationNumber`, `electronicTransactionCodeNumber`, `paymentVoucherNumber`, and `paymentVoucherNumberDate`.
 *
 * - If `vatCreditMethod` is `false`, the sector must be `Individual`, and you must not specify those four fields. The tax registration number can also be 12 digits.
 *
 * **Philippines**
 *
 * - You can optionally specify the `isVatRegistered` in the `philippinesAdditionalInfo` field of the `additionalTaxInformation` object to indicate your VAT registration status with the Bureau of Internal Revenue (BIR).
 *
 * **Belgium**
 *
 * - You can optionally specify the `peppolId` in the `belgiumAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Chile**
 *
 * - You can optionally specify the `documentType` and `businessActivity` in the `chileAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **France**
 *
 * - You must specify the `sirenNumber` in the `franceAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - You can optionally specify the `eInvoiceRoutingCode` in the `franceAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Monaco**
 *
 * - You must specify the `businessNumber` in the `monacoAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Germany**
 *
 * - You must provide at least one of the following: a Tax Registration Number (TRN) (`registrationId`), the `economicIdentificationNumber`, or the `steuernummer`.
 *
 * - You can optionally specify the `economicIdentificationNumber` (Wirtschafts-Identifikationsnummer, or W-IdNr) and the `steuernummer` (tax number issued by the local tax office) in the `germanyAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Poland**
 *
 * - You can optionally specify the `taxRegistrationNumberType` in the `polandAdditionalInfo` field of the `additionalTaxInformation` object. Valid values are `EUTaxRegistrationNumber`, `LocalTaxRegistrationNumber`, or `LocalRegistrationNumber`.
 */
export const batchPutTaxRegistration: API.OperationMethod<
  BatchPutTaxRegistrationRequest & RegionInput,
  BatchPutTaxRegistrationResponse,
  BatchPutTaxRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(736, __c23, 0) as any as S.Schema<BatchPutTaxRegistrationRequest>,
  output: __S(739, __c23, 3) as any as S.Schema<BatchPutTaxRegistrationResponse>,
  errors: [ConflictException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "BatchPutTaxRegistration",
  telemetry: TELEMETRY,
  span: "BatchPutTaxRegistration",
}));

export type DeleteSupplementalTaxRegistrationError =
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes a supplemental tax registration for a single account.
 */
export const deleteSupplementalTaxRegistration: API.OperationMethod<
  DeleteSupplementalTaxRegistrationRequest & RegionInput,
  DeleteSupplementalTaxRegistrationResponse,
  DeleteSupplementalTaxRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(0, __c0, 0) as any as S.Schema<DeleteSupplementalTaxRegistrationRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteSupplementalTaxRegistrationResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteSupplementalTaxRegistration",
  telemetry: TELEMETRY,
  span: "DeleteSupplementalTaxRegistration",
}));

export type DeleteTaxRegistrationError =
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Deletes tax registration for a single account.
 *
 * This API operation can't be used to delete your tax registration in Brazil. Use the Payment preferences page in the Billing and Cost Management console instead.
 */
export const deleteTaxRegistration: API.OperationMethod<
  DeleteTaxRegistrationRequest & RegionInput,
  DeleteTaxRegistrationResponse,
  DeleteTaxRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(64, __c2, 0) as any as S.Schema<DeleteTaxRegistrationRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<DeleteTaxRegistrationResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "DeleteTaxRegistration",
  telemetry: TELEMETRY,
  span: "DeleteTaxRegistration",
}));

export type GetTaxExemptionTypesError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Get supported tax exemption types. The IAM action is `tax:GetExemptions`.
 */
export const getTaxExemptionTypes: API.OperationMethod<
  GetTaxExemptionTypesRequest & RegionInput,
  GetTaxExemptionTypesResponse,
  GetTaxExemptionTypesError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(96, __c3, 0) as any as S.Schema<GetTaxExemptionTypesRequest>,
  output: __S(98, __c3, 2) as any as S.Schema<GetTaxExemptionTypesResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTaxExemptionTypes",
  telemetry: TELEMETRY,
  span: "GetTaxExemptionTypes",
}));

export type GetTaxInheritanceError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * The get account tax inheritance status.
 */
export const getTaxInheritance: API.OperationMethod<
  GetTaxInheritanceRequest & RegionInput,
  GetTaxInheritanceResponse,
  GetTaxInheritanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(128, __c4, 0) as any as S.Schema<GetTaxInheritanceRequest>,
  output: __S(129, __c4, 1) as any as S.Schema<GetTaxInheritanceResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTaxInheritance",
  telemetry: TELEMETRY,
  span: "GetTaxInheritance",
}));

export type GetTaxRegistrationError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves tax registration for a single account.
 */
export const getTaxRegistration: API.OperationMethod<
  GetTaxRegistrationRequest & RegionInput,
  GetTaxRegistrationResponse,
  GetTaxRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(160, __c5, 0) as any as S.Schema<GetTaxRegistrationRequest>,
  output: __S(162, __c5, 2) as any as S.Schema<GetTaxRegistrationResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTaxRegistration",
  telemetry: TELEMETRY,
  span: "GetTaxRegistration",
}));

export type GetTaxRegistrationDocumentError =
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Downloads your tax documents to the Amazon S3 bucket that you specify in your request.
 */
export const getTaxRegistrationDocument: API.OperationMethod<
  GetTaxRegistrationDocumentRequest & RegionInput,
  GetTaxRegistrationDocumentResponse,
  GetTaxRegistrationDocumentError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(257, __c8, 1) as any as S.Schema<GetTaxRegistrationDocumentRequest>,
  output: __S(258, __c8, 2) as any as S.Schema<GetTaxRegistrationDocumentResponse>,
  errors: [InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "GetTaxRegistrationDocument",
  telemetry: TELEMETRY,
  span: "GetTaxRegistrationDocument",
}));

export type ListSupplementalTaxRegistrationsError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves supplemental tax registrations for a single account.
 */
export const listSupplementalTaxRegistrations: API.PaginatedOperationMethod<
  ListSupplementalTaxRegistrationsRequest & RegionInput,
  ListSupplementalTaxRegistrationsResponse,
  ListSupplementalTaxRegistrationsError,
  Credentials | HttpClient.HttpClient,
  SupplementalTaxRegistration
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(288, __c9, 0) as any as S.Schema<ListSupplementalTaxRegistrationsRequest>,
  output: __S(291, __c9, 3) as any as S.Schema<ListSupplementalTaxRegistrationsResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListSupplementalTaxRegistrations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "taxRegistrations",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListSupplementalTaxRegistrations",
})) as any;

export type ListTaxExemptionsError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the tax exemption of accounts listed in a consolidated billing family. The IAM action is `tax:GetExemptions`.
 */
export const listTaxExemptions: API.PaginatedOperationMethod<
  ListTaxExemptionsRequest & RegionInput,
  ListTaxExemptionsResponse,
  ListTaxExemptionsError,
  Credentials | HttpClient.HttpClient,
  unknown
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(320, __c10, 0) as any as S.Schema<ListTaxExemptionsRequest>,
  output: __S(321, __c10, 1) as any as S.Schema<ListTaxExemptionsResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTaxExemptions",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "taxExemptionDetailsMap",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTaxExemptions",
})) as any;

export type ListTaxRegistrationsError =
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Retrieves the tax registration of accounts listed in a consolidated billing family. This can be used to retrieve up to 100 accounts' tax registrations in one call (default 50).
 */
export const listTaxRegistrations: API.PaginatedOperationMethod<
  ListTaxRegistrationsRequest & RegionInput,
  ListTaxRegistrationsResponse,
  ListTaxRegistrationsError,
  Credentials | HttpClient.HttpClient,
  AccountDetails
> = /*@__PURE__*/ API.makePaginated(() => ({
  input: __S(352, __c11, 0) as any as S.Schema<ListTaxRegistrationsRequest>,
  output: __S(360, __c11, 8) as any as S.Schema<ListTaxRegistrationsResponse>,
  errors: [InternalServerException, ResourceNotFoundException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "ListTaxRegistrations",
  pagination: {
    inputToken: "nextToken",
    outputToken: "nextToken",
    items: "accountDetails",
    pageSize: "maxResults",
  } as const,
  telemetry: TELEMETRY,
  span: "ListTaxRegistrations",
})) as any;

export type PutSupplementalTaxRegistrationError =
  | ConflictException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Stores supplemental tax registration for a single account.
 */
export const putSupplementalTaxRegistration: API.OperationMethod<
  PutSupplementalTaxRegistrationRequest & RegionInput,
  PutSupplementalTaxRegistrationResponse,
  PutSupplementalTaxRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(385, __c12, 1) as any as S.Schema<PutSupplementalTaxRegistrationRequest>,
  output: __S(386, __c12, 2) as any as S.Schema<PutSupplementalTaxRegistrationResponse>,
  errors: [ConflictException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutSupplementalTaxRegistration",
  telemetry: TELEMETRY,
  span: "PutSupplementalTaxRegistration",
}));

export type PutTaxExemptionError =
  | AccessDeniedException
  | AttachmentUploadException
  | CaseCreationLimitExceededException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * Adds the tax exemption for a single account or all accounts listed in a consolidated billing family. The IAM action is `tax:UpdateExemptions`.
 */
export const putTaxExemption: API.OperationMethod<
  PutTaxExemptionRequest & RegionInput,
  PutTaxExemptionResponse,
  PutTaxExemptionError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(417, __c13, 1) as any as S.Schema<PutTaxExemptionRequest>,
  output: __S(418, __c13, 2) as any as S.Schema<PutTaxExemptionResponse>,
  errors: [
    AccessDeniedException,
    AttachmentUploadException,
    CaseCreationLimitExceededException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutTaxExemption",
  telemetry: TELEMETRY,
  span: "PutTaxExemption",
}));

export type PutTaxInheritanceError =
  | ConflictException
  | InternalServerException
  | ResourceNotFoundException
  | ValidationException
  | CommonErrors;
/**
 * The updated tax inheritance status.
 */
export const putTaxInheritance: API.OperationMethod<
  PutTaxInheritanceRequest & RegionInput,
  PutTaxInheritanceResponse,
  PutTaxInheritanceError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(448, __c14, 0) as any as S.Schema<PutTaxInheritanceRequest>,
  output: __S(32, __c1, 0) as any as S.Schema<PutTaxInheritanceResponse>,
  errors: [
    ConflictException,
    InternalServerException,
    ResourceNotFoundException,
    ValidationException,
  ],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutTaxInheritance",
  telemetry: TELEMETRY,
  span: "PutTaxInheritance",
}));

export type PutTaxRegistrationError =
  | ConflictException
  | InternalServerException
  | ValidationException
  | CommonErrors;
/**
 * Adds or updates tax registration for a single account. You can't set a TRN if there's a pending TRN. You'll need to delete the pending TRN first.
 *
 * To call this API operation for specific countries, see the following country-specific requirements.
 *
 * **Argentina**
 *
 * - `RegistrationType` valid values are `CUIT` (Clave Única de Identificación Tributaria) and `CDI` (Clave de Identificación).
 *
 * **Bangladesh**
 *
 * - You must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * **Brazil**
 *
 * - You must complete the tax registration process in the Payment preferences page in the Billing and Cost Management console. After your TRN and billing address are verified, you can call this API operation.
 *
 * - For Amazon Web Services accounts created through Organizations, you can call this API operation when you don't have a billing address.
 *
 * **Colombia**
 *
 * - You can provide a Registro Único Tributario (RUT) document in the **verificationDetails** field.
 *
 * - If you provide the RUT document, you do not need to provide address and legal name. These will be populated based on your document.
 *
 * **Georgia**
 *
 * - The valid `personType` values are `Physical Person` and `Business`.
 *
 * **Indonesia**
 *
 * - `PutTaxRegistration`: The use of this operation to submit tax information is subject to the Amazon Web Services service terms. By submitting, you're providing consent for Amazon Web Services to validate NIK, NPWP, and NITKU data, provided by you with the Directorate General of Taxes of Indonesia in accordance with the Minister of Finance Regulation (PMK) Number 112/PMK.03/2022.
 *
 * - `BatchPutTaxRegistration`: The use of this operation to submit tax information is subject to the Amazon Web Services service terms. By submitting, you're providing consent for Amazon Web Services to validate NIK, NPWP, and NITKU data, provided by you with the Directorate General of Taxes of Indonesia in accordance with the Minister of Finance Regulation (PMK) Number 112/PMK.03/2022, through our third-party partner PT Achilles Advanced Management (OnlinePajak).
 *
 * - You must specify the `taxRegistrationNumberType` in the `indonesiaAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If you specify `decisionNumber`, you must specify the `ppnExceptionDesignationCode` in the `indonesiaAdditionalInfo` field of the `additionalTaxInformation` object. If the `taxRegistrationNumberType` is set to NPWP or NITKU, valid values for `ppnExceptionDesignationCode` are either `01`, `02`, `03`, `07`, or `08`.
 *
 * For other `taxRegistrationNumberType` values, `ppnExceptionDesignationCode` must be either `01`, `07`, or `08`.
 *
 * - If `ppnExceptionDesignationCode` is `07` or `08`, you must specify the `decisionNumber` in the `indonesiaAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Kenya**
 *
 * - You must specify the `personType` in the `kenyaAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If the `personType` is `Physical Person`, you must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * **Malaysia**
 *
 * - The sector valid values are `Business` and `Individual`.
 *
 * - `RegistrationType` valid values are `NRIC` for individual, and TIN and sales and service tax (SST) for Business.
 *
 * - For individual, you can specify the `taxInformationNumber` in `MalaysiaAdditionalInfo` with NRIC type, and a valid `MyKad` or NRIC number.
 *
 * - For business, you must specify a `businessRegistrationNumber` in `MalaysiaAdditionalInfo` with a TIN type and tax identification number.
 *
 * - For business resellers, you must specify a `businessRegistrationNumber` and `taxInformationNumber` in `MalaysiaAdditionalInfo` with a sales and service tax (SST) type and a valid SST number.
 *
 * - For business resellers with service codes, you must specify `businessRegistrationNumber`, `taxInformationNumber`, and distinct `serviceTaxCodes` in `MalaysiaAdditionalInfo` with a SST type and valid sales and service tax (SST) number. By using this API operation, Amazon Web Services registers your self-declaration that you're an authorized business reseller registered with the Royal Malaysia Customs Department (RMCD), and have a valid SST number.
 *
 * - Amazon Web Services reserves the right to seek additional information and/or take other actions to support your self-declaration as appropriate.
 *
 * - Amazon Web Services is currently registered under the following service tax codes. You must include at least one of the service tax codes in the service tax code strings to declare yourself as an authorized registered business reseller.
 *
 * Taxable service and service tax codes:
 *
 * Consultancy - 9907061674
 *
 * Training or coaching service - 9907071685
 *
 * IT service - 9907101676
 *
 * Digital services and electronic medium - 9907121690
 *
 * **Mexico**
 *
 * - You must provide a Constancia de Situación fiscal (CSF) document in the **verificationDetails** field.
 *
 * - You do not need to provide address and legal name. These will be populated based on your tax registration number.
 *
 * **Nepal**
 *
 * - The sector valid values are `Business` and `Individual`.
 *
 * **New Zealand**
 *
 * - You can optionally specify the `sector`. Valid values are `Government` and `Business`. Non-government customers use `Business`.
 *
 * - If your `sector` is `Government`, you can optionally specify the `peppolId` in the `newZealandAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Norway**
 *
 * - You can optionally specify the `taxRegistrationNumberType` in the `norwayAdditionalInfo` field of the `additionalTaxInformation` object. Valid values are `TaxRegistrationNumber` and `LocalRegistrationNumber`. Use `LocalRegistrationNumber` to register a Norwegian Organisation Number for a business that isn't VAT registered. In that case, the `registrationId` must be the 9-digit Organisation Number.
 *
 * - You can optionally specify the `peppolId` in the `norwayAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Saudi Arabia**
 *
 * - For `address`, you must specify `addressLine3`.
 *
 * **South Korea**
 *
 * - You must specify the `certifiedEmailId` and `legalName` in the `TaxRegistrationEntry` object. Use Korean characters for `legalName`.
 *
 * - You must specify the `businessRepresentativeName`, `itemOfBusiness`, and `lineOfBusiness` in the `southKoreaAdditionalInfo` field of the `additionalTaxInformation` object. Use Korean characters for these fields.
 *
 * - You must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * - For the `address` object, use Korean characters for `addressLine1`, `addressLine2` `city`, `postalCode`, and `stateOrRegion`.
 *
 * **Spain**
 *
 * - You must specify the `registrationType` in the `spainAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If the `registrationType` is `Local`, you must specify the tax registration certificate document in the `taxRegistrationDocuments` field of the `VerificationDetails` object.
 *
 * **Turkey**
 *
 * - You must specify the `sector` in the `taxRegistrationEntry` object.
 *
 * - If your `sector` is `Business`, `Individual`, or `Government`:
 *
 * - Specify the `taxOffice`. If your `sector` is `Individual`, don't enter this value.
 *
 * - (Optional) Specify the `kepEmailId`. If your `sector` is `Individual`, don't enter this value.
 *
 * - **Note:** In the **Tax Settings** page of the Billing console, `Government` appears as **Public institutions**
 *
 * - If your `sector` is `Business` and you're subject to KDV tax, you must specify your industry in the `industries` field.
 *
 * - For `address`, you must specify `districtOrCounty`.
 *
 * **Ukraine**
 *
 * - The sector valid values are `Business` and `Individual`.
 *
 * **United Arab Emirates**
 *
 * - You must specify the `taxRegistrationNumberType` in the `unitedArabEmiratesAdditionalInfo` field of the `additionalTaxInformation` object. Valid values are `VATTaxRegistrationNumber` and `LocalTaxRegistrationNumber` (Corporate Tax).
 *
 * - You can optionally specify the `peppolId`, `tradeLicenseNumber`, and `emiratesId` in the `unitedArabEmiratesAdditionalInfo` field.
 *
 * **Uruguay**
 *
 * - `RegistrationType` valid values are `RUT` (Registro Único Tributario), `NIE` (Numero de Identificacion del Extranjero), and `CI` (Cedula Identidad).
 *
 * **Vietnam**
 *
 * - You must specify the `vatCreditMethod` in the `vietnamAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - If `vatCreditMethod` is `true`, the sector must be `Business`, and you must specify the `enterpriseIdentificationNumber`, `electronicTransactionCodeNumber`, `paymentVoucherNumber`, and `paymentVoucherNumberDate`.
 *
 * - If `vatCreditMethod` is `false`, the sector must be `Individual`, and you must not specify those four fields. The tax registration number can also be 12 digits.
 *
 * **Philippines**
 *
 * - You can optionally specify the `isVatRegistered` in the `philippinesAdditionalInfo` field of the `additionalTaxInformation` object to indicate your VAT registration status with the Bureau of Internal Revenue (BIR).
 *
 * **Belgium**
 *
 * - You can optionally specify the `peppolId` in the `belgiumAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Chile**
 *
 * - You can optionally specify the `documentType` and `businessActivity` in the `chileAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **France**
 *
 * - You must specify the `sirenNumber` in the `franceAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * - You can optionally specify the `eInvoiceRoutingCode` in the `franceAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Monaco**
 *
 * - You must specify the `businessNumber` in the `monacoAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Germany**
 *
 * - You must provide at least one of the following: a Tax Registration Number (TRN) (`registrationId`), the `economicIdentificationNumber`, or the `steuernummer`.
 *
 * - You can optionally specify the `economicIdentificationNumber` (Wirtschafts-Identifikationsnummer, or W-IdNr) and the `steuernummer` (tax number issued by the local tax office) in the `germanyAdditionalInfo` field of the `additionalTaxInformation` object.
 *
 * **Poland**
 *
 * - You can optionally specify the `taxRegistrationNumberType` in the `polandAdditionalInfo` field of the `additionalTaxInformation` object. Valid values are `EUTaxRegistrationNumber`, `LocalTaxRegistrationNumber`, or `LocalRegistrationNumber`.
 */
export const putTaxRegistration: API.OperationMethod<
  PutTaxRegistrationRequest & RegionInput,
  PutTaxRegistrationResponse,
  PutTaxRegistrationError,
  Credentials | HttpClient.HttpClient
> = /*@__PURE__*/ API.make(() => ({
  input: __S(480, __c15, 0) as any as S.Schema<PutTaxRegistrationRequest>,
  output: __S(481, __c15, 1) as any as S.Schema<PutTaxRegistrationResponse>,
  errors: [ConflictException, InternalServerException, ValidationException],
  serviceErrors: AwsServiceErrors,
  protocol: AwsProtocol,
  retry: Retry,
  operationName: "PutTaxRegistration",
  telemetry: TELEMETRY,
  span: "PutTaxRegistration",
}));

// Schema builders: each runs one schema initializer, on that schema's first use.
function __c0(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ authorityId: S.String }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteSupplementalTaxRegistration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteSupplementalTaxRegistrationRequest" });
  }
}
function __c1(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({})).annotate({
        identifier: "DeleteSupplementalTaxRegistrationResponse",
      });
  }
}
function __c2(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ accountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/DeleteTaxRegistration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "DeleteTaxRegistrationRequest" });
  }
}
function __c3(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTaxExemptionTypes" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTaxExemptionTypesRequest" });
    case 1:
      return S.Array(__S(641, __c20, 1));
    case 2:
      return S.suspend(() =>
        S.Struct({ taxExemptionTypes: S.optional(__S(97, __c3, 1)) }),
      ).annotate({ identifier: "GetTaxExemptionTypesResponse" });
  }
}
function __c4(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({}).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTaxInheritance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTaxInheritanceRequest" });
    case 1:
      return S.suspend(() => S.Struct({ heritageStatus: S.optional(S.String) })).annotate({
        identifier: "GetTaxInheritanceResponse",
      });
  }
}
function __c5(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ accountId: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTaxRegistration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTaxRegistrationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registrationId: SensitiveString,
          registrationType: S.String,
          legalName: SensitiveString,
          status: S.String,
          sector: S.optional(S.String),
          taxDocumentMetadatas: S.optional(__S(224, __c7, 0)),
          certifiedEmailId: S.optional(SensitiveString),
          additionalTaxInformation: S.optional(__S(228, __c7, 4)),
          statusReason: S.optional(__S(229, __c7, 5)),
          legalAddress: __S(768, __c24, 0),
        }),
      ).annotate({ identifier: "TaxRegistration" });
    case 2:
      return S.suspend(() => S.Struct({ taxRegistration: S.optional(__S(161, __c5, 1)) })).annotate(
        { identifier: "GetTaxRegistrationResponse" },
      );
  }
}
function __c6(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ taxDocumentAccessToken: SensitiveString, taxDocumentName: S.String }),
      ).annotate({ identifier: "TaxDocumentMetadata" });
  }
}
function __c7(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(192, __c6, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({ ccmCode: S.optional(S.String), legalNatureCode: S.optional(S.String) }),
      ).annotate({ identifier: "BrazilAdditionalInfo" });
    case 2:
      return S.suspend(() => S.Struct({ pan: S.optional(S.String) })).annotate({
        identifier: "IndiaAdditionalInfo",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          responsibilityCodes: S.optional(__S(576, __c18, 0)),
          taxpayerTypeCode: S.optional(S.String),
          issueDate: S.optional(S.String),
        }),
      ).annotate({ identifier: "ColombiaAdditionalInfo" });
    case 4:
      return S.suspend(() =>
        S.Struct({
          malaysiaAdditionalInfo: S.optional(__S(801, __c25, 1)),
          israelAdditionalInfo: S.optional(__S(802, __c25, 2)),
          estoniaAdditionalInfo: S.optional(__S(803, __c25, 3)),
          canadaAdditionalInfo: S.optional(__S(804, __c25, 4)),
          brazilAdditionalInfo: S.optional(__S(225, __c7, 1)),
          spainAdditionalInfo: S.optional(__S(805, __c25, 5)),
          kenyaAdditionalInfo: S.optional(__S(806, __c25, 6)),
          southKoreaAdditionalInfo: S.optional(__S(807, __c25, 7)),
          turkeyAdditionalInfo: S.optional(__S(808, __c25, 8)),
          georgiaAdditionalInfo: S.optional(__S(806, __c25, 6)),
          italyAdditionalInfo: S.optional(__S(809, __c25, 9)),
          romaniaAdditionalInfo: S.optional(__S(810, __c25, 10)),
          ukraineAdditionalInfo: S.optional(__S(811, __c25, 11)),
          polandAdditionalInfo: S.optional(__S(812, __c25, 12)),
          saudiArabiaAdditionalInfo: S.optional(__S(813, __c25, 13)),
          indiaAdditionalInfo: S.optional(__S(226, __c7, 2)),
          indonesiaAdditionalInfo: S.optional(__S(814, __c25, 14)),
          vietnamAdditionalInfo: S.optional(__S(815, __c25, 15)),
          egyptAdditionalInfo: S.optional(__S(816, __c25, 16)),
          greeceAdditionalInfo: S.optional(__S(817, __c25, 17)),
          uzbekistanAdditionalInfo: S.optional(__S(818, __c25, 18)),
          philippinesAdditionalInfo: S.optional(__S(819, __c25, 19)),
          belgiumAdditionalInfo: S.optional(__S(820, __c25, 20)),
          chileAdditionalInfo: S.optional(__S(821, __c25, 21)),
          franceAdditionalInfo: S.optional(__S(822, __c25, 22)),
          monacoAdditionalInfo: S.optional(__S(823, __c25, 23)),
          germanyAdditionalInfo: S.optional(__S(824, __c25, 24)),
          mexicoAdditionalInfo: S.optional(__S(825, __c25, 25)),
          colombiaAdditionalInfo: S.optional(__S(227, __c7, 3)),
          unitedArabEmiratesAdditionalInfo: S.optional(__S(826, __c25, 26)),
          norwayAdditionalInfo: S.optional(__S(827, __c25, 27)),
          newZealandAdditionalInfo: S.optional(__S(828, __c25, 28)),
        }),
      ).annotate({ identifier: "AdditionalInfoResponse" });
    case 5:
      return S.suspend(() =>
        S.Struct({ code: S.optional(S.String), message: S.optional(S.String) }),
      ).annotate({ identifier: "TaxRegistrationStatusReason" });
  }
}
function __c8(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ bucket: S.String, prefix: S.optional(S.String) })).annotate(
        { identifier: "DestinationS3Location" },
      );
    case 1:
      return S.suspend(() =>
        S.Struct({
          destinationS3Location: S.optional(__S(256, __c8, 0)),
          taxDocumentMetadata: __S(192, __c6, 0),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/GetTaxRegistrationDocument" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "GetTaxRegistrationDocumentRequest" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          destinationFilePath: S.optional(S.String),
          presignedS3Url: S.optional(S.String),
        }),
      ).annotate({ identifier: "GetTaxRegistrationDocumentResponse" });
  }
}
function __c9(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListSupplementalTaxRegistrations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListSupplementalTaxRegistrationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          registrationId: SensitiveString,
          registrationType: S.String,
          legalName: SensitiveString,
          address: __S(768, __c24, 0),
          authorityId: SensitiveString,
          status: S.String,
        }),
      ).annotate({ identifier: "SupplementalTaxRegistration" });
    case 2:
      return S.Array(__S(289, __c9, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ taxRegistrations: __S(290, __c9, 2), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListSupplementalTaxRegistrationsResponse" });
  }
}
function __c10(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListTaxExemptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTaxExemptionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          nextToken: S.optional(S.String),
          taxExemptionDetailsMap: S.optional(__S(707, __c22, 3)),
        }),
      ).annotate({ identifier: "ListTaxExemptionsResponse" });
  }
}
function __c11(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ maxResults: S.optional(S.Number), nextToken: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/ListTaxRegistrations" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "ListTaxRegistrationsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ stateOrRegion: S.optional(S.String), countryCode: S.String }),
      ).annotate({ identifier: "Jurisdiction" });
    case 2:
      return S.suspend(() =>
        S.Struct({
          registrationId: SensitiveString,
          registrationType: S.String,
          legalName: SensitiveString,
          status: S.String,
          sector: S.optional(S.String),
          taxDocumentMetadatas: S.optional(__S(224, __c7, 0)),
          certifiedEmailId: S.optional(SensitiveString),
          additionalTaxInformation: S.optional(__S(228, __c7, 4)),
          statusReason: S.optional(__S(229, __c7, 5)),
          jurisdiction: __S(353, __c11, 1),
        }),
      ).annotate({ identifier: "TaxRegistrationWithJurisdiction" });
    case 3:
      return S.suspend(() =>
        S.Struct({
          parentEntityId: S.optional(S.String),
          inheritanceObtainedReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "TaxInheritanceDetails" });
    case 4:
      return S.Record(S.String, /*@__PURE__*/ __S(353, __c11, 1).pipe(S.optional));
    case 5:
      return S.suspend(() =>
        S.Struct({
          accountName: S.optional(SensitiveString),
          seller: S.optional(SensitiveString),
          address: S.optional(__S(768, __c24, 0)),
          addressType: S.optional(S.String),
          addressRoleMap: S.optional(__S(356, __c11, 4)),
        }),
      ).annotate({ identifier: "AccountMetaData" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          accountId: S.optional(SensitiveString),
          taxRegistration: S.optional(__S(354, __c11, 2)),
          taxInheritanceDetails: S.optional(__S(355, __c11, 3)),
          accountMetaData: S.optional(__S(357, __c11, 5)),
        }),
      ).annotate({ identifier: "AccountDetails" });
    case 7:
      return S.Array(__S(358, __c11, 6));
    case 8:
      return S.suspend(() =>
        S.Struct({ accountDetails: __S(359, __c11, 7), nextToken: S.optional(S.String) }),
      ).annotate({ identifier: "ListTaxRegistrationsResponse" });
  }
}
function __c12(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          registrationId: SensitiveString,
          registrationType: S.String,
          legalName: SensitiveString,
          address: __S(768, __c24, 0),
        }),
      ).annotate({ identifier: "SupplementalTaxRegistrationEntry" });
    case 1:
      return S.suspend(() =>
        S.Struct({ taxRegistrationEntry: __S(384, __c12, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutSupplementalTaxRegistration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutSupplementalTaxRegistrationRequest" });
    case 2:
      return S.suspend(() => S.Struct({ authorityId: S.String, status: S.String })).annotate({
        identifier: "PutSupplementalTaxRegistrationResponse",
      });
  }
}
function __c13(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ documentName: S.String, documentFile: T.Blob })).annotate({
        identifier: "ExemptionCertificate",
      });
    case 1:
      return S.suspend(() =>
        S.Struct({
          accountIds: __S(576, __c18, 0),
          authority: __S(672, __c21, 0),
          exemptionType: S.String,
          exemptionCertificate: __S(416, __c13, 0),
        }).pipe(
          T.all(T.Http({ method: "POST", uri: "/PutTaxExemption" }), svc, auth, proto, ver, rules),
        ),
      ).annotate({ identifier: "PutTaxExemptionRequest" });
    case 2:
      return S.suspend(() => S.Struct({ caseId: S.optional(S.String) })).annotate({
        identifier: "PutTaxExemptionResponse",
      });
  }
}
function __c14(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ heritageStatus: S.optional(S.String) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutTaxInheritance" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutTaxInheritanceRequest" });
  }
}
function __c15(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          accountId: S.optional(S.String),
          taxRegistrationEntry: __S(838, __c26, 6),
        }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/PutTaxRegistration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "PutTaxRegistrationRequest" });
    case 1:
      return S.suspend(() => S.Struct({ status: S.optional(S.String) })).annotate({
        identifier: "PutTaxRegistrationResponse",
      });
  }
}
function __c16(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ name: S.String })).annotate({
        identifier: "ValidationExceptionField",
      });
    case 1:
      return S.Array(__S(512, __c16, 0));
  }
}
function __c17(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ accountIds: __S(576, __c18, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/BatchDeleteTaxRegistration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchDeleteTaxRegistrationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ accountId: S.String, message: SensitiveString, code: S.optional(S.String) }),
      ).annotate({ identifier: "BatchDeleteTaxRegistrationError" });
    case 2:
      return S.Array(__S(545, __c17, 1));
    case 3:
      return S.suspend(() => S.Struct({ errors: __S(546, __c17, 2) })).annotate({
        identifier: "BatchDeleteTaxRegistrationResponse",
      });
  }
}
function __c18(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
  }
}
function __c19(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ accountIds: __S(576, __c18, 0) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/BatchGetTaxExemptions" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchGetTaxExemptionsRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({
          taxExemptionDetailsMap: S.optional(__S(707, __c22, 3)),
          failedAccounts: S.optional(__S(576, __c18, 0)),
        }),
      ).annotate({ identifier: "BatchGetTaxExemptionsResponse" });
  }
}
function __c20(j: number): any {
  switch (j) {
    case 0:
      return S.Array(__S(672, __c21, 0));
    case 1:
      return S.suspend(() =>
        S.Struct({
          displayName: S.optional(S.String),
          description: S.optional(S.String),
          applicableJurisdictions: S.optional(__S(640, __c20, 0)),
        }),
      ).annotate({ identifier: "TaxExemptionType" });
  }
}
function __c21(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() => S.Struct({ country: S.String, state: S.optional(S.String) })).annotate(
        { identifier: "Authority" },
      );
  }
}
function __c22(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          authority: __S(672, __c21, 0),
          taxExemptionType: __S(641, __c20, 1),
          effectiveDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          expirationDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          systemEffectiveDate: S.optional(S.Date.pipe(T.TimestampFormat("epoch-seconds"))),
          status: S.optional(S.String),
        }),
      ).annotate({ identifier: "TaxExemption" });
    case 1:
      return S.Array(__S(704, __c22, 0));
    case 2:
      return S.suspend(() =>
        S.Struct({
          taxExemptions: S.optional(__S(705, __c22, 1)),
          heritageObtainedDetails: S.optional(S.Boolean),
          heritageObtainedParentEntity: S.optional(S.String),
          heritageObtainedReason: S.optional(S.String),
        }),
      ).annotate({ identifier: "TaxExemptionDetails" });
    case 3:
      return S.Record(S.String, /*@__PURE__*/ __S(706, __c22, 2).pipe(S.optional));
  }
}
function __c23(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({ accountIds: __S(576, __c18, 0), taxRegistrationEntry: __S(838, __c26, 6) }).pipe(
          T.all(
            T.Http({ method: "POST", uri: "/BatchPutTaxRegistration" }),
            svc,
            auth,
            proto,
            ver,
            rules,
          ),
        ),
      ).annotate({ identifier: "BatchPutTaxRegistrationRequest" });
    case 1:
      return S.suspend(() =>
        S.Struct({ accountId: S.String, message: SensitiveString, code: S.optional(S.String) }),
      ).annotate({ identifier: "BatchPutTaxRegistrationError" });
    case 2:
      return S.Array(__S(737, __c23, 1));
    case 3:
      return S.suspend(() =>
        S.Struct({ status: S.optional(S.String), errors: __S(738, __c23, 2) }),
      ).annotate({ identifier: "BatchPutTaxRegistrationResponse" });
  }
}
function __c24(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          addressLine1: S.optional(S.String),
          addressLine2: S.optional(S.String),
          addressLine3: S.optional(S.String),
          districtOrCounty: S.optional(S.String),
          city: S.optional(S.String),
          stateOrRegion: S.optional(S.String),
          postalCode: S.String,
          countryCode: S.String,
        }),
      ).annotate({ identifier: "Address" });
  }
}
function __c25(j: number): any {
  switch (j) {
    case 0:
      return S.Array(S.String);
    case 1:
      return S.suspend(() =>
        S.Struct({
          serviceTaxCodes: S.optional(__S(800, __c25, 0)),
          taxInformationNumber: S.optional(S.String),
          businessRegistrationNumber: S.optional(S.String),
        }),
      ).annotate({ identifier: "MalaysiaAdditionalInfo" });
    case 2:
      return S.suspend(() => S.Struct({ dealerType: S.String, customerType: S.String })).annotate({
        identifier: "IsraelAdditionalInfo",
      });
    case 3:
      return S.suspend(() => S.Struct({ registryCommercialCode: S.String })).annotate({
        identifier: "EstoniaAdditionalInfo",
      });
    case 4:
      return S.suspend(() =>
        S.Struct({
          provincialSalesTaxId: S.optional(S.String),
          canadaQuebecSalesTaxNumber: S.optional(S.String),
          canadaRetailSalesTaxNumber: S.optional(S.String),
          isResellerAccount: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "CanadaAdditionalInfo" });
    case 5:
      return S.suspend(() => S.Struct({ registrationType: S.String })).annotate({
        identifier: "SpainAdditionalInfo",
      });
    case 6:
      return S.suspend(() => S.Struct({ personType: S.String })).annotate({
        identifier: "KenyaAdditionalInfo",
      });
    case 7:
      return S.suspend(() =>
        S.Struct({
          businessRepresentativeName: S.String,
          lineOfBusiness: S.String,
          itemOfBusiness: S.String,
        }),
      ).annotate({ identifier: "SouthKoreaAdditionalInfo" });
    case 8:
      return S.suspend(() =>
        S.Struct({
          taxOffice: S.optional(S.String),
          kepEmailId: S.optional(S.String),
          secondaryTaxId: S.optional(S.String),
          industries: S.optional(S.String),
        }),
      ).annotate({ identifier: "TurkeyAdditionalInfo" });
    case 9:
      return S.suspend(() =>
        S.Struct({
          sdiAccountId: S.optional(S.String),
          cigNumber: S.optional(S.String),
          cupNumber: S.optional(S.String),
          taxCode: S.optional(S.String),
          customerType: S.optional(S.String),
        }),
      ).annotate({ identifier: "ItalyAdditionalInfo" });
    case 10:
      return S.suspend(() => S.Struct({ taxRegistrationNumberType: S.String })).annotate({
        identifier: "RomaniaAdditionalInfo",
      });
    case 11:
      return S.suspend(() => S.Struct({ ukraineTrnType: S.String })).annotate({
        identifier: "UkraineAdditionalInfo",
      });
    case 12:
      return S.suspend(() =>
        S.Struct({
          individualRegistrationNumber: S.optional(S.String),
          isGroupVatEnabled: S.optional(S.Boolean),
          taxRegistrationNumberType: S.optional(S.String),
        }),
      ).annotate({ identifier: "PolandAdditionalInfo" });
    case 13:
      return S.suspend(() =>
        S.Struct({ taxRegistrationNumberType: S.optional(S.String) }),
      ).annotate({ identifier: "SaudiArabiaAdditionalInfo" });
    case 14:
      return S.suspend(() =>
        S.Struct({
          taxRegistrationNumberType: S.optional(S.String),
          ppnExceptionDesignationCode: S.optional(S.String),
          decisionNumber: S.optional(S.String),
        }),
      ).annotate({ identifier: "IndonesiaAdditionalInfo" });
    case 15:
      return S.suspend(() =>
        S.Struct({
          enterpriseIdentificationNumber: S.optional(S.String),
          electronicTransactionCodeNumber: S.optional(S.String),
          paymentVoucherNumber: S.optional(S.String),
          paymentVoucherNumberDate: S.optional(S.String),
          vatCreditMethod: S.optional(S.Boolean),
        }),
      ).annotate({ identifier: "VietnamAdditionalInfo" });
    case 16:
      return S.suspend(() =>
        S.Struct({
          uniqueIdentificationNumber: S.optional(S.String),
          uniqueIdentificationNumberExpirationDate: S.optional(S.String),
        }),
      ).annotate({ identifier: "EgyptAdditionalInfo" });
    case 17:
      return S.suspend(() => S.Struct({ contractingAuthorityCode: S.optional(S.String) })).annotate(
        { identifier: "GreeceAdditionalInfo" },
      );
    case 18:
      return S.suspend(() =>
        S.Struct({
          taxRegistrationNumberType: S.optional(S.String),
          vatRegistrationNumber: S.optional(S.String),
        }),
      ).annotate({ identifier: "UzbekistanAdditionalInfo" });
    case 19:
      return S.suspend(() => S.Struct({ isVatRegistered: S.optional(S.Boolean) })).annotate({
        identifier: "PhilippinesAdditionalInfo",
      });
    case 20:
      return S.suspend(() =>
        S.Struct({ peppolId: S.optional(S.String), isMercuriusBoxEnabled: S.optional(S.Boolean) }),
      ).annotate({ identifier: "BelgiumAdditionalInfo" });
    case 21:
      return S.suspend(() =>
        S.Struct({ documentType: S.optional(S.String), businessActivity: S.optional(S.String) }),
      ).annotate({ identifier: "ChileAdditionalInfo" });
    case 22:
      return S.suspend(() =>
        S.Struct({ sirenNumber: S.String, eInvoiceRoutingCode: S.optional(S.String) }),
      ).annotate({ identifier: "FranceAdditionalInfo" });
    case 23:
      return S.suspend(() => S.Struct({ businessNumber: S.String })).annotate({
        identifier: "MonacoAdditionalInfo",
      });
    case 24:
      return S.suspend(() =>
        S.Struct({
          economicIdentificationNumber: S.optional(S.String),
          steuernummer: S.optional(S.String),
        }),
      ).annotate({ identifier: "GermanyAdditionalInfo" });
    case 25:
      return S.suspend(() =>
        S.Struct({
          taxRegime: S.optional(S.String),
          taxRegimeFullName: S.optional(S.String),
          cfdiUsageCode: S.optional(S.String),
        }),
      ).annotate({ identifier: "MexicoAdditionalInfo" });
    case 26:
      return S.suspend(() =>
        S.Struct({
          taxRegistrationNumberType: S.optional(S.String),
          peppolId: S.optional(S.String),
          tradeLicenseNumber: S.optional(S.String),
          emiratesId: S.optional(S.String),
        }),
      ).annotate({ identifier: "UnitedArabEmiratesAdditionalInfo" });
    case 27:
      return S.suspend(() =>
        S.Struct({
          taxRegistrationNumberType: S.optional(S.String),
          peppolId: S.optional(S.String),
        }),
      ).annotate({ identifier: "NorwayAdditionalInfo" });
    case 28:
      return S.suspend(() => S.Struct({ peppolId: S.optional(S.String) })).annotate({
        identifier: "NewZealandAdditionalInfo",
      });
  }
}
function __c26(j: number): any {
  switch (j) {
    case 0:
      return S.suspend(() =>
        S.Struct({
          malaysiaAdditionalInfo: S.optional(__S(801, __c25, 1)),
          israelAdditionalInfo: S.optional(__S(802, __c25, 2)),
          estoniaAdditionalInfo: S.optional(__S(803, __c25, 3)),
          canadaAdditionalInfo: S.optional(__S(804, __c25, 4)),
          spainAdditionalInfo: S.optional(__S(805, __c25, 5)),
          kenyaAdditionalInfo: S.optional(__S(806, __c25, 6)),
          southKoreaAdditionalInfo: S.optional(__S(807, __c25, 7)),
          turkeyAdditionalInfo: S.optional(__S(808, __c25, 8)),
          georgiaAdditionalInfo: S.optional(__S(806, __c25, 6)),
          italyAdditionalInfo: S.optional(__S(809, __c25, 9)),
          romaniaAdditionalInfo: S.optional(__S(810, __c25, 10)),
          ukraineAdditionalInfo: S.optional(__S(811, __c25, 11)),
          polandAdditionalInfo: S.optional(__S(812, __c25, 12)),
          saudiArabiaAdditionalInfo: S.optional(__S(813, __c25, 13)),
          indonesiaAdditionalInfo: S.optional(__S(814, __c25, 14)),
          vietnamAdditionalInfo: S.optional(__S(815, __c25, 15)),
          egyptAdditionalInfo: S.optional(__S(816, __c25, 16)),
          greeceAdditionalInfo: S.optional(__S(817, __c25, 17)),
          uzbekistanAdditionalInfo: S.optional(__S(818, __c25, 18)),
          philippinesAdditionalInfo: S.optional(__S(819, __c25, 19)),
          belgiumAdditionalInfo: S.optional(__S(820, __c25, 20)),
          chileAdditionalInfo: S.optional(__S(821, __c25, 21)),
          franceAdditionalInfo: S.optional(__S(822, __c25, 22)),
          monacoAdditionalInfo: S.optional(__S(823, __c25, 23)),
          germanyAdditionalInfo: S.optional(__S(824, __c25, 24)),
          mexicoAdditionalInfo: S.optional(__S(825, __c25, 25)),
          unitedArabEmiratesAdditionalInfo: S.optional(__S(826, __c25, 26)),
          norwayAdditionalInfo: S.optional(__S(827, __c25, 27)),
          newZealandAdditionalInfo: S.optional(__S(828, __c25, 28)),
        }),
      ).annotate({ identifier: "AdditionalInfoRequest" });
    case 1:
      return S.suspend(() => S.Struct({ bucket: S.String, key: S.String })).annotate({
        identifier: "SourceS3Location",
      });
    case 2:
      return S.suspend(() => S.Struct({ fileName: S.String, fileContent: T.Blob })).annotate({
        identifier: "TaxRegistrationDocFile",
      });
    case 3:
      return S.suspend(() =>
        S.Struct({
          s3Location: S.optional(__S(833, __c26, 1)),
          file: S.optional(__S(834, __c26, 2)),
        }),
      ).annotate({ identifier: "TaxRegistrationDocument" });
    case 4:
      return S.Array(__S(835, __c26, 3));
    case 5:
      return S.suspend(() =>
        S.Struct({
          dateOfBirth: S.optional(S.String),
          taxRegistrationDocuments: S.optional(__S(836, __c26, 4)),
        }),
      ).annotate({ identifier: "VerificationDetails" });
    case 6:
      return S.suspend(() =>
        S.Struct({
          registrationId: SensitiveString,
          registrationType: S.String,
          legalName: S.optional(SensitiveString),
          legalAddress: S.optional(__S(768, __c24, 0)),
          sector: S.optional(S.String),
          additionalTaxInformation: S.optional(__S(832, __c26, 0)),
          verificationDetails: S.optional(__S(837, __c26, 5)),
          certifiedEmailId: S.optional(SensitiveString),
        }),
      ).annotate({ identifier: "TaxRegistrationEntry" });
  }
}
// Schema table: entry i is schema j of builder f, made on first reach.
function __S(i: number, f: (j: number) => unknown, j: number): any {
  return (__s[i] ??= __L.at(f, j));
}
