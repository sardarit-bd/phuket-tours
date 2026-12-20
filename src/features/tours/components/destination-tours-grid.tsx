"use client";

import * as React from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import type { Tour } from "../types/tour";
import { TourGrid } from "./tour-grid";
import { useTourFavorites } from "../hooks/use-tour-favorites";

export interface DestinationToursGridProps {
  tours: Tour[];
  destinationSlug: string;
  destinationName: string;
}

export function DestinationToursGrid({
  tours,
  destinationSlug,
  destinationName,
}: DestinationToursGridProps) {
  const { favorites, toggleFavorite } = useTourFavorites();

  if (tours.length === 0) {
    return (
      <div
        data-testid="destination-empty-tours"
        className="my-6 flex flex-col items-center justify-center rounded-2xl border border-[#E5EAED] bg-white px-6 py-16 text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F6F8] text-primary">
          <Compass className="h-7 w-7" />
        </div>
        <h3 className="mt-4 font-outfit text-lg font-bold text-[#18282A]">
          No tours available for {destinationName} yet
        </h3>
        <p className="mt-2 max-w-md text-sm text-[#74818A]">
          We are currently curating new experiences for this destination. Browse
          all available Phuket tours in the meantime.
        </p>
        <Link
          href="/tours"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary-dark"
        >
          Browse All Tours
        </Link>
      </div>
    );
  }

  const destinationContext = React.useMemo(
    () => ({ slug: destinationSlug, name: destinationName }),
    [destinationSlug, destinationName]
  );

  return (
    <TourGrid
      tours={tours}
      favorites={favorites}
      onToggleFavorite={toggleFavorite}
      destinationContext={destinationContext}
    />
  );
}
