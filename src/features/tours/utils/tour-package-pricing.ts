import type {
  TourPackagePricingConfig,
  TourPackagePickupConfig,
} from "@/features/admin/types/product-builder";

export interface TourPackagePricingSnapshot {
  packageName?: string;
  currency: string;
  adultQuantity: number;
  adultPrice: number;
  adultOriginalPrice?: number;
  adultSubtotal: number;
  discountPerAdult?: number;
  discountAmount?: number;
  childQuantity: number;
  childPrice: number;
  childSubtotal: number;
  infantQuantity: number;
  infantPrice: number;
  infantSubtotal: number;
  freeInfant?: boolean;
  childAgeRange?: string;
  infantAgeRange?: string;
  languageGuideSelected: boolean;
  languageGuidePrice: number;
  pickupLocation?: string | null;
  pickupTime?: string | null;
  isPrivateTransfer?: boolean;
  privateTransferPrice?: number;
  privateTransferMaxPassengers?: number;
  privateTransferVans?: number;
  taxRate?: number;
  taxAmount?: number;
  subtotal: number;
  finalTotal?: number;
}

export function extractTourPackagePricing(
  metadata?: Record<string, unknown> | null
): TourPackagePricingConfig | null {
  if (!metadata || typeof metadata !== "object") return null;
  const raw = metadata.tourPackagePricing;
  if (!raw || typeof raw !== "object") return null;
  const cfg = raw as Record<string, unknown>;
  if (typeof cfg.adultPrice !== "number" || !Number.isFinite(cfg.adultPrice) || cfg.adultPrice <= 0) {
    return null;
  }
  return raw as TourPackagePricingConfig;
}

export function extractTourPackagePickup(
  metadata?: Record<string, unknown> | null
): TourPackagePickupConfig | null {
  if (!metadata || typeof metadata !== "object") return null;
  const raw = metadata.tourPackagePickup;
  if (!raw || typeof raw !== "object") return null;
  const cfg = raw as Record<string, unknown>;
  const hasLocations = Array.isArray(cfg.locations) && cfg.locations.length > 0;
  const hasFreePiers = Array.isArray(cfg.freeTransferPiers) && cfg.freeTransferPiers.length > 0;
  const hasPrivate =
    typeof cfg.privateTransferPrice === "number" &&
    Number.isFinite(cfg.privateTransferPrice) &&
    cfg.privateTransferPrice > 0;
  if (!hasLocations && !hasFreePiers && !hasPrivate) return null;
  return {
    locations: Array.isArray(cfg.locations) ? cfg.locations : [],
    freeTransferPiers: Array.isArray(cfg.freeTransferPiers) ? cfg.freeTransferPiers : [],
    privateTransferPrice: typeof cfg.privateTransferPrice === "number" ? cfg.privateTransferPrice : 0,
    privateTransferMaxPassengers:
      typeof cfg.privateTransferMaxPassengers === "number" && cfg.privateTransferMaxPassengers > 0
        ? cfg.privateTransferMaxPassengers
        : 8,
    currency: typeof cfg.currency === "string" ? cfg.currency : undefined,
  };
}

