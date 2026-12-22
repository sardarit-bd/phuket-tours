"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, Users, Check, ArrowRight, CalendarCheck, Ship, Waves, HeartHandshake } from "lucide-react";
import { formatPrice, cn } from "@/lib/utils";
import type { Tour, TourPricingTier, TourPackageItem } from "@/features/tours/types/tour";
import { resolveTourDuration } from "@/features/tours/utils/format-tour-duration";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import { resolveCanonicalTourType } from "@/features/tours/utils/tour-type-resolver";
import type { CatamaranConfig } from "@/features/admin/types/product-builder";
import { getCatamaranStartingPrice } from "../utils/catamaran-pricing";
import { useAppSelector } from "@/store/hooks";
import { selectIsAuthenticated } from "@/features/auth/slices/auth-slice";
import { useAffiliateReferral } from "@/features/affiliate/hooks/use-affiliate-referral";

/**
 * Sticky booking summary card shown beside the gallery on desktop and
 * after the gallery on mobile.
 *
 * Pricing rules:
 *  - Uses the tour's starting (adult base) price from the backend.
 *  - When a discount exists, the original price is shown struck-through
 *    and the discounted price is emphasized.
 *  - A valid zero (explicitly free) renders "Free".
 *  - No valid price → a subtle "Contact for pricing" note (not a large
 *    "Price unavailable" heading).
 */
