"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { useGetToursQuery } from "@/features/tours/api/tours-api";
import { getTourHref } from "@/lib/tour-url";
import type { Tour } from "@/features/tours/types/tour";

function formatFeaturedDurationPrice(tour: Tour): string {
  const parts: string[] = [];
  if (tour.duration) {
    parts.push(tour.duration);
  }
  if (tour.price?.amount !== undefined && tour.price.amount > 0) {
    const currency = tour.price.currency || "THB";
    parts.push(`From ${currency} ${Number(tour.price.amount).toLocaleString()}`);
  }
  return parts.length > 0 ? parts.join(" • ") : "View details for pricing";
}

export function FeaturedToursSection() {
  const { data, isLoading } = useGetToursQuery({
    isFeatured: true,
    limit: 50,
  });

  const featuredTours = data?.data ?? [];

  return (
    <section
      className="bg-white pt-16 pb-12 sm:pt-20 sm:pb-14 lg:pt-24 lg:pb-16"
      aria-labelledby="featured-tours-heading"
    >
      <Container className="max-w-[1320px] lg:px-0">
        {/* Section Heading Block */}
        <div className="mb-8 sm:mb-10 lg:mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          {/* Left Text Column */}
          <div className="flex flex-col gap-3 max-w-[620px]">
            {/* Eyebrow */}
            <span className="font-outfit text-xs sm:text-[14px] font-semibold uppercase leading-[16px] tracking-[2.4px] text-[#3297A3]">
              FEATURED TOURS
            </span>

            {/* Heading */}
            <h2
              id="featured-tours-heading"
              className="font-outfit text-2xl font-bold tracking-tight text-[#18282A] sm:text-3xl md:text-4xl lg:text-[48px] lg:leading-[48px] lg:tracking-[-1.2px]"
            >
              Explore Our Phuket Tours
            </h2>

            {/* Description - preserves Figma line wrapping */}
            <p className="font-outfit text-sm text-[#5C6C6E] sm:text-base lg:text-[18px] lg:leading-[28px] max-w-[580px]">
              Find your next Phuket experience. Browse available tours, compare options and choose the one that&apos;s right for you.
            </p>
          </div>

          {/* Right CTA Button: Teal #3297A3, white text, pill shape, 52px height, 24px padding, 10px gap */}
          <div className="shrink-0">
            <Button
              asChild
              className="h-[48px] sm:h-[52px] rounded-full bg-[#3297A3] px-5 sm:px-6 text-sm sm:text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#2B8691] inline-flex items-center gap-[10px] cursor-pointer"
            >
              <Link href="/tours">
                <span>See All Tours</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Tour Cards Grid */}
        {isLoading ? (
          <div
            className="grid grid-cols-1 tablet-grid-2 lg:grid-cols-3 gap-6"
            aria-busy="true"
            aria-label="Loading featured tours"
          >
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex flex-col overflow-hidden rounded-[12px] border border-[#E5EAEB] bg-white shadow-[0px_16px_45px_0px_rgba(20,52,55,0.08)]"
              >
                <div className="aspect-[16/10] w-full animate-pulse bg-[#EEF4F5]" />
                <div className="space-y-3 p-6">
                  <div className="h-3 w-24 animate-pulse rounded bg-[#EEF4F5]" />
                  <div className="h-6 w-3/4 animate-pulse rounded bg-[#EEF4F5]" />
                  <div className="mt-6 h-4 w-1/2 animate-pulse rounded bg-[#EEF4F5]" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredTours.length === 0 ? (
          <div className="rounded-[12px] border border-[#E5EAEB] bg-[#F8FAFB] py-12 px-6 text-center">
            <p className="font-outfit text-base font-medium text-[#18282A]">
              No featured tours are currently highlighted.
            </p>
            <p className="mt-1 font-outfit text-sm text-[#5C6C6E]">
              Explore our full catalog of Phuket tours and experiences.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 tablet-grid-2 lg:grid-cols-3 gap-6">
            {featuredTours.map((tour, index) => {
              // On tablet (2-col grid), 3rd card spans 2 cols for balance when 3 cards are shown
              const tabletColSpan =
                featuredTours.length === 3 && index === 2 ? "tablet-col-span-2" : "";

              return (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  className={tabletColSpan}
                />
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}

function TourCard({
  tour,
  className,
}: {
  tour: Tour;
  className?: string;
}) {
  const [imgError, setImgError] = React.useState(false);
  const imageSrc = tour.featuredImage || tour.images?.[0] || "";
  const href = getTourHref(tour);
  const categoryLabel = tour.categoryName || tour.tourType || "Tour";

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-[12px] border border-[#E5EAEB] bg-white shadow-[0px_16px_45px_0px_rgba(20,52,55,0.08)] transition-all duration-300 ${className}`}
    >
      {/* Top Image Area: 16:10 aspect ratio, neutral fallback if file is pending */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EEF4F5]">
        {imageSrc && !imgError ? (
          <Image
            src={imageSrc}
            alt={tour.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#EEF4F5] text-[#8A9A9C]">
            <Compass className="h-8 w-8 opacity-40" />
          </div>
        )}
      </div>

      {/* White Information Area */}
      <div className="flex flex-1 flex-col justify-between p-6">
        {/* Category & Title */}
        <div className="flex flex-col">
          <span className="font-outfit text-xs font-semibold uppercase tracking-[1.5px] text-[#3297A3]">
            {categoryLabel}
          </span>
          <h3 className="mt-3 font-outfit text-[20px] font-bold leading-[28px] tracking-[-0.3px] text-[#18282A] min-h-[56px] line-clamp-2">
            <Link href={href} className="transition-colors hover:text-[#3297A3]">
              {tour.title}
            </Link>
          </h3>
        </div>

        {/* Thin Divider Line & Bottom Metadata Row */}
        <div className="mt-6 flex items-center justify-between border-t border-[#EEF2F3] pt-5">
          {/* Duration & price */}
          <div className="flex flex-col">
            <span className="font-outfit text-[12px] font-normal leading-[16px] text-[#8A9A9C]">
              Duration &amp; price
            </span>
            <span className="mt-0.5 font-outfit text-[13px] sm:text-[14px] font-semibold leading-[20px] text-[#18282A]">
              {formatFeaturedDurationPrice(tour)}
            </span>
          </div>

          {/* View Tour CTA */}
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 font-outfit text-sm font-semibold text-[#3297A3] transition-colors hover:text-[#2B8691] group-hover:text-[#2B8691]"
            aria-label={`View tour details for ${tour.title}`}
          >
            <span>View Tour</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </article>
  );
}
