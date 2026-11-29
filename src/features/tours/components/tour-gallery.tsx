"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Tour } from "@/features/tours/types/tour";

interface TourGalleryProps {
  tour: Tour;
  /** Currently selected main image index (controlled by parent for Lightbox sync). */
  selectedIndex?: number;
  /** Called when a user clicks a thumbnail to change the main image (does NOT open Lightbox). */
  onSelectIndex?: (index: number) => void;
  /** Called with the active image index when the main cover image is clicked to open Lightbox. */
  onImageClick: (index: number) => void;
}

/**
 * Cover + thumbnail gallery for the tour details page.
 *
 * - Clicking a thumbnail updates the main image without opening the Lightbox.
 * - Clicking the main image opens the Lightbox at the currently selected index.
 * - Active thumbnail stays synchronized with Lightbox Prev/Next navigation.
 */
export function TourGallery({
  tour,
  selectedIndex,
  onSelectIndex,
  onImageClick,
}: TourGalleryProps) {
  const images = React.useMemo(() => {
    if (tour.images && tour.images.length > 0) return tour.images;
    return tour.featuredImage ? [tour.featuredImage] : [];
  }, [tour.images, tour.featuredImage]);

  const defaultIndex = React.useMemo(() => {
    if (!tour.featuredImage) return 0;
    const idx = images.indexOf(tour.featuredImage);
    return idx >= 0 ? idx : 0;
  }, [images, tour.featuredImage]);

  const [internalIndex, setInternalIndex] = React.useState<number>(defaultIndex);
  const activeIndex =
    selectedIndex !== undefined && selectedIndex >= 0 && selectedIndex < images.length
      ? selectedIndex
      : internalIndex >= 0 && internalIndex < images.length
        ? internalIndex
        : 0;

  const handleSelect = (idx: number) => {
    setInternalIndex(idx);
    onSelectIndex?.(idx);
  };

  const activeImage = images[activeIndex];
  if (!activeImage) return null;

  return (
    <div className="w-full max-w-full min-w-0 overflow-hidden rounded-2xl border border-[#E5EAED] bg-white p-1.5">
      {/* ── Main image (full width, 4:3, opens Lightbox on click) ──── */}
      <button
        type="button"
        data-testid="tour-gallery-main-image"
        onClick={() => onImageClick(activeIndex)}
        className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-[#EEF4F5] cursor-pointer"
        aria-label="Open tour photo in full screen"
      >
        <Image
          src={activeImage}
          alt={`${tour.title} — photo ${activeIndex + 1}`}
          fill
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-contain object-center"
          priority
        />
      </button>

      {/* ── Thumbnail row (horizontal, scrollable, updates main image only) ── */}
      {images.length > 1 && (
        <div className="scrollbar-none mt-1.5 w-full max-w-full overflow-x-auto pb-1 sm:-mx-1.5 sm:w-auto sm:px-1.5">
          <div className="flex gap-1.5">
            {images.map((img, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  data-testid={`tour-gallery-thumb-${idx}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(idx)}
                  className={cn(
                    "relative flex aspect-[4/3] w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EEF4F5] transition-all cursor-pointer",
                    "sm:w-32",
                    isSelected
                      ? "ring-2 ring-primary ring-offset-1 opacity-100"
                      : "opacity-80 hover:opacity-100"
                  )}
                  aria-label={`Select photo ${idx + 1}`}
                >
                  <Image
                    src={img}
                    alt={`${tour.title} — thumbnail ${idx + 1}`}
                    fill
                    sizes="128px"
                    className="object-contain object-center"
                    loading="lazy"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