export function BookingSummaryCard({ tour }: { tour: Tour }) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const { isValidReferral, referralCode, isValidating, pendingReferralCode } = useAffiliateReferral();
  const { price } = tour;
  const currency = price.currency || "USD";

  const formatCurrency = (amount: number): string => {
    try {
      return formatPrice(amount, currency);
    } catch {
      return `${currency} ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
    }
  };

  const hasPrice = price.hasPrice !== false;
  const isFree = hasPrice && price.amount === 0;
  const hasDiscount =
    price.originalAmount !== undefined &&
    price.originalAmount > price.amount &&
    price.amount > 0;

  const canonicalType = resolveCanonicalTourType(tour);
  const activeAtvDurationOptions = React.useMemo(
    () =>
      canonicalType === "ATV"
        ? (
            (
              tour.metadata as
                | {
                    atvPricingConfig?: {
                      durationOptions?: Array<{
                        id: string;
                        durationValue: number;
                        durationUnit: "MINUTES" | "HOURS";
                        label?: string;
                        driverPrice: number;
                        passengerPrice: number;
                        routeDescription?: string;
                        isActive: boolean;
                      }>;
                    };
                  }
                | undefined
            )?.atvPricingConfig?.durationOptions || []
          ).filter((o) => o.isActive)
        : [],
    [canonicalType, tour.metadata]
  );
  const hasAtvDurationOptions = activeAtvDurationOptions.length > 0;

  const activeBuggyDurationOptions = React.useMemo(
    () =>
      canonicalType === "BUGGY"
        ? (
            (
              tour.metadata as
                | {
                    buggyPricingConfig?: {
                      durationOptions?: Array<{
                        id: string;
                        durationValue: number;
                        durationUnit: "MINUTES" | "HOURS";
                        label?: string;
                        driverPrice: number;
                        passengerPrice: number;
                        routeDescription?: string;
                        isActive: boolean;
                      }>;
                    };
                  }
                | undefined
            )?.buggyPricingConfig?.durationOptions || []
          ).filter((o) => o.isActive)
        : [],
    [canonicalType, tour.metadata]
  );
  const hasBuggyDurationOptions = activeBuggyDurationOptions.length > 0;
  const catamaranConfig = React.useMemo(() => {
    if (canonicalType !== "CATAMARAN") return null;
    const raw = (tour.metadata as { catamaranConfig?: CatamaranConfig } | undefined)?.catamaranConfig;
    return raw && Array.isArray(raw.programs) && raw.programs.length > 0 ? raw : null;
  }, [canonicalType, tour.metadata]);
  const activeVehicleDurationOptions = hasBuggyDurationOptions
    ? activeBuggyDurationOptions
    : activeAtvDurationOptions;
  const hasVehicleDurationOptions = hasAtvDurationOptions || hasBuggyDurationOptions;

  const [selectedAtvDurationId, setSelectedAtvDurationId] = React.useState<string>(
    () => activeVehicleDurationOptions[0]?.id || ""
  );
  const effectiveAtvDurationId = React.useMemo(() => {
    if (!hasVehicleDurationOptions) return "";
    return activeVehicleDurationOptions.some((o) => o.id === selectedAtvDurationId)
      ? selectedAtvDurationId
      : activeVehicleDurationOptions[0].id;
  }, [hasVehicleDurationOptions, activeVehicleDurationOptions, selectedAtvDurationId]);

  const lowestBuggyOptionPrice = React.useMemo(() => {
    if (canonicalType !== "BUGGY") return null;
    const pkgPrices = (tour.packages ?? [])
      .filter((p) => p && p.isActive !== false && Number.isFinite(Number(p.sellingPrice)) && Number(p.sellingPrice) > 0)
      .map((p) => Number(p.sellingPrice));
    if (pkgPrices.length > 0) return Math.min(...pkgPrices);
    if (!hasBuggyDurationOptions) return null;
    const prices = activeBuggyDurationOptions
      .map((o) => Number(o.driverPrice))
      .filter((p) => Number.isFinite(p) && p > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [canonicalType, tour.packages, hasBuggyDurationOptions, activeBuggyDurationOptions]);

  // Starting price display.
  let priceValue: string;
  if (lowestBuggyOptionPrice !== null) {
    priceValue = formatCurrency(lowestBuggyOptionPrice);
  } else if (!hasPrice) {
    priceValue = "";
  } else if (isFree) {
    priceValue = "Free";
  } else if (hasDiscount) {
    // Emphasized price is the discounted amount; original is struck-through.
    priceValue = formatCurrency(price.amount);
  } else {
    priceValue = formatCurrency(price.amount);
  }

  const primaryLabel =
    lowestBuggyOptionPrice !== null
      ? priceValue
      : hasPrice
        ? isFree
          ? "Free"
          : priceValue
        : "";

  // Check if tour is package/charter pricing
  const isPackageTour = tour.pricingType === "PER_PACKAGE" || (tour.packages && tour.packages.length > 0);
  const editorTypeUpper = String(tour.editorType || (tour.metadata as Record<string, unknown> | undefined)?.editorType || "").toUpperCase();

  // Build the price suffix. When PER_PACKAGE, label according to vehicle/charter type.
  const priceUnitLabel = isPackageTour
    ? (price.perPersonLabel ||
        (editorTypeUpper === "ATV"
          ? "per ATV"
          : editorTypeUpper === "BUGGY"
            ? "per Buggy"
            : editorTypeUpper === "JETSKI"
              ? "per Jet Ski"
              : "per boat / charter"))
    : (price.perPersonLabel || "per person");

  // Package pricing tiers (child / infant / custom options) — compact list.
  const tiers = tour.pricingTiers ?? [];
  const packages = tour.packages ?? [];

  const checkoutBasePath = `/checkout?tourId=${encodeURIComponent(tour.id)}${
    hasVehicleDurationOptions && effectiveAtvDurationId
      ? `&durationOptionId=${encodeURIComponent(effectiveAtvDurationId)}`
      : ""
  }`;

  const showCharterPackages =
    !hasVehicleDurationOptions && packages.length > 0 && canonicalType !== "GENERAL";
  const showPricingTiers = !hasVehicleDurationOptions && !isPackageTour && tiers.length > 0;
  const hasOptionsAbovePrice = showCharterPackages || showPricingTiers;

  if (canonicalType === "CATAMARAN" && catamaranConfig) {
    const activePrograms = catamaranConfig.programs.filter((p) => p.isActive !== false);
    const isPriceConfirmed =
      catamaranConfig.customerFacingPriceBasis === "RECOMMENDED" ||
      catamaranConfig.customerFacingPriceBasis === "NET";
    const startingPrice = isPriceConfirmed ? getCatamaranStartingPrice(catamaranConfig) : null;
    const checkoutHref = checkoutBasePath;

    return (
      <div
        className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs space-y-4"
        data-testid="catamaran-booking-summary-card"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#176779]">
              Private Catamaran Charter
            </p>
            <p className="text-xs text-[#74818A] mt-0.5">
              Departure: {catamaranConfig.departurePier || "Chalong Pier, Phuket"}
            </p>
          </div>
          <div className="text-right">
            {isPriceConfirmed && startingPrice !== null ? (
              <>
                <p className="text-[11px] text-[#74818A]">Starting from</p>
                <p className="text-xl font-bold text-[#18282A]">
                  {formatPrice(startingPrice, price.currency || "THB")}
                </p>
              </>
            ) : (
              <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                Price Pending Confirmation
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#74818A]">
            Available Programs ({activePrograms.length})
          </p>
          <ul className="space-y-2">
            {activePrograms.map((prog) => (
              <li
                key={prog.id}
                className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] px-3 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 font-semibold text-[#18282A]">
                  <span>{prog.name}</span>
                  <span className="text-[#176779]">{prog.durationLabel}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#74818A]">
                  <span>
                    1–{prog.includedGuests} guests included · Max {prog.maxGuests}
                  </span>
                  {prog.peakAvailable === false && (
                    <span className="text-amber-700 font-medium">Standard Season only</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-[#F8FAFB] border border-[#E5EAED] p-3 text-[11px] text-[#74818A] space-y-1">
          <p className="font-semibold text-[#18282A]">Seasonal Availability</p>
          <p>
            Peak Season (Dec 15 – Feb 28): Full-Day and 3 Islands / Phi Phi programs only.
            Customize date, destination, guests, food menu &amp; onboard services on the next step.
          </p>
        </div>

        <Link
          href={checkoutHref}
          data-testid="catamaran-book-now-link"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#176779] px-4 py-3 text-sm font-semibold text-white hover:bg-[#125261] transition"
        >
          <span>Book Now</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 shadow-2xs" data-testid="booking-summary-card">
      {/* 1. Package-Specific Pricing Options / Models (above starting price & Book Now) */}

      {/* 1a. Interactive ATV / Buggy Duration Options */}
      {hasVehicleDurationOptions && (
        <div
          data-testid={
            hasBuggyDurationOptions ? "buggy-summary-duration-options" : "atv-summary-duration-options"
          }
        >
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#74818A] flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>{hasBuggyDurationOptions ? "Buggy Duration Options" : "ATV Duration Options"}</span>
            </p>
            <span className="text-[10px] text-[#74818A]">Driver / Passenger</span>
          </div>
          <ul className="space-y-2">
            {activeVehicleDurationOptions.map((opt) => {
              const isSelected = effectiveAtvDurationId === opt.id;
              const label =
                opt.label ||
                `${opt.durationValue} ${opt.durationUnit === "HOURS" ? (opt.durationValue === 1 ? "Hour" : "Hours") : "Minutes"}`;
              return (
                <li key={opt.id}>
                  <button
                    type="button"
                    data-testid={
                      hasBuggyDurationOptions
                        ? `buggy-summary-option-${opt.id}`
                        : `atv-summary-option-${opt.id}`
                    }
                    aria-pressed={isSelected}
                    onClick={() => setSelectedAtvDurationId(opt.id)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#176779] bg-[#F2F9FA] ring-1 ring-[#176779]/25"
                        : "border-[#E5EAED] bg-[#F8FAFB] hover:border-[#176779] hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#18282A]">{label}</span>
                      <span className="text-xs font-bold text-[#176779]">
                        Driver {formatCurrency(opt.driverPrice)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-[#74818A]">
                      <span className="truncate">
                        {opt.routeDescription ||
                          (hasBuggyDurationOptions ? "Buggy Experience" : "ATV Experience")}
                      </span>
                      <span className="shrink-0">Pass: {formatCurrency(opt.passengerPrice)}</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* 1b. Speedboat / Charter / Jet Ski / Buggy / Sanctuary packages list */}
      {showCharterPackages && (() => {
        const isJetski = canonicalType === "JETSKI";
        const isElephant = canonicalType === "SANCTUARY";
        const isBuggy = editorTypeUpper === "BUGGY";

        return (
          <div data-testid="charter-packages-list">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#74818A] flex items-center gap-1.5">
                {isElephant ? (
                  <HeartHandshake className="h-3.5 w-3.5 text-primary" />
                ) : isJetski ? (
                  <Waves className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Ship className="h-3.5 w-3.5 text-primary" />
                )}
                <span>
                  {isElephant
                    ? "Sanctuary Programs"
                    : isJetski
                      ? "Available Jet Ski options"
                      : isBuggy
                        ? "Available Buggy options"
                        : "Available boat tiers"}
                </span>
              </p>
              <span className="text-[10px] text-[#74818A]">
                {isElephant
                  ? "Per Person"
                  : isJetski
                    ? "Per Jet Ski"
                    : isBuggy
                      ? "Per Buggy"
                      : "Fixed charter"}
              </span>
            </div>
            <ul className="space-y-2">
              {packages.map((pkg) => (
                <PackageOptionRow
                  key={pkg.id}
                  pkg={pkg}
                  currency={pkg.currency || currency}
                  tourId={tour.id}
                  isElephant={isElephant}
                  isJetski={isJetski}
                />
              ))}
            </ul>
          </div>
        );
      })()}

      {/* 1c. Package pricing tiers (when present for General Tour / PER_PERSON) */}
      {showPricingTiers && (
        <div data-testid="tour-package-pricing-tiers">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#74818A]">
            Package pricing
          </p>
          <ul className="space-y-2">
            {tiers.map((tier, idx) => (
              <PricingTierRow key={idx} tier={tier} currency={currency} />
            ))}
          </ul>
        </div>
      )}

      {/* 2. Main Starting Price (directly below options & directly above Book Now; hidden for duration-based ATV) */}
      {!hasAtvDurationOptions && (
        <div
          data-testid="booking-summary-price-block"
          className={hasOptionsAbovePrice ? "mt-4 border-t border-[#EEF2F3] pt-4" : undefined}
        >
          <div className="flex items-baseline gap-2">
            {hasDiscount && (
              <span className="text-sm text-[#8A9A9C] line-through">
                {formatCurrency(price.originalAmount!)}
              </span>
            )}
            {hasPrice ? (
              <>
                <span className="text-2xl font-bold text-primary leading-tight">
                  {priceValue}
                </span>
                <span className="text-xs font-medium text-[#8A9A9C]">
                  {priceUnitLabel}
                </span>
              </>
            ) : (
              <span className="text-sm font-medium text-[#8A9A9C]">
                Contact for pricing
              </span>
            )}
          </div>
          {hasDiscount && (
            <p className="mt-0.5 text-[11px] font-semibold text-[#0E7A67]">
              Save {formatCurrency(price.originalAmount! - price.amount)}
            </p>
          )}
        </div>
      )}

      {/* 3. Book Now CTA (directly below main starting price / ATV options) */}
      <Link
        href={
          isAuthenticated
            ? checkoutBasePath
            : isValidReferral
              ? `${checkoutBasePath}${referralCode ? `&ref=${encodeURIComponent(referralCode)}` : ""}`
              : isValidating && pendingReferralCode
                ? `${checkoutBasePath}&ref=${encodeURIComponent(pendingReferralCode)}`
                : `/sign-in?redirect=${encodeURIComponent(checkoutBasePath)}`
        }
        data-testid="booking-summary-book-now"
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-dark"
      >
        Book Now
        <ArrowRight className="h-4 w-4" />
      </Link>

      {/* 4. Availability & Quick Facts (below Book Now button) */}
      {(() => {
        const isJetskiTour = canonicalType === "JETSKI";
        const durationLabel =
          isJetskiTour || hasAtvDurationOptions ? "" : resolveTourDuration(tour);
        const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const availabilityLabel = tour.scheduleDetails?.isDaily
          ? "Available daily"
          : Array.isArray(tour.scheduleDetails?.daysOfWeek) &&
              tour.scheduleDetails.daysOfWeek.length > 0
            ? `Available ${tour.scheduleDetails.daysOfWeek
                .map((d) => dayNames[d])
                .filter(Boolean)
                .join(", ")}`
            : "";

        if (!durationLabel && !tour.groupSize && !availabilityLabel) {
          return null;
        }

        return (
          <div className="mt-5 space-y-2.5 border-t border-[#EEF2F3] pt-4" data-testid="booking-summary-quick-facts">
            {durationLabel && (
              <div className="flex items-center gap-2 text-xs text-[#5C6C6E]" data-testid="booking-summary-duration">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#8A9A9C]" />
                <span>{durationLabel}</span>
              </div>
            )}
            {tour.groupSize && (
              <div className="flex items-center gap-2 text-xs text-[#5C6C6E]">
                <Users className="h-3.5 w-3.5 shrink-0 text-[#8A9A9C]" />
                <span>
                  {/^\d+$/.test(tour.groupSize.trim())
                    ? `Up to ${tour.groupSize.trim()} guests`
                    : tour.groupSize}
                </span>
              </div>
            )}
            {availabilityLabel && (
              <div className="flex items-center gap-2 text-xs text-[#5C6C6E]">
                <CalendarCheck className="h-3.5 w-3.5 shrink-0 text-[#8A9A9C]" />
                <span>{availabilityLabel}</span>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

function PackageOptionRow({
  pkg,
  currency,
  tourId,
  isElephant,
  isJetski,
}: {
  pkg: TourPackageItem;
  currency: string;
  tourId: string;
  isElephant?: boolean;
  isJetski?: boolean;
}) {
  const formattedPrice = (() => {
    try {
      return formatPrice(pkg.sellingPrice, currency);
    } catch {
      return `${currency} ${pkg.sellingPrice.toLocaleString()}`;
    }
  })();

  return (
    <li className="flex items-center justify-between gap-3 text-xs p-2 rounded-xl bg-[#F8FAFB] border border-[#EEF2F3]">
      <div className="min-w-0">
        <span className="block font-semibold text-[#18282A] truncate">
          {pkg.boatSize ? `${pkg.boatSize} • ` : ""}{pkg.name}
        </span>
        {pkg.description && (
          <span className="block text-[11px] text-[#5C6C6E] truncate mt-0.5">
            {pkg.description}
          </span>
        )}
        <span className="text-[10px] text-[#74818A] flex flex-wrap items-center gap-1.5 mt-0.5">
          {isJetski ? (
            <>
              <span>Up to {pkg.maxCapacity} {pkg.maxCapacity > 1 ? "Riders" : "Rider"}</span>
              {pkg.maxWeightKg != null && pkg.maxWeightKg > 0 && (
                <>
                  <span>•</span>
                  <span>Max {pkg.maxWeightKg} kg</span>
                </>
              )}
            </>
          ) : (
            <>
              <span>{formatDurationFromMinutes(pkg.durationMinutes)}</span>
              <span>•</span>
              <span>Capacity: {pkg.maxCapacity} {isElephant ? "Guests" : "Passengers"}</span>
            </>
          )}
        </span>
      </div>
      <span className="shrink-0 font-bold text-primary">
        {formattedPrice}
      </span>
    </li>
  );
}

function PricingTierRow({
  tier,
  currency,
}: {
  tier: TourPricingTier;
  currency: string;
}) {
  const label =
    tier.price === 0
      ? "Free of charge"
      : (() => {
          try {
            return formatPrice(tier.price, currency);
          } catch {
            return `${currency} ${tier.price.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
          }
        })();

  return (
    <li className="flex items-center justify-between gap-3 text-xs">
      <span className="flex min-w-0 items-center gap-1.5 text-[#5C6C6E]">
        <Check className="h-3 w-3 shrink-0 text-[#0E7A67]" />
        <span className="truncate font-medium">{tier.tierName}</span>
      </span>
      <span
        className={cn(
          "shrink-0 font-bold",
          tier.price === 0 ? "text-[#0E7A67]" : "text-primary"
        )}
      >
        {label}
      </span>
    </li>
  );
}
