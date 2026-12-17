import type {
  CatamaranConfig,
  CatamaranPriceBasis,
  CatamaranSeasonType,
} from "@/features/admin/types/product-builder";

export interface CatamaranLivePricingInput {
  programId?: string | null;
  destinationId?: string | null;
  travelDate?: string | null;
  guests: number;
  foodMenuOptionIds?: string[];
  optionalServiceSelections?: Array<{ id: string; quantity?: number }>;
  taxRate?: number;
}

export interface CatamaranLivePricingBreakdown {
  programId: string;
  programName: string;
  durationLabel: string;
  destinationName: string | null;
  seasonType: CatamaranSeasonType;
  seasonPeriodName: string | null;
  isAvailable: boolean;
  priceBasisUsed: CatamaranPriceBasis;
  appliedBasePrice: number;
  includedGuests: number;
  maxGuests: number;
  totalGuests: number;
  extraGuests: number;
  additionalGuestUnitPrice: number;
  additionalGuestTotal: number;
  destinationSurcharge: number;
  foodTotal: number;
  optionalServicesTotal: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  exceedsMaxGuests: boolean;
}

function normalizeMmDd(dateStr: string): string | null {
  const t = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(5, 10);
  if (/^\d{2}-\d{2}$/.test(t)) return t;
  return null;
}

function isDateInPeriod(travelDate: string, startDate: string, endDate: string): boolean {
  const iso = travelDate.trim().slice(0, 10);
  const s = startDate.trim();
  const e = endDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(e)) {
    return iso >= s && iso <= e;
  }
  const tMm = normalizeMmDd(iso);
  const sMm = normalizeMmDd(s);
  const eMm = normalizeMmDd(e);
  if (!tMm || !sMm || !eMm) return false;
  return sMm <= eMm ? tMm >= sMm && tMm <= eMm : tMm >= sMm || tMm <= eMm;
}

export function getCatamaranStartingPrice(config?: CatamaranConfig | null): number | null {
  if (!config || !Array.isArray(config.programs)) return null;
  const basis = config.customerFacingPriceBasis ?? "UNCONFIRMED";
  const prices = config.programs
    .filter((p) => p.isActive !== false)
    .map((p) => (basis === "NET" ? p.netSellingPrice ?? p.recommendedSellingPrice : p.recommendedSellingPrice ?? p.netSellingPrice))
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}

export function computeCatamaranLivePricing(
  config: CatamaranConfig,
  input: CatamaranLivePricingInput
): CatamaranLivePricingBreakdown | null {
  const activePrograms = (config.programs ?? []).filter((p) => p.isActive !== false);
  const program =
    (input.programId ? activePrograms.find((p) => p.id === input.programId) : null) ??
    activePrograms[0];
  if (!program) return null;

  let seasonType: CatamaranSeasonType = "STANDARD";
  let seasonPeriodName: string | null = null;
  let isAvailable = true;
  if (input.travelDate && Array.isArray(config.seasonPeriods)) {
    for (const period of config.seasonPeriods) {
      if (isDateInPeriod(input.travelDate, period.startDate, period.endDate)) {
        seasonType = period.seasonType;
        seasonPeriodName = period.name;
        isAvailable = period.isAvailable !== false;
        break;
      }
    }
  }

  if (seasonType === "PEAK" && program.peakAvailable === false) {
    isAvailable = false;
  }

  const isPeak = seasonType === "PEAK";
  const rec =
    isPeak && program.peakRecommendedSellingPrice != null
      ? Number(program.peakRecommendedSellingPrice)
      : program.recommendedSellingPrice != null
        ? Number(program.recommendedSellingPrice)
        : null;
  const net =
    isPeak && program.peakNetSellingPrice != null
      ? Number(program.peakNetSellingPrice)
      : program.netSellingPrice != null
        ? Number(program.netSellingPrice)
        : null;

  const priceBasisUsed: CatamaranPriceBasis = config.customerFacingPriceBasis ?? "UNCONFIRMED";
  const appliedBasePrice = priceBasisUsed === "NET" ? (net ?? rec ?? 0) : (rec ?? net ?? 0);

  const totalGuests = Math.max(1, Number(input.guests) || 1);
  const extraGuests = Math.max(0, totalGuests - program.includedGuests);
  const extraRec =
    isPeak && program.peakAdditionalGuestPrice != null
      ? Number(program.peakAdditionalGuestPrice)
      : Number(program.additionalGuestPrice ?? 0);
  const extraNet =
    isPeak && program.peakAdditionalGuestNetPrice != null
      ? Number(program.peakAdditionalGuestNetPrice)
      : program.additionalGuestNetPrice != null
        ? Number(program.additionalGuestNetPrice)
        : extraRec;
  const additionalGuestUnitPrice = priceBasisUsed === "NET" ? extraNet : extraRec;
  const additionalGuestTotal = Math.round(extraGuests * additionalGuestUnitPrice * 100) / 100;

  const dest = (config.destinations ?? []).find(
    (d) => d.isActive !== false && d.id === input.destinationId
  );
  const destinationSurcharge = Math.round(Number(dest?.additionalPrice ?? 0) * 100) / 100;

  const foodTotal = (input.foodMenuOptionIds ?? []).reduce((sum, id) => {
    const food = (config.foodMenuOptions ?? []).find((f) => f.isActive !== false && f.id === id);
    if (!food || food.pricingMode === "INCLUDED") return sum;
    const qty = food.pricingMode === "PER_GUEST" ? totalGuests : 1;
    return sum + Math.round(Number(food.price ?? 0) * qty * 100) / 100;
  }, 0);

  const optionalServicesTotal = (input.optionalServiceSelections ?? []).reduce((sum, sel) => {
    const svc = (config.optionalServices ?? []).find((s) => s.isActive !== false && s.id === sel.id);
    if (!svc) return sum;
    const qty = svc.pricingMode === "PER_GUEST" ? totalGuests : Math.max(1, Number(sel.quantity ?? 1));
    return sum + Math.round(Number(svc.price ?? 0) * qty * 100) / 100;
  }, 0);

  const subtotal =
    Math.round(
      (appliedBasePrice + additionalGuestTotal + destinationSurcharge + foodTotal + optionalServicesTotal) *
        100
    ) / 100;

  const taxRate = Number(input.taxRate ?? 0);
  const taxAmount =
    config.vatApplicable !== false && taxRate > 0
      ? Math.round(((subtotal * taxRate) / 100) * 100) / 100
      : 0;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;

  return {
    programId: program.id,
    programName: program.name,
    durationLabel: program.durationLabel,
    destinationName: dest?.name ?? null,
    seasonType,
    seasonPeriodName,
    isAvailable,
    priceBasisUsed,
    appliedBasePrice,
    includedGuests: program.includedGuests,
    maxGuests: program.maxGuests,
    totalGuests,
    extraGuests,
    additionalGuestUnitPrice,
    additionalGuestTotal,
    destinationSurcharge,
    foodTotal,
    optionalServicesTotal,
    subtotal,
    taxAmount,
    total,
    exceedsMaxGuests: totalGuests > program.maxGuests,
  };
}
