/**
 * Which module of the SDK a Graph API node's operations go to.
 *
 * Meta's specs list the nodes with no grouping, so this file holds it. The
 * specs are those of the Business SDKs, whose subject is the Marketing API:
 * a node that is neither Instagram's nor in {@link FACEBOOK} goes to `ads`,
 * with Business Manager, catalogs, commerce and WhatsApp Business accounts.
 */

export const MODULES = ["facebook", "instagram", "ads"] as const;
export type Module = (typeof MODULES)[number];

/** `IGUser`, `ShadowIGHashtag`, `InstagramBusinessAsset`. */
const INSTAGRAM = /^(Shadow)?(IG|Instagram)[A-Z]/;

/** Pages (`PagePost`) and people (`UserContext`). */
const PAGE_OR_USER = /^(Page|User)([A-Z]|$)/;

/** Posts and media, groups, events, Messenger, apps, and Rights Manager. */
const FACEBOOK: ReadonlySet<string> = new Set([
  "AREffect",
  "Album",
  "AnalyticsSegment",
  "AnalyticsUserConfig",
  "AppEventConfig",
  "AppLinks",
  "AppRequest",
  "Application",
  "ApplicationDAChecks",
  "AudioAsset",
  "AudioCopyright",
  "AudioIsrc",
  "AudioSubLabel",
  "Avatar",
  "CloudGame",
  "Comment",
  "CopyrightMediaMisuse",
  "CopyrightOwnershipTransfer",
  "EducationExperience",
  "Event",
  "EventExternalTicketInfo",
  "EventRegistrationSetting",
  "EventTicketSetting",
  "EventTicketTier",
  "FBImageCopyrightMatch",
  "FantasyGame",
  "FundraiserPersonToCharity",
  "GeoGatingPolicy",
  "Group",
  "Hours",
  "ImageCopyright",
  "ImageCopyrightDispute",
  "ImageReferenceMatch",
  "JobOpening",
  "LifeEvent",
  "Link",
  "LiveVideo",
  "LiveVideoError",
  "LiveVideoInputStream",
  "LocalServiceBusiness",
  "MailingAddress",
  "MediaCopyrightAttribution",
  "MediaCopyrightUpdateRecord",
  "MediaFingerprint",
  "MessengerBusinessTemplate",
  "MusicVideoCopyright",
  "MusicWorkCopyright",
  "OpenGraphContext",
  "PaymentEnginePayment",
  "PaymentSubscription",
  "Persona",
  "Photo",
  "Place",
  "PlaceTag",
  "PlaceTopic",
  "Post",
  "Profile",
  "RightsManagerDataExport",
  "SavedMessageResponse",
  "Status",
  "Stories",
  "URL",
  "UnifiedThread",
  "VideoCopyright",
  "VideoCopyrightMatch",
  "VideoCopyrightRule",
  "VideoList",
  "VideoPoll",
  "VideoTextQuestion",
  "WhitehatFBDLRun",
  "WoodhengePurchasedPAYGReceipt",
  "WoodhengeSupporter",
  "WorkExperience",
]);

export const moduleOf = (node: string): Module =>
  INSTAGRAM.test(node)
    ? "instagram"
    : PAGE_OR_USER.test(node) || FACEBOOK.has(node)
      ? "facebook"
      : "ads";
