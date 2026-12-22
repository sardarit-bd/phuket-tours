"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Compass, MapPin } from "lucide-react";
import { getHeroImageUrl } from "@/features/admin/utils/cloudinary-url";
import type { PublicDestination } from "../types/destination";

interface DestinationCardProps {
  destination: PublicDestination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  const imageUrl = destination.heroImage
    ? getHeroImageUrl(destination.heroImage)
    : "";
  const tourCount = Math.max(0, destination.publishedTourCount ?? 0);
  const tourLabel = tourCount === 1 ? "1 Tour" : `${tourCount} Tours`;

  return (
    <Link
      href={`/tour-destination/${destination.slug}`}
      data-testid={`destination-card-${destination.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5EAED] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#3297A3]/40 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3297A3] focus-visible:ring-offset-2"
    >
      {/* Prominent Cover Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E353B]">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={destination.name}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0E353B] via-[#176779] to-[#3297A3]">
            <Compass className="h-12 w-12 text-white/40" aria-hidden="true" />
          </div>
        )}

        {/* Subtle bottom gradient for badge legibility */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent"
          aria-hidden="true"
        />

        {/* Published Tours Count Badge */}
        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#18282A] shadow-sm backdrop-blur-xs">
          <MapPin className="h-3.5 w-3.5 text-[#3297A3]" aria-hidden="true" />
          <span>{tourLabel}</span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <h2 className="font-outfit text-lg sm:text-xl font-bold tracking-tight text-[#18282A] group-hover:text-[#176779] transition-colors">
          {destination.name}
        </h2>

        {destination.description?.trim() ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#556972]">
            {destination.description}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3297A3] transition-colors group-hover:text-[#176779]">
            <span>Explore Destination</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
