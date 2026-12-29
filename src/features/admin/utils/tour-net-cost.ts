import type { AdminServiceRecord } from "../types/admin-services";
import { resolveTourPricing } from "@/lib/pricing";

export interface TourNetCostItem {
  label: string;
  sellingPrice: number | null;
  netCost: number;
  childNetCost?: number | null;
  grossProfit: number | null;
  extraNote?: string;
}

export interface TourNetCostSummary {
  hasNetCost: boolean;
  currency: string;
  items: TourNetCostItem[];
}

const hasPositiveChildSellingPrice = (value: unknown): boolean =>
  value !== null && value !== undefined && Number.isFinite(Number(value)) && Number(value) > 0;

export function resolveAdminTourNetCostSummary(
  tour: AdminServiceRecord & {
    packages?: Array<{
      id?: string;
      name: string;
      sellingPrice?: number | null;
      netPrice?: number | null;
      netPriceChild?: number | null;
      currency?: string;
      isActive?: boolean;
    }>;
  }
): TourNetCostSummary {
  const currency = tour.pricingSummary?.currency || "THB";
  const metadata = (tour.metadata ?? {}) as Record<string, any>;

  // 1. Catamaran programs (netSellingPrice / additionalGuestNetPrice)
  const catamaranPrograms = Array.isArray(metadata.catamaranConfig?.programs)
    ? (metadata.catamaranConfig.programs as Array<{
        name: string;
        recommendedSellingPrice?: number | null;
        netSellingPrice?: number | null;
        additionalGuestNetPrice?: number | null;
      }>).filter((p) => p.netSellingPrice != null && Number.isFinite(Number(p.netSellingPrice)))
    : [];

  if (catamaranPrograms.length > 0) {
    return {
      hasNetCost: true,
      currency,
      items: catamaranPrograms.map((prog) => {
        const netCost = Number(prog.netSellingPrice);
        const sellingPrice =
          prog.recommendedSellingPrice != null && Number.isFinite(Number(prog.recommendedSellingPrice))
            ? Number(prog.recommendedSellingPrice)
            : null;
        return {
          label: prog.name,
          sellingPrice,
          netCost,
          grossProfit: sellingPrice != null ? Math.round((sellingPrice - netCost) * 100) / 100 : null,
          ...(prog.additionalGuestNetPrice != null
            ? { extraNote: `+${currency} ${Number(prog.additionalGuestNetPrice).toLocaleString()}/guest` }
            : {}),
        };
      }),
    };
  }

  // 2. Siray Elephants programs (netPriceAdult / netPriceChild or adultNetPrice / childNetPrice)
  const sireyPrograms = Array.isArray(metadata.sireyElephantsConfig?.programs)
    ? (metadata.sireyElephantsConfig.programs as Array<{
        name: string;
        adultPrice?: number | null;
        adultSellingPrice?: number | null;
        netPriceAdult?: number | null;
        netPriceChild?: number | null;
        adultNetPrice?: number | null;
        childNetPrice?: number | null;
      }>).filter((p) => {
        const adultNet = p.netPriceAdult ?? p.adultNetPrice;
        const childNet = p.netPriceChild ?? p.childNetPrice;
        return (
          (adultNet != null && Number.isFinite(Number(adultNet))) ||
          (childNet != null && Number.isFinite(Number(childNet)))
        );
      })
    : [];

  if (sireyPrograms.length > 0) {
    return {
      hasNetCost: true,
      currency,
      items: sireyPrograms.map((prog) => {
        const adultNet = prog.netPriceAdult ?? prog.adultNetPrice;
        const childNet = prog.netPriceChild ?? prog.childNetPrice;
        const adultSell = prog.adultPrice ?? prog.adultSellingPrice;
        const childSell = (prog as { childPrice?: number | null; childSellingPrice?: number | null }).childPrice ??
          (prog as { childSellingPrice?: number | null }).childSellingPrice;
        const childEligible = hasPositiveChildSellingPrice(childSell);
        const effectiveChildNet = childEligible && childNet != null ? Number(childNet) : null;
        const netCost = Number(adultNet ?? effectiveChildNet ?? 0);
        const sellingPrice =
          adultSell != null && adultNet != null ? Number(adultSell) : null;
        return {
          label: prog.name,
          sellingPrice,
          netCost,
          childNetCost: effectiveChildNet,
          grossProfit: sellingPrice != null ? Math.round((sellingPrice - netCost) * 100) / 100 : null,
          ...(effectiveChildNet != null
            ? { extraNote: `Child Net: ${currency} ${effectiveChildNet.toLocaleString()}` }
            : {}),
        };
      }),
    };
  }

  // 3. Package-based tours (Jet Ski, ATV, Buggy, AquaThrill, multi-package Standard)
  const childPriceMap = (metadata.packageChildPrices || {}) as Record<string, unknown>;
  const pkgPricingConfigs = Array.isArray(metadata.packagePricingConfigs)
    ? (metadata.packagePricingConfigs as Array<{
        packageId?: string;
        name?: string;
        pricingMode?: string;
        childPrice?: number | null;
      }>)
    : [];
  const isPackageChildEligible = (pkg: { id?: string; name: string }): boolean => {
    if (pkg.id && hasPositiveChildSellingPrice(childPriceMap[pkg.id])) return true;
    if (hasPositiveChildSellingPrice(childPriceMap[pkg.name])) return true;
    const cfg = pkgPricingConfigs.find((c) => (pkg.id && c.packageId === pkg.id) || c.name === pkg.name);
    if (
      cfg &&
      (cfg.pricingMode === "ADULT_CHILD" || cfg.pricingMode === "RIDER_PASSENGER_CHILD") &&
      hasPositiveChildSellingPrice(cfg.childPrice)
    ) {
      return true;
    }
    return false;
  };

  const activePackages = Array.isArray(tour.packages)
    ? tour.packages.filter(
        (p) =>
          p.isActive !== false &&
          ((p.netPrice != null && Number.isFinite(Number(p.netPrice))) ||
            (isPackageChildEligible(p) &&
              p.netPriceChild != null &&
              Number.isFinite(Number(p.netPriceChild))))
      )
    : [];

  if (activePackages.length > 0) {
    const pkgCurrency = activePackages[0]?.currency || currency;
    return {
      hasNetCost: true,
      currency: pkgCurrency,
      items: activePackages.map((pkg) => {
        const childEligible = isPackageChildEligible(pkg);
        const effectiveChildNet =
          childEligible && pkg.netPriceChild != null ? Number(pkg.netPriceChild) : null;
        const netCost = Number(pkg.netPrice ?? effectiveChildNet ?? 0);
        const sellingPrice =
          pkg.sellingPrice != null && Number.isFinite(Number(pkg.sellingPrice)) && pkg.netPrice != null
            ? Number(pkg.sellingPrice)
            : null;
        return {
          label: pkg.name,
          sellingPrice,
          netCost,
          childNetCost: effectiveChildNet,
          grossProfit: sellingPrice != null ? Math.round((sellingPrice - netCost) * 100) / 100 : null,
          ...(effectiveChildNet != null
            ? { extraNote: `Child Net: ${pkgCurrency} ${effectiveChildNet.toLocaleString()}` }
            : {}),
        };
      }),
    };
  }

  // 4. Standard per-person tours (ServicePricing.netPrice / netPriceChild)
  const standardNet = (tour.pricingSummary as { netPrice?: number | null } | null | undefined)
    ?.netPrice;
  const standardNetChildRaw = (
    tour.pricingSummary as { netPriceChild?: number | null } | null | undefined
  )?.netPriceChild;
  const pricingTiers = Array.isArray(metadata.pricingTiers) ? metadata.pricingTiers : [];
  const childTier = pricingTiers.find((t: { tierName?: string }) =>
    /child/i.test(String(t?.tierName || ""))
  );
  const standardChildEligible =
    hasPositiveChildSellingPrice(metadata.tourPackagePricing?.childPrice) ||
    hasPositiveChildSellingPrice(childTier?.price);
  const standardNetChild =
    standardChildEligible &&
    standardNetChildRaw != null &&
    Number.isFinite(Number(standardNetChildRaw))
      ? Number(standardNetChildRaw)
      : null;

  if (
    (standardNet != null && Number.isFinite(Number(standardNet))) ||
    standardNetChild != null
  ) {
    const netCost = Number(standardNet ?? standardNetChild ?? 0);
    const resolved = tour.pricingSummary
      ? resolveTourPricing(tour.pricingSummary.basePrice, tour.pricingSummary.discountedPrice)
      : null;
    const sellingPrice = resolved && standardNet != null ? resolved.effectivePrice : null;
    return {
      hasNetCost: true,
      currency,
      items: [
        {
          label: "Standard Rate",
          sellingPrice,
          netCost,
          childNetCost: standardNetChild,
          grossProfit: sellingPrice != null ? Math.round((sellingPrice - netCost) * 100) / 100 : null,
          ...(standardNetChild != null
            ? { extraNote: `Child Net: ${currency} ${standardNetChild.toLocaleString()}` }
            : {}),
        },
      ],
    };
  }

  return {
    hasNetCost: false,
    currency,
    items: [],
  };
}
