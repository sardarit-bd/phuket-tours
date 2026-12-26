"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Share2, Heart, Clock } from "lucide-react";
import { useGetTourByIdQuery } from "@/features/tours/api/tours-api";
import { cn } from "@/lib/utils";
import type { Tour } from "@/features/tours/types/tour";
const Lightbox = dynamic(
  () => import("@/features/tours/components/lightbox").then((m) => m.Lightbox),
  { ssr: false }
);
import { resolveTourDuration } from "@/features/tours/utils/format-tour-duration";
import { TourDetailsTabs, type TabId } from "@/features/tours/components/tour-details-tabs";
import { TourGallery } from "@/features/tours/components/tour-gallery";
import { BookingSummaryCard } from "@/features/tours/components/booking-summary-card";
import { OverviewSection } from "@/features/tours/components/tour-overview-section";
import { IncludedExcludedSection } from "@/features/tours/components/tour-included-excluded-section";
import {
  TourDetailsTabsContent,
  TourItinerarySection,
} from "@/features/tours/components/tour-details-content";
import { useTourFavorites } from "@/features/tours/hooks/use-tour-favorites";
import { TourWhatsAppEnquiryButton } from "@/features/whatsapp/components/tour-whatsapp-enquiry-button";

/**
 * Public Tour Details page.
 * Route: /tours/[id]  (id = backend service UUID)
 *
 * Fetches the tour via GET /services/:id (public, no auth).
 * Premium travel-booking layout:
 *   header → gallery + booking card → tab navigation → content sections.
 */
