import type { LanguageCode } from "../types";

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishLabel: string;
  htmlLang: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "hi", nativeLabel: "हिन्दी", englishLabel: "Hindi", htmlLang: "hi" },
  { code: "hinglish", nativeLabel: "Hinglish", englishLabel: "Hinglish", htmlLang: "hi-Latn" },
  { code: "en", nativeLabel: "English", englishLabel: "English", htmlLang: "en" },
  { code: "mr", nativeLabel: "मराठी", englishLabel: "Marathi", htmlLang: "mr" },
  { code: "gu", nativeLabel: "ગુજરાતી", englishLabel: "Gujarati", htmlLang: "gu" },
  { code: "bn", nativeLabel: "বাংলা", englishLabel: "Bengali", htmlLang: "bn" },
  { code: "ta", nativeLabel: "தமிழ்", englishLabel: "Tamil", htmlLang: "ta" },
  { code: "te", nativeLabel: "తెలుగు", englishLabel: "Telugu", htmlLang: "te" },
  { code: "kn", nativeLabel: "ಕನ್ನಡ", englishLabel: "Kannada", htmlLang: "kn" },
  { code: "ml", nativeLabel: "മലയാളം", englishLabel: "Malayalam", htmlLang: "ml" },
  { code: "pa", nativeLabel: "ਪੰਜਾਬੀ", englishLabel: "Punjabi", htmlLang: "pa" },
  { code: "or", nativeLabel: "ଓଡ଼ିଆ", englishLabel: "Odia", htmlLang: "or" },
];

export const DEFAULT_INCLUSIONS_EN =
  "Clean mattress, warm woollen blankets, waterproof tent, basic lighting, drinking water nearby.";

export const DEFAULT_REFUND_EN =
  "Full booking amount is collected online to reserve your tent. If Kedarnath yatra is halted by government order or weather, you can reschedule or claim a full refund. If a tent cannot be arranged from our side and an alternate room is provided, any refund is adjusted against the actual room cost for the stay provided. Self-cancellation tiers are finalized prior to season opening.";

export interface TranslationStrings {
  brandSub: string;
  navBook: string;
  navCamps: string;
  navPolicy: string;
  navTrack: string;
  callNow: string;
  whatsappUs: string;
  elevationLine: string;
  heroTitle: string;
  heroSubtitle: string;
  perPersonNight: string;
  marketRateNote: string;
  ctaBookNow: string;
  ctaCheckStatus: string;
  samplePhotoBadge: string;
  scarcityLeft: string; // {count}
  scarcitySoldOut: string;
  scarcityChecking: string;
  eyebrowVerification: string;
  trustTitle: string;
  trust1Title: string;
  trust1Desc: string;
  trust2Title: string;
  trust2Desc: string;
  trust3Title: string;
  trust3Desc: string;
  eyebrowBaseCamps: string;
  campsTitle: string;
  campsSubtitle: string;
  campsEmptyNotice: string;
  distanceFromTemple: string; // {m}
  capacityLabel: string; // {n}
  sampleListing: string;
  bookHeading: string;
  bookSubtitle: string;
  checkInLabel: string;
  nightsLabel: string;
  personsLabel: string;
  nightSingular: string;
  nightPlural: string;
  personSingular: string;
  personPlural: string;
  fullNameLabel: string;
  phoneLabel: string;
  whatsappLabel: string;
  whatsappHint: string;
  regNumberLabel: string;
  regOptional: string;
  officialRegLink: string;
  totalPayable: string;
  upfrontNote: string; // {pct}
  submitBookingBtn: string;
  submittingBtn: string;
  eyebrowPolicy: string;
  policyTitle: string;
  refundPolicyBody: string;
  policyWeatherTitle: string;
  policyNoticeWeather: string;
  policyNoTentTitle: string;
  policyNoticeNoTent: string;
  policyOfficialTitle: string;
  policyNoticeOfficial: string;
  policyCheckInOut: string;
  seasonLabel: string;
  inclusionsTitle: string;
  inclusionsBody: string;
  eyebrowTrackLedger: string;
  trackTitle: string;
  trackSubtitle: string;
  trackCodeLabel: string;
  trackPhoneLabel: string;
  trackSubmit: string;
  trackChecking: string;
  trackStatusPendingPay: string;
  trackStatusPendingVendor: string;
  trackStatusConfirmed: string;
  trackStatusCompleted: string;
  trackStatusCancelled: string;
  trackGuestLabel: string;
  trackPaxNightsLabel: string;
  trackPaidPaymentLabel: string;
  trackCheckInLabel: string;
  trackCheckOutLabel: string;
  trackTotalLabel: string;
  trackConfirmedCampTitle: string;
  trackOwnerLabel: string;
  trackCallCamp: string;
  trackWaCamp: string;
  trackRefundSummary: string;
  trackRefundAmount: string; // {amount}
  trackActualRoomAdjusted: string; // {amount}
  trackPendingNotice: string;
  trackSupportLabel: string;
  payTitle: string;
  payRequestSubmittedTitle: string;
  payBookingIdLabel: string;
  payInstructionUpi: string;
  payScanQr: string;
  payOpenUpiBtn: string;
  payUtrLabel: string;
  payUtrBtn: string;
  paySubmitting: string;
  payRazorpayBtn: string;
  payRazorpayDesc: string;
  payOpeningRzp: string;
  paySuccessPending: string;
  payMessageWhatsappBtn: string;
  payCloseAria: string;
  footerDisclaimer: string;
  languageLabel: string;
  notAvailableErr: string;
  errFullName: string;
  errPhone: string;
  errUtr: string;
  errNetwork: string;
  errBookingCreate: string;
  adminLink: string;
  // Common inclusion terms translated cleanly
  incMattress: string;
  incBlankets: string;
  incWaterproofTent: string;
  incDomeTent: string;
  incLantern: string;
  incDrinkingWater: string;
  incHotWater: string;
  incToiletNearby: string;
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : ""
  );
}
