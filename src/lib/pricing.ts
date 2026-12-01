/**
 * Shared tour discount pricing utilities.
 *
 * `discountedPrice` in the data model represents the final discounted selling
 * price (not a discount amount or percentage). A discount is valid only when
 * `discountedPrice` is a finite positive number strictly less than `basePrice`.
 */

export interface ResolvedTourPricing {
  /** Effective selling price (discountedPrice if valid, otherwise basePrice). */
  effectivePrice: number;
  /** Original adult price when a valid discount exists; undefined otherwise. */
  originalPrice: number | undefined;
  /** Savings amount (basePrice - discountedPrice) when valid, otherwise 0. */
  savings: number;
  /** Rounded discount percentage when valid; undefined otherwise. */
  discountPercentage: number | undefined;
  /** Whether a valid discount applies. */
  hasDiscount: boolean;
}

export function isValidDiscount(
  basePrice: number,
  discountedPrice: number | null | undefined
): discountedPrice is number {
  return (
    typeof basePrice === "number" &&
    Number.isFinite(basePrice) &&
    basePrice > 0 &&
    typeof discountedPrice === "number" &&
    Number.isFinite(discountedPrice) &&
    discountedPrice > 0 &&
    discountedPrice < basePrice
  );
}

export function resolveTourPricing(
  basePrice: number,
  discountedPrice: number | null | undefined
): ResolvedTourPricing {
  const hasDiscount = isValidDiscount(basePrice, discountedPrice);

  if (!hasDiscount) {
    return {
      effectivePrice: basePrice,
      originalPrice: undefined,
      savings: 0,
      discountPercentage: undefined,
      hasDiscount: false,
    };
  }

  const savings = basePrice - discountedPrice;
  const discountPercentage = Math.round((savings / basePrice) * 100);

  return {
    effectivePrice: discountedPrice,
    originalPrice: basePrice,
    savings,
    discountPercentage: discountPercentage > 0 ? discountPercentage : undefined,
    hasDiscount: true,
  };
}

/**
 * Derives the automatic package-level starting display price for JETSKI services
 * from the lowest valid Selling Price among active Jet Ski models.
 *
 * Returns null when no active model has a finite sellingPrice > 0.
 * Never falls back to a stale Service-Level Base Price.
 */
export function deriveJetskiDisplayPrice(
  packages:
    | ReadonlyArray<{ isActive?: boolean; sellingPrice?: number | null }>
    | undefined
    | null
): number | null {
  if (!Array.isArray(packages) || packages.length === 0) {
    return null;
  }

  const activePrices = packages
    .filter((pkg) => pkg && pkg.isActive !== false)
    .map((pkg) => Number(pkg.sellingPrice))
    .filter((price) => Number.isFinite(price) && price > 0);

  if (activePrices.length === 0) {
    return null;
  }

  return Math.min(...activePrices);
}


