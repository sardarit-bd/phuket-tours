"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import {
  useGetHomepageExperienceSectionQuery,
  type PublicHomepageCategory,
} from "@/features/destinations/api/destinations-api";

const DEFAULT_SECTION = {
  eyebrow: "EXPLORE BY EXPERIENCE",
  heading: "Find Your Phuket Experience",
  description:
    "From island adventures to private boat trips, explore the experiences available in Phuket.",
};

const FALLBACK_EXPERIENCE_IMAGES = [
  "/images/experiences/islands-tours.png",
  "/images/experiences/snorkelling-adventures.jpg",
  "/images/experiences/jet-ski-tours.jpg",
  "/images/experiences/yacht-boat-tours.jpg",
  "/images/experiences/atv-land-adventures.jpg",
];

function getFallbackExperienceImage(card: PublicHomepageCategory, index: number): string {
  const haystack = `${card.slug} ${card.title} ${card.destinationSlug}`.toLowerCase();
  if (haystack.includes("snorkel") || haystack.includes("div")) {
    return "/images/experiences/snorkelling-adventures.jpg";
  }
  if (haystack.includes("jet-ski") || haystack.includes("jetski") || haystack.includes("jet ski")) {
    return "/images/experiences/jet-ski-tours.jpg";
  }
  if (haystack.includes("yacht") || haystack.includes("boat") || haystack.includes("cruise")) {
    return "/images/experiences/yacht-boat-tours.jpg";
  }
  if (haystack.includes("atv") || haystack.includes("buggy") || haystack.includes("land") || haystack.includes("elephant")) {
    return "/images/experiences/atv-land-adventures.jpg";
  }
  if (haystack.includes("island") || haystack.includes("phi") || haystack.includes("similan")) {
    return "/images/experiences/islands-tours.png";
  }
  return FALLBACK_EXPERIENCE_IMAGES[index % FALLBACK_EXPERIENCE_IMAGES.length];
}

export function ExploreExperienceSection() {
  const { data, isLoading, isError } = useGetHomepageExperienceSectionQuery();

  const section = data?.section ?? DEFAULT_SECTION;
  const categories = data?.categories ?? [];

  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="experience-heading">
      <Container className="max-w-[1320px] lg:px-0">
        {/* Heading Block — Exact Original Designer Styling with Dynamic Content */}
        <div className="mb-8 flex flex-col gap-3 max-w-[760px]">
          {/* Eyebrow: Outfit 14px 600 line-height 16px tracking 2.4px #3297A3 */}
          <span className="font-outfit text-xs sm:text-[14px] font-semibold uppercase leading-[16px] tracking-[2.4px] text-[#3297A3]">
            {section.eyebrow}
          </span>

          {/* Main Heading: Outfit 48px 700 line-height 48px tracking -1.2px #18282A */}
          <h2
            id="experience-heading"
            className="font-outfit text-2xl font-bold tracking-tight text-[#18282A] sm:text-3xl md:text-4xl lg:text-[48px] lg:leading-[48px] lg:tracking-[-1.2px]"
          >
            {section.heading}
          </h2>

          {/* Description: Outfit 18px 400 line-height 28px #5C6C6E */}
          <p className="font-outfit text-sm text-[#5C6C6E] sm:text-base lg:text-[18px] lg:leading-[28px]">
            {section.description}
          </p>
        </div>

        {/* Card Grid: Desktop Row 1 (2 wider cards), Row 2 (3 cards); Tablet 2-col; Mobile 1-col */}
        {isLoading ? (
          <div
            className="grid grid-cols-1 tablet-grid-2 lg:grid-cols-6 gap-6"
            aria-busy="true"
            aria-label="Loading homepage categories"
          >
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={`h-[380px] sm:h-[400px] lg:h-[420px] animate-pulse rounded-[12px] bg-slate-100 ${
                  idx < 2 ? "lg:col-span-3" : "lg:col-span-2"
                } ${idx === 4 ? "tablet-col-span-2" : ""}`}
              />
            ))}
          </div>
        ) : isError || categories.length === 0 ? (
          <div className="rounded-[12px] border border-[#E5EAEB] bg-[#F8FAFB] py-12 px-6 text-center">
            <p className="font-outfit text-base font-medium text-[#18282A]">
              Explore our Phuket destinations and experiences.
            </p>
            <Link
              href="/destinations"
              className="mt-3 inline-flex items-center gap-1.5 font-outfit text-sm font-semibold text-[#3297A3] hover:text-[#2B8691]"
            >
              <span>Browse All Destinations</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 tablet-grid-2 lg:grid-cols-6 gap-6">
            {categories.map((card, index) => {
              // Exact original 2+3 designer layout: Row 1 = 2 large cards (50% each), Row 2+ = 3 cards per row (33.3% each)
              const desktopColSpan = index < 2 ? "lg:col-span-3" : "lg:col-span-2";
              // On tablet (2-col grid), if total count is odd, last card spans 2 cols for balance (preserves 5th card span for 5 cards)
              const tabletColSpan =
                categories.length % 2 === 1 && index === categories.length - 1
                  ? "tablet-col-span-2"
                  : "";

              return (
                <ExperienceCard
                  key={card.id}
                  card={card}
                  fallbackImage={getFallbackExperienceImage(card, index)}
                  className={`${desktopColSpan} ${tabletColSpan}`}
                />
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}

function ExperienceCard({
  card,
  fallbackImage,
  className,
}: {
  card: PublicHomepageCategory;
  fallbackImage: string;
  className?: string;
}) {
  const [imgError, setImgError] = React.useState(false);
  const imageSrc = !imgError && card.image ? card.image : fallbackImage;

  return (
    <Link
      href={card.href}
      className={`group relative flex h-[380px] sm:h-[400px] lg:h-[420px] flex-col justify-end overflow-hidden rounded-[12px] bg-slate-100 shadow-sm transition-all duration-300 hover:shadow-xl ${className}`}
      aria-label={`Explore ${card.title}`}
    >
      {/* Background Image: Bright and clear, no full-card dark overlay */}
      <Image
        src={imageSrc}
        alt={card.title}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        onError={() => {
          if (!imgError) setImgError(true);
        }}
      />

      {/* Full-width lower translucent/frosted text panel */}
      <div
        className="relative z-10 w-full p-5 sm:p-6 transition-colors duration-200"
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.10)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        <h3 className="font-outfit text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-xs">
          {card.title}
        </h3>
        <p className="mt-1.5 font-outfit text-xs sm:text-sm leading-relaxed text-white/95 line-clamp-2 drop-shadow-xs">
          {card.description || `Explore ${card.destinationName} experiences in Phuket.`}
        </p>

        <div className="mt-3 sm:mt-4 inline-flex items-center gap-1.5 font-outfit text-xs sm:text-sm font-semibold text-white drop-shadow-xs">
          <span>Explore More</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </div>
      </div>
    </Link>
  );
}
