"use client";

import * as React from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight, Loader2, ImageOff } from "lucide-react";

interface LightboxProps {
  images: string[];
  /** Index of the active image. When undefined the lightbox is closed. */
  activeIndex: number | undefined;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  title?: string;
}

const LIGHTBOX_IMAGE_SIZES = "(max-width: 640px) 92vw, 80vw";
const LIGHTBOX_IMAGE_QUALITY = 75;

/**
 * Fullscreen image preview / lightbox.
 *
 * - Opens when `activeIndex` is a number, closes when it becomes `undefined`.
 * - Keyboard: ArrowLeft / ArrowRight to navigate, Escape to close.
 * - Backdrop click closes; image click does NOT close.
 * - Preloads immediate next and previous images using matching Next.js Image
 *   delivery URLs so browser cache hits are instant during navigation.
 * - Keeps the previous image visible while the next image loads (no blank flash)
 *   and prevents stale async loads from overwriting a newer selection.
 */
export function Lightbox({
  images,
  activeIndex,
  onIndexChange,
  onClose,
  title = "Photo",
}: LightboxProps) {
  const isOpen = activeIndex !== undefined;
  const current = activeIndex ?? 0;
  const total = images.length;
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const currentRef = React.useRef<number>(current);
  currentRef.current = current;

  const [displayedIndex, setDisplayedIndex] = React.useState<number>(current);
  const [loadedUrls, setLoadedUrls] = React.useState<Set<string>>(() => new Set());
  const [failedUrls, setFailedUrls] = React.useState<Set<string>>(() => new Set());

  const currentUrl = images[current] ?? "";
  const isCurrentLoaded = Boolean(currentUrl && loadedUrls.has(currentUrl));
  const isCurrentFailed = Boolean(currentUrl && failedUrls.has(currentUrl));

  // Sync displayedIndex immediately when opening or navigating to an already-cached image
  React.useEffect(() => {
    if (!isOpen) return;
    if (isCurrentLoaded || isCurrentFailed) {
      setDisplayedIndex(current);
    }
  }, [isOpen, current, isCurrentLoaded, isCurrentFailed]);

  // Reset displayedIndex to the newly opened image when opening
  const wasOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setDisplayedIndex(current);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, current]);

  const markLoaded = React.useCallback((url: string, idx: number) => {
    setLoadedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
    setFailedUrls((prev) => {
      if (!prev.has(url)) return prev;
      const next = new Set(prev);
      next.delete(url);
      return next;
    });
    // Prevent stale async loads from replacing a newer selected image
    if (currentRef.current === idx) {
      setDisplayedIndex(idx);
    }
  }, []);

  const markFailed = React.useCallback((url: string, idx: number) => {
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
    if (currentRef.current === idx) {
      setDisplayedIndex(idx);
    }
  }, []);

  const goPrev = React.useCallback(() => {
    if (total === 0) return;
    onIndexChange((current - 1 + total) % total);
  }, [current, total, onIndexChange]);

  const goNext = React.useCallback(() => {
    if (total === 0) return;
    onIndexChange((current + 1) % total);
  }, [current, total, onIndexChange]);

  // Compute immediate adjacent indices to preload (respects wrap-around, avoids duplicates)
  const preloadIndices = React.useMemo(() => {
    if (!isOpen || total <= 1) return [];
    const nextIdx = (current + 1) % total;
    const prevIdx = (current - 1 + total) % total;
    const set = new Set<number>();
    if (nextIdx !== current) set.add(nextIdx);
    if (prevIdx !== current) set.add(prevIdx);
    return Array.from(set);
  }, [isOpen, current, total]);

  // Save/restore focus + prevent body scroll
  React.useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement;
    dialogRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen]);

  // Keyboard handling
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose, goPrev, goNext]);

  if (!isOpen) return null;

  const displayedUrl = images[displayedIndex] ?? currentUrl;
  const showPreviousUnderlay =
    displayedIndex !== current && Boolean(displayedUrl) && !isCurrentLoaded && !isCurrentFailed;
  const isLoadingNext = !isCurrentLoaded && !isCurrentFailed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — image ${current + 1} of ${total}`}
      ref={dialogRef}
      tabIndex={-1}
    >
      {/* Backdrop — click to close */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Image container (consistent 4:3 frame) */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative flex aspect-[4/3] w-[min(92vw,calc(75vh*4/3))] sm:w-[min(80vw,calc(75vh*4/3))] items-center justify-center overflow-hidden rounded-xl bg-black/80">
          {/* Keep previous loaded image visible while next image loads (no blank flash) */}
          {showPreviousUnderlay && (
            <Image
              key={`underlay-${displayedUrl}`}
              src={displayedUrl}
              alt=""
              aria-hidden="true"
              fill
              quality={LIGHTBOX_IMAGE_QUALITY}
              className="object-contain object-center"
              sizes={LIGHTBOX_IMAGE_SIZES}
            />
          )}

          {/* Active target image */}
          {isCurrentFailed ? (
            <div
              data-testid="lightbox-image-error"
              className="flex flex-col items-center justify-center gap-2 text-white/75"
            >
              <ImageOff className="h-8 w-8" />
              <span className="text-xs font-medium">Unable to load image</span>
            </div>
          ) : (
            <Image
              key={`active-${currentUrl}`}
              src={currentUrl}
              alt={`${title} — image ${current + 1} of ${total}`}
              fill
              quality={LIGHTBOX_IMAGE_QUALITY}
              className={`object-contain object-center transition-opacity duration-200 ${
                isLoadingNext && showPreviousUnderlay ? "opacity-0" : "opacity-100"
              }`}
              sizes={LIGHTBOX_IMAGE_SIZES}
              priority
              onLoad={() => markLoaded(currentUrl, current)}
              onError={() => markFailed(currentUrl, current)}
            />
          )}

          {/* Subtle loading indicator only when next image is not yet cached */}
          {isLoadingNext && (
            <div
              data-testid="lightbox-loading-indicator"
              className="pointer-events-none absolute bottom-3 right-3 z-20 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-xs"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Loading…</span>
            </div>
          )}

          {/* Hidden adjacent preloader (prev & next only) using identical Next.js Image URLs */}
          <div
            aria-hidden="true"
            data-testid="lightbox-preloader"
            className="pointer-events-none absolute inset-0 -z-10 opacity-0"
          >
            {preloadIndices.map((idx) => {
              const url = images[idx];
              if (!url) return null;
              return (
                <Image
                  key={`preload-${url}`}
                  src={url}
                  alt=""
                  fill
                  quality={LIGHTBOX_IMAGE_QUALITY}
                  sizes={LIGHTBOX_IMAGE_SIZES}
                  loading="eager"
                  onLoad={() => markLoaded(url, idx)}
                />
              );
            })}
          </div>
        </div>

        {/* Counter */}
        <div
          data-testid="lightbox-counter"
          className="mt-3 text-center text-xs font-semibold text-white/80"
        >
          {current + 1} / {total}
        </div>
      </div>

      {/* Close */}
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        aria-label="Close photo preview"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Prev */}
      {total > 1 && (
        <button
          type="button"
          onClick={goPrev}
          className="absolute left-3 sm:left-6 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          aria-label="Previous photo"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      {/* Next */}
      {total > 1 && (
        <button
          type="button"
          onClick={goNext}
          className="absolute right-3 sm:right-6 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          aria-label="Next photo"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
