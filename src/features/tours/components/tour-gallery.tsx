"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

const SCROLL_TOLERANCE_PX = 2;

/**
 * Cover + thumbnail gallery for the tour details page.
 *
 * - Clicking a thumbnail updates the main image without opening the Lightbox.
 * - Clicking the main image opens the Lightbox at the currently selected index.
 * - Active thumbnail stays synchronized with Lightbox Prev/Next navigation.
 * - Shows Left/Right navigation arrows only when thumbnails overflow the container.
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

  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const thumbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [hasOverflow, setHasOverflow] = React.useState(false);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const checkScroll = React.useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      setHasOverflow(false);
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }

    const { scrollLeft, scrollWidth, clientWidth } = el;
    const overflows = scrollWidth - clientWidth > SCROLL_TOLERANCE_PX;
    setHasOverflow(overflows);
    setCanScrollLeft(overflows && scrollLeft > SCROLL_TOLERANCE_PX);
    setCanScrollRight(
      overflows && scrollLeft + clientWidth < scrollWidth - SCROLL_TOLERANCE_PX
    );
  }, []);

  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    checkScroll();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        checkScroll();
      });
      resizeObserver.observe(el);
      if (el.firstElementChild) {
        resizeObserver.observe(el.firstElementChild);
      }
    }

    window.addEventListener("resize", checkScroll);
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll, images.length]);

  // Translate vertical mouse wheel to horizontal scroll when hovering overflowing thumbnails
  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0 && el.scrollWidth - el.clientWidth > SCROLL_TOLERANCE_PX) {
        if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
          const canScroll =
            (e.deltaY > 0 && el.scrollLeft < el.scrollWidth - el.clientWidth - 1) ||
            (e.deltaY < 0 && el.scrollLeft > 0);
          if (canScroll) {
            e.preventDefault();
            el.scrollLeft += e.deltaY;
            checkScroll();
          }
        }
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [checkScroll]);

  // Keep the currently active thumbnail visible inside the horizontal scroll strip
  React.useEffect(() => {
    const container = scrollContainerRef.current;
    const activeThumb = thumbRefs.current[activeIndex];
    if (!container || !activeThumb) return;

    const ringBuffer = 6;
    const containerRect = container.getBoundingClientRect();
    const thumbRect = activeThumb.getBoundingClientRect();

    // Skip if element has no layout box yet (e.g. unmeasured hidden state)
    if (containerRect.width > 0 && thumbRect.width > 0) {
      let targetLeft: number | null = null;
      if (thumbRect.left < containerRect.left + ringBuffer) {
        targetLeft = Math.max(
          0,
          container.scrollLeft + (thumbRect.left - (containerRect.left + ringBuffer))
        );
      } else if (thumbRect.right > containerRect.right - ringBuffer) {
        targetLeft =
          container.scrollLeft + (thumbRect.right - (containerRect.right - ringBuffer));
      }

      if (targetLeft !== null) {
        if (typeof container.scrollTo === "function") {
          container.scrollTo({ left: targetLeft, behavior: "smooth" });
        } else {
          container.scrollLeft = targetLeft;
        }
      }
    }

    checkScroll();
  }, [activeIndex, images.length, checkScroll]);

  const scrollThumbnails = (direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.75));
    const offset = direction === "left" ? -step : step;
    if (typeof el.scrollBy === "function") {
      el.scrollBy({ left: offset, behavior: "smooth" });
    } else {
      el.scrollLeft += offset;
    }
    checkScroll();
  };

  const handleSelect = (idx: number) => {
    setInternalIndex(idx);
    onSelectIndex?.(idx);
  };

  const activeImage = images[activeIndex];
  if (!activeImage) return null;

  return (
    <div className="w-full max-w-full min-w-0 overflow-hidden rounded-2xl border border-[#E5EAED] bg-white p-1.5 sm:p-2">
      {/* ── Main image (full width, 16:9, opens Lightbox on click) ──── */}
      <button
        type="button"
        data-testid="tour-gallery-main-image"
        onClick={() => onImageClick(activeIndex)}
        className="relative block aspect-video w-full overflow-hidden rounded-xl bg-[#EEF4F5] cursor-pointer"
        aria-label="Open tour photo in full screen"
      >
        <Image
          src={activeImage}
          alt={`${tour.title} — photo ${activeIndex + 1}`}
          fill
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
          priority
        />
      </button>

      {/* ── Thumbnail row (separate from cover, with overflow-only arrows) ── */}
      {images.length > 1 && (
        <div
          data-testid="tour-gallery-thumbnails-wrapper"
          className="mt-3 flex w-full max-w-full items-center gap-1.5 sm:gap-2"
        >
          {hasOverflow && (
            <button
              type="button"
              data-testid="tour-gallery-prev-thumbs"
              onClick={() => scrollThumbnails("left")}
              disabled={!canScrollLeft}
              aria-label="Scroll thumbnails left"
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5EAED] bg-white text-[#5C6C6E] shadow-2xs transition-all",
                canScrollLeft
                  ? "cursor-pointer hover:border-primary/40 hover:bg-[#F5F8F9] hover:text-[#18282A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  : "cursor-not-allowed opacity-35"
              )}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          <div
            ref={scrollContainerRef}
            data-testid="tour-gallery-thumbnails-scroll"
            onScroll={checkScroll}
            className="scrollbar-none min-w-0 flex-1 overflow-x-auto overflow-y-hidden scroll-smooth touch-pan-x px-1.5 py-1.5"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
              WebkitOverflowScrolling: "touch",
            }}
          >
            <div className="flex gap-2">
              {images.map((img, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={`${img}-${idx}`}
                    ref={(node) => {
                      thumbRefs.current[idx] = node;
                    }}
                    type="button"
                    data-testid={`tour-gallery-thumb-${idx}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelect(idx)}
                    className={cn(
                      "relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg bg-[#EEF4F5] transition-all cursor-pointer",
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
                      className="object-cover"
                      loading="lazy"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {hasOverflow && (
            <button
              type="button"
              data-testid="tour-gallery-next-thumbs"
              onClick={() => scrollThumbnails("right")}
              disabled={!canScrollRight}
              aria-label="Scroll thumbnails right"
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5EAED] bg-white text-[#5C6C6E] shadow-2xs transition-all",
                canScrollRight
                  ? "cursor-pointer hover:border-primary/40 hover:bg-[#F5F8F9] hover:text-[#18282A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  : "cursor-not-allowed opacity-35"
              )}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
