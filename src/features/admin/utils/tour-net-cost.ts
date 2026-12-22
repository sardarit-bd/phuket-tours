import type { AdminServiceRecord } from "../types/admin-services";
import { resolveTourPricing } from "@/lib/pricing";

export interface TourNetCostItem {
  label: string;
  sellingPrice: number | null;
  netCost: number;
  grossProfit: number | null;
  extraNote?: string;
}

export interface TourNetCostSummary {
  hasNetCost: boolean;
  currency: string;
  items: TourNetCostItem[];
}

export function resolveAdminTourNetCostSummary(
  tour: AdminServiceRecord & {
    packages?: Array<{
      id?: string;
      name: string;
      sellingPrice?: number | null;
      netPrice?: number | null;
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

  // 2. Siray Elephants programs (netPriceAdult / netPriceChild)
  const sireyPrograms = Array.isArray(metadata.sireyElephantsConfig?.programs)
    ? (metadata.sireyElephantsConfig.programs as Array<{
        name: string;
        adultPrice?: number | null;
        netPriceAdult?: number | null;
        netPriceChild?: number | null;
      }>).filter(
        (p) =>
          (p.netPriceAdult != null && Number.isFinite(Number(p.netPriceAdult))) ||
          (p.netPriceChild != null && Number.isFinite(Number(p.netPriceChild)))
      )
    : [];

  if (sireyPrograms.length > 0) {
    return {
      hasNetCost: true,
      currency,
      items: sireyPrograms.map((prog) => {
        const netCost = Number(prog.netPriceAdult ?? prog.netPriceChild ?? 0);
        const sellingPrice =
          prog.adultPrice != null && prog.netPriceAdult != null ? Number(prog.adultPrice) : null;
        return {
          label: prog.name,
          sellingPrice,
          netCost,
          grossProfit: sellingPrice != null ? Math.round((sellingPrice - netCost) * 100) / 100 : null,
          ...(prog.netPriceChild != null
            ? { extraNote: `Child Net: ${currency} ${Number(prog.netPriceChild).toLocaleString()}` }
            : {}),
        };
      }),
    };
  }

  // 3. Package-based tours (Jet Ski, ATV, Buggy, AquaThrill, multi-package Standard)
  const activePackages = Array.isArray(tour.packages)
    ? tour.packages.filter(
        (p) => p.isActive !== false && p.netPrice != null && Number.isFinite(Number(p.netPrice))
      )
    : [];

  if (activePackages.length > 0) {
    return {
      hasNetCost: true,
      currency: activePackages[0]?.currency || currency,
      items: activePackages.map((pkg) => {
        const netCost = Number(pkg.netPrice);
        const sellingPrice =
          pkg.sellingPrice != null && Number.isFinite(Number(pkg.sellingPrice))
            ? Number(pkg.sellingPrice)
            : null;
        return {
          label: pkg.name,
          sellingPrice,
          netCost,
          grossProfit: sellingPrice != null ? Math.round((sellingPrice - netCost) * 100) / 100 : null,
        };
      }),
    };
  }

  // 4. Standard per-person tours (ServicePricing.netPrice)
  const standardNet = (tour.pricingSummary as { netPrice?: number | null } | null | undefined)
    ?.netPrice;
  if (standardNet != null && Number.isFinite(Number(standardNet))) {
    const netCost = Number(standardNet);
    const resolved = tour.pricingSummary
      ? resolveTourPricing(tour.pricingSummary.basePrice, tour.pricingSummary.discountedPrice)
      : null;
    const sellingPrice = resolved ? resolved.effectivePrice : null;
    return {
      hasNetCost: true,
      currency,
      items: [
        {
          label: "Standard Rate",
          sellingPrice,
          netCost,
          grossProfit: sellingPrice != null ? Math.round((sellingPrice - netCost) * 100) / 100 : null,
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