const SAFE_DESTINATION_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function TourDetailsPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const tourId = params?.id ?? "";

  const rawFromDestination = searchParams?.get("fromDestination")?.trim().toLowerCase() ?? "";
  const validDestinationSlug = SAFE_DESTINATION_SLUG_REGEX.test(rawFromDestination)
    ? rawFromDestination
    : null;
  const destinationReturnHref = validDestinationSlug
    ? `/tour-destination/${validDestinationSlug}/`
    : null;
  const destinationReturnLabel = validDestinationSlug
    ? searchParams?.get("destinationName")?.trim() ||
      formatSlugLabel(validDestinationSlug)
    : null;

  const { data: tour, isLoading, isError, refetch } = useGetTourByIdQuery(tourId, {
    skip: !tourId,
  });

  const [selectedImageIndex, setSelectedImageIndex] = React.useState<number>(0);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | undefined>(undefined);

  React.useEffect(() => {
    if (!tour) return;
    if (tour.featuredImage && tour.images.length > 0) {
      const idx = tour.images.indexOf(tour.featuredImage);
      setSelectedImageIndex(idx >= 0 ? idx : 0);
    } else {
      setSelectedImageIndex(0);
    }
  }, [tour?.id, tour?.featuredImage, tour?.images]);
  const [activeTab, setActiveTab] = React.useState<TabId>("overview");
  const visibleTabs = React.useMemo<TabId[]>(() => {
    if (!tour) return ["overview"];
    const tabs: TabId[] = ["overview"];

    const hasDetails = Boolean(
      (tour.pickupZones && tour.pickupZones.length > 0) ||
        (tour.timeSlots && tour.timeSlots.length > 0) ||
        tour.scheduleDetails
    );
    if (hasDetails) tabs.push("details");

    const hasItinerary = Boolean(
      (tour.itineraryContent &&
        tour.itineraryContent.replace(/<[^>]*>/g, "").trim().length > 0) ||
        (tour.itinerary && tour.itinerary.length > 0)
    );
    if (hasItinerary) tabs.push("itinerary");

    return tabs;
  }, [tour]);

  const effectiveTab: TabId = visibleTabs.includes(activeTab)
    ? activeTab
    : visibleTabs[0] ?? "overview";
  const { favorites, toggleFavorite } = useTourFavorites();
  const isFavorite = tour ? favorites.includes(tour.id) : false;

  // ── Loading state ──────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
        <div className="animate-pulse space-y-6">
          <div className="h-4 w-40 rounded bg-[#E5EAED]" />
          <div className="h-9 w-3/4 rounded bg-[#E5EAED]" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-72 rounded-2xl bg-[#E5EAED] lg:col-span-2" />
            <div className="h-72 rounded-2xl bg-[#E5EAED]" />
          </div>
          <div className="h-12 rounded bg-[#E5EAED]" />
        </div>
      </div>
    );
  }

  // ── Error / Not-found state ───────────────────────────────────────────
  if (isError || !tour) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5EAED] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#74818A]">Tour not found</p>
          <p className="mt-2 text-xs text-[#8A9A9C]">
            The tour you are looking for may have been unpublished or does
            not exist.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-dark cursor-pointer"
          >
            Retry
          </button>
          <div className="mt-6">
            <Link
              href="/tours"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to all tours
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8 max-lg:overflow-x-clip">
        {/* ── Breadcrumb ───────────────────────────────────────────────── */}
        {destinationReturnHref && destinationReturnLabel ? (
          <>
            <nav
              aria-label="Breadcrumb"
              data-testid="tour-destination-breadcrumb"
              className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-[#74818A]"
            >
              <Link href="/" className="transition-colors hover:text-primary">
                Home
              </Link>
              <span className="text-[#C5D0D2]">/</span>
              <Link href="/tours" className="transition-colors hover:text-primary">
                Destinations
              </Link>
              <span className="text-[#C5D0D2]">/</span>
              <Link
                href={destinationReturnHref}
                data-testid="return-to-destination-link"
                className="transition-colors hover:text-primary"
              >
                {destinationReturnLabel}
              </Link>
              <span className="text-[#C5D0D2]">/</span>
              <span className="truncate text-[#18282A]">{tour.title}</span>
            </nav>

            <div className="mb-4">
              <Link
                href={destinationReturnHref}
                data-testid="back-to-destination-button"
                aria-label={`Back to ${destinationReturnLabel}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#C9D6D8] bg-white px-4 py-2 text-xs font-semibold text-[#176779] shadow-2xs transition-colors hover:border-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Back to {destinationReturnLabel}</span>
              </Link>
            </div>
          </>
        ) : (
          <nav className="mb-5 flex items-center gap-2 text-xs font-medium text-[#74818A]">
            <Link
              href="/tours"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All tours
            </Link>
            <span className="text-[#C5D0D2]">/</span>
            {tour.destination && (
              <>
                <span className="text-[#74818A]">{tour.destination}</span>
                <span className="text-[#C5D0D2]">/</span>
              </>
            )}
            <span className="truncate text-[#18282A]">{tour.title}</span>
          </nav>
        )}

        {/* ── Tour Header ──────────────────────────────────────────────── */}
        <TourHeader
          tour={tour}
          isFavorite={isFavorite}
          onToggleFavorite={() => toggleFavorite(tour.id)}
        />

        {/* ── Gallery + Booking Summary ────────────────────────────────── */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          <div className="min-w-0 max-w-full lg:col-span-2">
            <TourGallery
              tour={tour}
              selectedIndex={selectedImageIndex}
              onSelectIndex={setSelectedImageIndex}
              onImageClick={setLightboxIndex}
            />
          </div>
          <div className="min-w-0 max-w-full space-y-3 lg:sticky lg:top-6 lg:self-start">
            <BookingSummaryCard tour={tour} />
            <TourWhatsAppEnquiryButton tourName={tour.title} />
          </div>
        </div>

        {/* ── Tab Navigation ──────────────────────────────────────────── */}
        <div className="mt-10">
          <TourDetailsTabs
            activeTab={effectiveTab}
            onTabChange={setActiveTab}
            visibleTabs={visibleTabs}
          />
        </div>

        {/* ── Tab Content ─────────────────────────────────────────────── */}
        <div className="mt-6 pb-10">
          {effectiveTab === "overview" && (
            <OverviewSection tour={tour} />
          )}
          {effectiveTab === "included" && (
            <IncludedExcludedSection tour={tour} />
          )}
          {effectiveTab === "details" && (
            <TourDetailsTabsContent tour={tour} />
          )}
          {effectiveTab === "itinerary" && (
            <TourItinerarySection tour={tour} />
          )}
        </div>
      </div>

      {/* ── Lightbox (fullscreen preview) ─────────────────────────────── */}
      {tour.images.length > 0 && lightboxIndex !== undefined && (
        <Lightbox
          images={tour.images}
          activeIndex={lightboxIndex}
          onIndexChange={(nextIdx) => {
            setLightboxIndex(nextIdx);
            setSelectedImageIndex(nextIdx);
          }}
          onClose={() => setLightboxIndex(undefined)}
          title={tour.title}
        />
      )}
    </>
  );
}

// ── Tour Header ───────────────────────────────────────────────────────────

function TourHeader({
  tour,
  isFavorite,
  onToggleFavorite,
}: {
  tour: Tour;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleShare = React.useCallback(async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: tour.title, url });
        return;
      } catch {
        // cancelled or failed — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }, [tour.title]);

  const durationLabel = resolveTourDuration(tour);
  const metaItems: React.ReactNode[] = [];
  if (durationLabel) {
    metaItems.push(
      <span key="duration" className="inline-flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        {durationLabel}
      </span>
    );
  }
  if (tour.destination) {
    metaItems.push(
      <span key="destination" className="truncate">
        {tour.destination}
      </span>
    );
  }
  if (tour.categoryName) {
    metaItems.push(<span key="category" className="truncate">{tour.categoryName}</span>);
  }

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {tour.badge && (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs",
                tour.badge === "Popular" && "bg-[#FF574D] text-white",
                tour.badge === "Bestseller" && "bg-[#FBA81A] text-white",
                tour.badge === "New" && "bg-[#22C55E] text-white"
              )}
            >
              {tour.badge}
            </span>
          )}
          <h1 className="font-outfit text-2xl font-bold leading-tight text-[#18282A] sm:text-[28px]">
            {tour.title}
          </h1>
        </div>

        {tour.subtitle && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#74818A]">
            {tour.subtitle}
          </p>
        )}

        {/* Meta row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#74818A]">
          {metaItems}
        </div>
      </div>

      {/* Actions: Share + Favorite */}
      <div className="flex shrink-0 items-center gap-2 sm:shrink-0">
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E5EAED] bg-white px-4 py-2 text-xs font-semibold text-[#18282A] transition-colors hover:border-primary hover:text-primary"
        >
          <Share2 className="h-3.5 w-3.5" />
          {copied ? "Copied!" : "Share"}
        </button>
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={
            isFavorite
              ? `Remove ${tour.title} from favorites`
              : `Add ${tour.title} to favorites`
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5EAED] bg-white transition-colors hover:border-primary"
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-colors",
              isFavorite
                ? "fill-[#FF4D6D] text-[#FF4D6D]"
                : "text-[#74818A]"
            )}
          />
        </button>
      </div>
    </header>
  );
}