export function isTourPackageService(
  editorType?: string | null,
  metadata?: Record<string, unknown> | null
): boolean {
  const effectiveEditorType = String(
    editorType || (metadata?.editorType as string | undefined) || ""
  ).toUpperCase();
  if (
    effectiveEditorType &&
    effectiveEditorType !== "TOUR_PACKAGE" &&
    effectiveEditorType !== "STANDARD"
  ) {
    return false;
  }
  return extractTourPackagePricing(metadata) !== null;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface TourPackagePreviewInput {
  adults: number;
  children: number;
  infants: number;
  includeLanguageGuide?: boolean;
  isPrivateTransfer?: boolean;
  pickupConfig?: TourPackagePickupConfig | null;
  taxRate?: number;
  currency?: string;
}

export interface TourPackagePreviewResult {
  currency: string;
  adultQuantity: number;
  adultOriginalPrice: number;
  adultUnitPrice: number;
  hasAdultDiscount: boolean;
  discountPerAdult: number;
  discountAmount: number;
  adultSubtotal: number;
  childQuantity: number;
  childUnitPrice: number;
  childSubtotal: number;
  infantQuantity: number;
  infantUnitPrice: number;
  infantSubtotal: number;
  freeInfant: boolean;
  languageGuideAvailable: boolean;
  languageGuideSelected: boolean;
  languageGuidePrice: number;
  isPrivateTransfer: boolean;
  privateTransferVans: number;
  privateTransferMaxPassengers: number;
  privateTransferCharge: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  finalTotal: number;
  totalGuests: number;
  minGuests: number | null;
  maxGuests: number | null;
  guestLimitError: string | null;
}

export function calculateTourPackagePreview(
  pricing: TourPackagePricingConfig,
  input: TourPackagePreviewInput
): TourPackagePreviewResult {
  const adultQuantity = Math.max(0, Math.floor(Number(input.adults) || 0));
  const childQuantity = Math.max(0, Math.floor(Number(input.children) || 0));
  const infantQuantity = Math.max(0, Math.floor(Number(input.infants) || 0));
  const totalGuests = adultQuantity + childQuantity + infantQuantity;

  const minGuests =
    typeof pricing.minGuests === "number" && pricing.minGuests > 0 ? pricing.minGuests : null;
  const maxGuests =
    typeof pricing.maxGuests === "number" && pricing.maxGuests > 0 ? pricing.maxGuests : null;

  let guestLimitError: string | null = null;
  if (totalGuests < 1) {
    guestLimitError = "At least 1 guest is required.";
  } else if (minGuests !== null && totalGuests < minGuests) {
    guestLimitError = `Minimum ${minGuests} guest(s) required for this tour.`;
  } else if (maxGuests !== null && totalGuests > maxGuests) {
    guestLimitError = `Maximum ${maxGuests} guest(s) allowed for this tour.`;
  }

  const adultOriginalPrice = round2(Number(pricing.adultPrice) || 0);
  const rawDiscounted =
    pricing.discountedPrice !== undefined && pricing.discountedPrice !== null
      ? Number(pricing.discountedPrice)
      : null;
  const hasAdultDiscount =
    rawDiscounted !== null &&
    Number.isFinite(rawDiscounted) &&
    rawDiscounted > 0 &&
    rawDiscounted < adultOriginalPrice;
  const adultUnitPrice = hasAdultDiscount ? round2(rawDiscounted!) : adultOriginalPrice;
  const discountPerAdult = hasAdultDiscount ? round2(adultOriginalPrice - adultUnitPrice) : 0;
  const discountAmount = hasAdultDiscount ? round2(discountPerAdult * adultQuantity) : 0;

  const childUnitPrice = round2(Math.max(0, Number(pricing.childPrice) || 0));
  const freeInfant = pricing.freeInfant !== false;
  const infantUnitPrice = freeInfant ? 0 : round2(Math.max(0, Number(pricing.infantPrice) || 0));

  const adultSubtotal = round2(adultQuantity * adultUnitPrice);
  const childSubtotal = round2(childQuantity * childUnitPrice);
  const infantSubtotal = round2(infantQuantity * infantUnitPrice);

  const languageGuideAvailable =
    typeof pricing.languageGuidePrice === "number" &&
    Number.isFinite(pricing.languageGuidePrice) &&
    pricing.languageGuidePrice > 0;
  const languageGuideSelected = Boolean(input.includeLanguageGuide && languageGuideAvailable);
  const languageGuidePrice = languageGuideSelected ? round2(pricing.languageGuidePrice!) : 0;

  const isPrivateTransfer = Boolean(input.isPrivateTransfer);
  const privateTransferMaxPassengers = Math.max(
    1,
    Math.floor(Number(input.pickupConfig?.privateTransferMaxPassengers) || 8)
  );
  const unitPrivateTransferPrice =
    typeof input.pickupConfig?.privateTransferPrice === "number" &&
    Number.isFinite(input.pickupConfig.privateTransferPrice) &&
    input.pickupConfig.privateTransferPrice > 0
      ? input.pickupConfig.privateTransferPrice
      : 0;
  const privateTransferVans =
    isPrivateTransfer && unitPrivateTransferPrice > 0 && totalGuests > 0
      ? Math.max(1, Math.ceil(totalGuests / privateTransferMaxPassengers))
      : 0;
  const privateTransferCharge =
    isPrivateTransfer && unitPrivateTransferPrice > 0
      ? round2(unitPrivateTransferPrice * privateTransferVans)
      : 0;

  const subtotal = round2(
    adultSubtotal + childSubtotal + infantSubtotal + languageGuidePrice + privateTransferCharge
  );
  const taxRate =
    typeof input.taxRate === "number" && Number.isFinite(input.taxRate) && input.taxRate > 0
      ? round2(input.taxRate)
      : 0;
  const taxAmount = taxRate > 0 ? round2((subtotal * taxRate) / 100) : 0;
  const finalTotal = round2(subtotal + taxAmount);

  return {
    currency: pricing.currency || input.currency || "THB",
    adultQuantity,
    adultOriginalPrice,
    adultUnitPrice,
    hasAdultDiscount,
    discountPerAdult,
    discountAmount,
    adultSubtotal,
    childQuantity,
    childUnitPrice,
    childSubtotal,
    infantQuantity,
    infantUnitPrice,
    infantSubtotal,
    freeInfant,
    languageGuideAvailable,
    languageGuideSelected,
    languageGuidePrice,
    isPrivateTransfer,
    privateTransferVans,
    privateTransferMaxPassengers,
    privateTransferCharge,
    subtotal,
    taxRate,
    taxAmount,
    finalTotal,
    totalGuests,
    minGuests,
    maxGuests,
    guestLimitError,
  };
}
