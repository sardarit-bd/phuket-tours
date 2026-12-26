"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, Star, Heart, ArrowRight } from "lucide-react";
import { Tour } from "../types/tour";
import { resolveTourDuration } from "../utils/format-tour-duration";
import { resolveCanonicalTourType } from "../utils/tour-type-resolver";
import { getCatamaranStartingPrice } from "../utils/catamaran-pricing";
import type { CatamaranConfig } from "@/features/admin/types/product-builder";
import { deriveJetskiDisplayPrice } from "@/lib/pricing";
import { cn, formatPrice } from "@/lib/utils";

interface TourCardProps {
  tour: Tour;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  showBookNow?: boolean;
  destinationContext?: { slug: string; name: string };
  className?: string;
}

export const TourCard = React.memo(function TourCard({
  tour,
  isFavorite = false,
  onToggleFavorite,
  showBookNow = false,
  destinationContext,
  className = "",
}: TourCardProps) {
  const [imgError, setImgError] = React.useState(false);

  const getBadgeStyle = (badge?: string) => {
    switch (badge) {
      case "Popular":
        return "bg-[#FF574D] text-white";
      case "Bestseller":
        return "bg-[#FBA81A] text-white";
      case "New":
        return "bg-[#22C55E] text-white";
      default:
        return "bg-primary text-white";
    }
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(tour.id);
    }
  };

  const tourHref = destinationContext?.slug
    ? `/tours/${tour.slug || tour.id}?fromDestination=${encodeURIComponent(destinationContext.slug)}&destinationName=${encodeURIComponent(destinationContext.name)}`
    : `/tours/${tour.slug || tour.id}`;

  const formatCurrencyAmount = (amount: number, currencyOverride?: string): string => {
    const currency = currencyOverride || tour.price.currency;
    try {
      return formatPrice(amount, currency);
    } catch {
      return `${currency} ${amount.toLocaleString("en-US", {
        maximumFractionDigits: 0,
      })}`;
    }
  };

  const canonicalType = React.useMemo(() => resolveCanonicalTourType(tour), [tour]);
  const isJetskiCard = canonicalType === "JETSKI";
  const isBuggyCard = canonicalType === "BUGGY";
  const isCatamaranCard = canonicalType === "CATAMARAN";

  const catamaranConfig = React.useMemo(() => {
    if (!isCatamaranCard) return null;
    const raw = (tour.metadata as { catamaranConfig?: CatamaranConfig } | undefined)?.catamaranConfig;
    return raw && Array.isArray(raw.programs) ? raw : null;
  }, [isCatamaranCard, tour.metadata]);

  const lowestCatamaranPrice = React.useMemo(
    () => (isCatamaranCard ? getCatamaranStartingPrice(catamaranConfig) : null),
    [isCatamaranCard, catamaranConfig]
  );

  // ATV-only duration pricing metadata (strictly excluded from Jet Ski cards)
  const activeAtvDurations = React.useMemo(() => {
    if (isJetskiCard) return [];
    const raw = (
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
                isActive: boolean;
              }>;
            };
          }
        | undefined
    )?.atvPricingConfig?.durationOptions;
    return Array.isArray(raw) ? raw.filter((o) => o.isActive) : [];
  }, [isJetskiCard, tour.metadata]);

  const isAtvCard = canonicalType === "ATV" || (!isJetskiCard && activeAtvDurations.length > 0);

  const lowestAtvDriverOption = React.useMemo(() => {
    if (!isAtvCard) return null;
    const valid = activeAtvDurations.filter(
      (o) => Number.isFinite(Number(o.driverPrice)) && Number(o.driverPrice) > 0
    );
    if (valid.length === 0) return null;
    return valid.reduce((min, cur) =>
      Number(cur.driverPrice) < Number(min.driverPrice) ? cur : min
    );
  }, [isAtvCard, activeAtvDurations]);

  const lowestAtvDriverPrice = lowestAtvDriverOption
    ? Number(lowestAtvDriverOption.driverPrice)
    : null;

  const lowestAtvDriverDurationLabel = lowestAtvDriverOption
    ? lowestAtvDriverOption.label ||
      `${lowestAtvDriverOption.durationValue} ${
        lowestAtvDriverOption.durationUnit === "HOURS"
          ? lowestAtvDriverOption.durationValue === 1
            ? "Hour"
            : "Hours"
          : "Minutes"
      }`
    : null;

  const lowestAtvPassengerPrice = React.useMemo(() => {
    if (!isAtvCard) return null;
    const prices = activeAtvDurations
      .map((o) => Number(o.passengerPrice))
      .filter((p) => Number.isFinite(p) && p > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [isAtvCard, activeAtvDurations]);

  // Buggy-only authoritative Step 3 option pricing (strictly isolated to BUGGY cards)
  const activeBuggyPackages = React.useMemo(() => {
    if (!isBuggyCard || !Array.isArray(tour.packages)) return [];
    return tour.packages.filter(
      (pkg) => pkg && pkg.isActive !== false && Number.isFinite(Number(pkg.sellingPrice)) && Number(pkg.sellingPrice) > 0
    );
  }, [isBuggyCard, tour.packages]);

  const lowestBuggyOptionPrice = React.useMemo(() => {
    if (activeBuggyPackages.length === 0) return null;
    return Math.min(...activeBuggyPackages.map((p) => Number(p.sellingPrice)));
  }, [activeBuggyPackages]);

  const maxBuggyGuests = React.useMemo(() => {
    if (!isBuggyCard) return null;
    const caps = activeBuggyPackages
      .map((p) => Number(p.maxCapacity))
      .filter((c) => Number.isFinite(c) && c > 0);
    return caps.length > 0 ? Math.max(...caps) : null;
  }, [isBuggyCard, activeBuggyPackages]);

  const buggyCurrency = React.useMemo(() => {
    if (!isBuggyCard) return tour.price.currency;
    return activeBuggyPackages.find((p) => p.currency)?.currency || tour.price.currency || "THB";
  }, [isBuggyCard, activeBuggyPackages, tour.price.currency]);

  const hasConfiguredBuggyPackages =
    isBuggyCard && Array.isArray(tour.packages) && tour.packages.length > 0;

  // Jet Ski-only model pricing, rider capacity, and active option count
  const activeJetskiModels = React.useMemo(() => {
    if (!isJetskiCard || !Array.isArray(tour.packages)) return [];
    return tour.packages.filter((pkg) => pkg && pkg.isActive !== false);
  }, [isJetskiCard, tour.packages]);

  const validPricedJetskiModels = React.useMemo(
    () =>
      activeJetskiModels.filter(
        (pkg) => Number.isFinite(Number(pkg.sellingPrice)) && Number(pkg.sellingPrice) > 0
      ),
    [activeJetskiModels]
  );

  const lowestJetskiModelPrice = React.useMemo(
    () => (isJetskiCard ? deriveJetskiDisplayPrice(tour.packages) : null),
    [isJetskiCard, tour.packages]
  );

  const hasConfiguredJetskiModels =
    isJetskiCard && Array.isArray(tour.packages) && tour.packages.length > 0;

  const jetskiCurrency = React.useMemo(() => {
    if (!isJetskiCard) return tour.price.currency;
    const withCurrency =
      validPricedJetskiModels.find((p) => p.currency) ||
      activeJetskiModels.find((p) => p.currency);
    return withCurrency?.currency || tour.price.currency || "THB";
  }, [isJetskiCard, validPricedJetskiModels, activeJetskiModels, tour.price.currency]);

  const maxJetskiRiders = React.useMemo(() => {
    if (!isJetskiCard) return null;
    const source =
      validPricedJetskiModels.length > 0 ? validPricedJetskiModels : activeJetskiModels;
    const capacities = source
      .map((pkg) => Number(pkg.maxCapacity))
      .filter((cap) => Number.isFinite(cap) && cap > 0);
    return capacities.length > 0 ? Math.max(...capacities) : null;
  }, [isJetskiCard, validPricedJetskiModels, activeJetskiModels]);

  const activeJetskiOptionCount = validPricedJetskiModels.length;

  const isPriceUnavailable = isJetskiCard
    ? lowestJetskiModelPrice === null &&
      (hasConfiguredJetskiModels ||
        tour.price.hasPrice === false ||
        !(Number(tour.price.amount) > 0))
    : isBuggyCard
      ? lowestBuggyOptionPrice === null &&
        (hasConfiguredBuggyPackages ||
          tour.price.hasPrice === false ||
          !(Number(tour.price.amount) > 0))
      : isCatamaranCard
        ? lowestCatamaranPrice === null &&
          (tour.price.hasPrice === false || !(Number(tour.price.amount) > 0))
        : lowestAtvDriverPrice === null && tour.price.hasPrice === false;

  const hasDiscount =
    !isJetskiCard &&
    !isBuggyCard &&
    !isCatamaranCard &&
    !isPriceUnavailable &&
    tour.price.hasPrice !== false &&
    tour.price.originalAmount !== undefined &&
    tour.price.originalAmount > tour.price.amount &&
    tour.price.amount > 0;

  const effectiveAmount = isJetskiCard
    ? (lowestJetskiModelPrice ?? tour.price.amount)
    : isBuggyCard
      ? (lowestBuggyOptionPrice ?? tour.price.amount)
      : isCatamaranCard
        ? (lowestCatamaranPrice ?? tour.price.amount)
      : (lowestAtvDriverPrice ?? tour.price.amount);

  const priceDisplay = isPriceUnavailable
    ? "Price unavailable"
    : isJetskiCard
      ? formatCurrencyAmount(effectiveAmount, jetskiCurrency)
      : isBuggyCard
        ? formatCurrencyAmount(effectiveAmount, buggyCurrency)
        : lowestAtvDriverPrice !== null
          ? formatCurrencyAmount(lowestAtvDriverPrice)
          : effectiveAmount === 0
            ? "Free"
            : formatCurrencyAmount(effectiveAmount);

  const originalPriceDisplay = hasDiscount
    ? formatCurrencyAmount(tour.price.originalAmount!)
    : null;

  return (
    <article
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5EAEB] bg-white shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
        className
      )}
    >
      {/* Top Image Container */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EEF4F5]">
        {!imgError ? (
          <Image
            src={tour.featuredImage || tour.images[0] || "/images/hero/hero-img.jpg"}
            alt={tour.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#EEF4F5] text-[#8A9A9C]">
            <MapPin className="h-8 w-8 opacity-40" />
          </div>
        )}

        {/* Top-Left Badge */}
        {tour.badge && (
          <div className="absolute left-3 top-3 z-10">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold shadow-xs",
                getBadgeStyle(tour.badge)
              )}
            >
              {tour.badge}
            </span>
          </div>
        )}

        {/* Top-Right Favorite Button */}
        <button
          type="button"
          onClick={handleHeartClick}
          aria-label={
            isFavorite
              ? `Remove ${tour.title} from favorites`
              : `Add ${tour.title} to favorites`
          }
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 backdrop-blur-xs text-white hover:bg-black/45 transition-colors cursor-pointer"
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-transform duration-200 stroke-[2.2]",
              isFavorite
                ? "fill-[#FF4D6D] text-[#FF4D6D] scale-110"
                : "text-white"
            )}
          />
        </button>
      </div>

      {/* Main Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          {/* Metadata Row: Duration & Destination (only render non-empty values; omit separate duration on ATV cards) */}
          {(() => {
            const durationLabel = isAtvCard ? "" : resolveTourDuration(tour);
            const destinationLabel = (tour.destination || "").trim();
            if (!durationLabel && !destinationLabel) return null;
            return (
              <div className="flex flex-wrap items-start gap-x-3 gap-y-1 text-[11px] sm:text-xs text-[#74818A] font-medium">
                {durationLabel && (
                  <div className="flex items-start gap-1">
                    <Clock className="mt-0.5 h-3.5 w-3.5 text-[#8A9A9C] shrink-0" />
                    <span className="leading-snug break-words">{durationLabel}</span>
                  </div>
                )}
                {destinationLabel && (
                  <div className="flex items-start gap-1 min-w-0">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 text-[#8A9A9C] shrink-0" />
                    <span className="leading-snug break-words">{destinationLabel}</span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Tour Title */}
          <h3 className="mt-2 font-outfit text-[15px] sm:text-[16px] font-bold leading-snug text-[#18282A] break-words group-hover:text-primary transition-colors">
            <Link href={tourHref} className="focus:outline-none">
              {tour.title}
            </Link>
          </h3>

          {/* Rating Summary */}
          {tour.reviews && (
            <div className="mt-2 flex items-center gap-1.5 text-xs">
              <Star className="h-3.5 w-3.5 fill-[#FBA81A] text-[#FBA81A] shrink-0" />
              <span className="font-bold text-[#18282A]">
                {tour.reviews.rating.toFixed(1)}
              </span>
              <span className="text-[#8A9A9C]">
                ({tour.reviews.reviewCount.toLocaleString()} reviews)
              </span>
            </div>
          )}
        </div>

        {/* Card Footer: Full-Width Pricing Section + Full-Width View Tour Button */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#EEF2F3] pt-3">
          {/* Full-width price block */}
          <div className="w-full min-w-0">
            <span className="block text-[11px] text-[#8A9A9C] leading-none">
              From
            </span>
            {isPriceUnavailable ? (
              <span className="mt-1 block text-sm font-semibold text-[#8A9A9C] leading-tight">
                Price unavailable
              </span>
            ) : (
              <div className="mt-1 flex flex-col gap-1" data-testid="tour-card-price-stack">
                {originalPriceDisplay && (
                  <span className="block text-xs text-[#8A9A9C] line-through leading-tight">
                    {originalPriceDisplay}
                  </span>
                )}
                <span className="block text-lg sm:text-[21px] font-bold text-primary leading-tight">
                  {priceDisplay}
                </span>
                {isAtvCard && lowestAtvDriverDurationLabel && (
                  <span
                    data-testid="tour-card-atv-driver-meta"
                    className="block text-[11px] font-medium text-[#484848]"
                  >
                    Driver · {lowestAtvDriverDurationLabel}
                  </span>
                )}
                {isAtvCard && lowestAtvPassengerPrice !== null && (
                  <span
                    data-testid="tour-card-atv-passenger-meta"
                    className="block text-[11px] text-[#74818A]"
                  >
                    Passenger from {formatCurrencyAmount(lowestAtvPassengerPrice)}
                  </span>
                )}
                {isAtvCard && activeAtvDurations.length > 1 && (
                  <span
                    data-testid="tour-card-atv-durations-badge"
                    className="inline-flex w-fit items-center rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]"
                  >
                    {activeAtvDurations.length} duration options available
                  </span>
                )}
                {isBuggyCard && (
                  <span
                    data-testid="tour-card-buggy-unit-meta"
                    className="block text-[11px] font-medium text-[#484848] break-words"
                  >
                    {maxBuggyGuests !== null
                      ? `Per Buggy · Up to ${maxBuggyGuests} ${
                          maxBuggyGuests === 1 ? "Guest" : "Guests"
                        }`
                      : "Per Buggy"}
                  </span>
                )}
                {isBuggyCard && activeBuggyPackages.length > 0 && (
                  <span
                    data-testid="tour-card-buggy-options-badge"
                    className="inline-flex w-fit items-center rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]"
                  >
                    {activeBuggyPackages.length}{" "}
                    {activeBuggyPackages.length === 1
                      ? "Buggy option available"
                      : "Buggy options available"}
                  </span>
                )}
                {isJetskiCard && (
                  <span
                    data-testid="tour-card-jetski-unit-meta"
                    className="block text-[11px] font-medium text-[#484848] break-words"
                  >
                    {maxJetskiRiders !== null
                      ? `Per Jet Ski · Up to ${maxJetskiRiders} ${
                          maxJetskiRiders === 1 ? "Rider" : "Riders"
                        }`
                      : "Per Jet Ski"}
                  </span>
                )}
                {isJetskiCard && activeJetskiOptionCount > 0 && (
                  <span
                    data-testid="tour-card-jetski-options-badge"
                    className="inline-flex w-fit items-center rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]"
                  >
                    {activeJetskiOptionCount}{" "}
                    {activeJetskiOptionCount === 1
                      ? "Jet Ski option available"
                      : "Jet Ski options available"}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* CTA buttons */}
          {destinationContext ? (
            <Link
              href={tourHref}
              data-testid={`tour-card-view-details-${tour.id}`}
              className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-primary-dark group-hover:bg-primary-dark"
              aria-label={`View details for ${tour.title}`}
            >
              <span>View Details</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          ) : showBookNow ? (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={tourHref}
                data-testid={`tour-card-view-details-${tour.id}`}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full border border-primary bg-white px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-[#E8F6F8]"
                aria-label={`View details for ${tour.title}`}
              >
                <span>View Details</span>
              </Link>
              <Link
                href={`/checkout?tourId=${encodeURIComponent(tour.id)}`}
                data-testid={`tour-card-book-now-${tour.id}`}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-primary-dark"
                aria-label={`Book ${tour.title} now`}
              >
                <span>Book Now</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </div>
          ) : (
            <Link
              href={tourHref}
              className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-primary-dark group-hover:bg-primary-dark"
              aria-label={`View tour details for ${tour.title}`}
            >
              <span>View Tour</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
});
