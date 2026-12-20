"use client";

import * as React from "react";
import {
  MessageCircle,
  Link2,
  Check,
  Search,
  Tag,
  Compass,
  MapPin,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  useGetAdminTourCategoriesQuery,
  useLazyGetAdminMinimalToursQuery,
  useGetAdminTourDestinationsQuery,
} from "../../api/admin-api";
import {
  buildCategoryUrl,
  buildCategoryShareMessage,
  buildTourUrl,
  buildTourShareMessage,
  buildDestinationUrl,
  buildDestinationShareMessage,
  buildWhatsAppShareUrl,
} from "@/lib/share/whatsapp";

export interface ShareLinksDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type ShareTab = "categories" | "tours" | "destinations";

interface MinimalTour {
  id: string;
  name: string;
  status: string;
}

const TOURS_BATCH_SIZE = 20;

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2" data-testid="share-links-skeleton">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-3 rounded-xl border border-[#E5EAED] bg-white p-3 animate-pulse"
        >
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 w-44 rounded bg-[#E5EAED]" />
            <div className="h-2.5 w-64 rounded bg-[#F1F5F9]" />
          </div>
          <div className="flex gap-2">
            <div className="h-7 w-20 rounded-lg bg-[#E5EAED]" />
            <div className="h-7 w-28 rounded-lg bg-[#E5EAED]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShareLinksDialog({ isOpen, onClose }: ShareLinksDialogProps) {
  const [activeTab, setActiveTab] = React.useState<ShareTab>("categories");
  const [search, setSearch] = React.useState("");
  const [debouncedTourSearch, setDebouncedTourSearch] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Infinite scroll state for Published Tours (cursor-based)
  const [tourItems, setTourItems] = React.useState<MinimalTour[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [hasMoreTours, setHasMoreTours] = React.useState<boolean>(false);
  const [totalTours, setTotalTours] = React.useState<number | null>(null);
  const [isToursInitialLoading, setIsToursInitialLoading] =
    React.useState<boolean>(false);
  const [isToursLoadingMore, setIsToursLoadingMore] =
    React.useState<boolean>(false);
  const [toursError, setToursError] = React.useState<boolean>(false);

  const listContainerRef = React.useRef<HTMLDivElement | null>(null);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const inFlightRef = React.useRef<boolean>(false);
  const requestVersionRef = React.useRef<number>(0);
  const loadedQueryKeyRef = React.useRef<string | null>(null);
  const activeQueryRef = React.useRef<{ abort?: () => void } | null>(null);

  const [triggerMinimalTours] = useLazyGetAdminMinimalToursQuery();

  // Debounce server-side search for Published Tours (350ms)
  React.useEffect(() => {
    if (activeTab !== "tours") return;
    const timer = setTimeout(() => {
      setDebouncedTourSearch(search.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [search, activeTab]);

  // Lazy-load Categories & Destinations only when their tab is active
  const {
    data: categoriesResponse,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useGetAdminTourCategoriesQuery(undefined, {
    skip: !isOpen || activeTab !== "categories",
  });

  const {
    data: destinationsResponse,
    isLoading: isDestinationsLoading,
    isError: isDestinationsError,
    refetch: refetchDestinations,
  } = useGetAdminTourDestinationsQuery(
    { publishedOnly: true, minimal: true },
    { skip: !isOpen || activeTab !== "destinations" }
  );

  const fetchToursBatch = React.useCallback(
    async (opts: { cursor?: string | null; search: string; reset: boolean }) => {
      if (!opts.reset && inFlightRef.current) return;

      if (opts.reset && activeQueryRef.current?.abort) {
        activeQueryRef.current.abort();
      }

      const version = ++requestVersionRef.current;
      inFlightRef.current = true;
      setToursError(false);

      if (opts.reset) {
        setIsToursInitialLoading(true);
        setIsToursLoadingMore(false);
      } else {
        setIsToursLoadingMore(true);
      }

      try {
        const queryHandle = triggerMinimalTours(
          {
            limit: TOURS_BATCH_SIZE,
            cursor: opts.cursor || undefined,
            search: opts.search || undefined,
            status: "PUBLISHED",
          },
          true
        );
        activeQueryRef.current = queryHandle;

        const res = await queryHandle.unwrap();

        // Ignore stale responses if a newer search or close happened
        if (version !== requestVersionRef.current) return;

        const incoming = res?.data?.items ?? [];
        const pagination = res?.data?.pagination;

        setTourItems((prev) => {
          if (opts.reset) return incoming;
          const seen = new Set(prev.map((t) => t.id));
          const uniqueIncoming = incoming.filter((t) => !seen.has(t.id));
          return [...prev, ...uniqueIncoming];
        });
        setNextCursor(pagination?.nextCursor ?? null);
        setHasMoreTours(Boolean(pagination?.hasMore));
        setTotalTours(
          typeof pagination?.total === "number" ? pagination.total : incoming.length
        );
        loadedQueryKeyRef.current = opts.search;
      } catch (err: any) {
        if (version !== requestVersionRef.current) return;
        if (err?.name === "AbortError") return;
        setToursError(true);
      } finally {
        if (version === requestVersionRef.current) {
          inFlightRef.current = false;
          setIsToursInitialLoading(false);
          setIsToursLoadingMore(false);
        }
      }
    },
    [triggerMinimalTours]
  );

  // Trigger initial fetch when Published Tours tab is active and query changed
  React.useEffect(() => {
    if (!isOpen || activeTab !== "tours") return;
    if (loadedQueryKeyRef.current === debouncedTourSearch && tourItems.length > 0) {
      return;
    }
    fetchToursBatch({
      cursor: null,
      search: debouncedTourSearch,
      reset: true,
    });
  }, [isOpen, activeTab, debouncedTourSearch, fetchToursBatch, tourItems.length]);

  // Abort pending requests when modal closes
  React.useEffect(() => {
    if (!isOpen) {
      requestVersionRef.current += 1;
      inFlightRef.current = false;
      if (activeQueryRef.current?.abort) {
        activeQueryRef.current.abort();
      }
    }
  }, [isOpen]);

  // IntersectionObserver sentinel for infinite scrolling
  React.useEffect(() => {
    if (!isOpen || activeTab !== "tours") return;
    if (!hasMoreTours || isToursInitialLoading || isToursLoadingMore || toursError) {
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;

    const sentinel = sentinelRef.current;
    const root = listContainerRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry?.isIntersecting &&
          hasMoreTours &&
          nextCursor &&
          !inFlightRef.current
        ) {
          fetchToursBatch({
            cursor: nextCursor,
            search: debouncedTourSearch,
            reset: false,
          });
        }
      },
      {
        root: root || null,
        rootMargin: "120px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    isOpen,
    activeTab,
    hasMoreTours,
    nextCursor,
    isToursInitialLoading,
    isToursLoadingMore,
    toursError,
    debouncedTourSearch,
    fetchToursBatch,
  ]);

  const categories = categoriesResponse?.data ?? [];
  const publishedDestinations = React.useMemo(
    () => (destinationsResponse?.data ?? []).filter((d) => d.isPublished),
    [destinationsResponse]
  );

  const q = search.trim().toLowerCase();

  const filteredCategories = React.useMemo(() => {
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) || cat.slug.toLowerCase().includes(q)
    );
  }, [categories, q]);

  const filteredDestinations = React.useMemo(() => {
    if (!q) return publishedDestinations;
    return publishedDestinations.filter(
      (dest) =>
        dest.name.toLowerCase().includes(q) ||
        dest.slug.toLowerCase().includes(q)
    );
  }, [publishedDestinations, q]);

  const handleCopy = async (id: string, url: string) => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleTabChange = (tab: ShareTab) => {
    setActiveTab(tab);
    setSearch("");
    if (tab === "tours") {
      setDebouncedTourSearch("");
    }
  };

  const tabButtonClass = (tab: ShareTab) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
      activeTab === tab
        ? "bg-[#E8F6F8] text-[#176779]"
        : "text-[#74818A] hover:bg-[#F5F8F9] hover:text-[#18282A]"
    }`;

  const searchPlaceholder =
    activeTab === "tours"
      ? "Search published tours..."
      : activeTab === "destinations"
        ? "Filter published destinations..."
        : "Filter categories...";

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Share Public Links"
      description="Copy or share public tour, category, and SEO destination links directly via WhatsApp."
      size="lg"
    >
      <div className="space-y-4 pt-1" data-testid="share-links-dialog">
        {/* Tabs Header */}
        <div
          role="tablist"
          aria-label="Share link types"
          className="flex flex-wrap items-center gap-2 border-b border-[#E5EAED] pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tours"}
            data-testid="share-links-tours-tab"
            onClick={() => handleTabChange("tours")}
            className={tabButtonClass("tours")}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Published Tours</span>
            {totalTours !== null && (
              <span className="ml-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#176779]">
                {totalTours}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "categories"}
            data-testid="share-links-categories-tab"
            onClick={() => handleTabChange("categories")}
            className={tabButtonClass("categories")}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Categories</span>
            {categoriesResponse && (
              <span className="ml-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#176779]">
                {categories.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "destinations"}
            data-testid="share-links-destinations-tab"
            onClick={() => handleTabChange("destinations")}
            className={tabButtonClass("destinations")}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Destinations</span>
            {destinationsResponse && (
              <span className="ml-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#176779]">
                {publishedDestinations.length}
              </span>
            )}
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#74818A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            data-testid="share-links-search-input"
            className="w-full rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-2 pl-9 pr-3 text-xs text-[#18282A] placeholder:text-[#8A9A9C] focus:border-[#176779] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Scrollable List Container */}
        <div
          ref={listContainerRef}
          className="max-h-[380px] overflow-y-auto overscroll-contain space-y-2 pr-1"
          data-testid="share-links-scroll-container"
        >
          {activeTab === "categories" &&
            (isCategoriesLoading ? (
              <ListSkeleton rows={4} />
            ) : isCategoriesError ? (
              <div
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-8 text-center"
                data-testid="share-links-error"
              >
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-xs font-medium text-red-700">
                  Unable to load tour categories.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetchCategories()}
                  className="rounded-lg text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            ) : filteredCategories.length === 0 ? (
              <div
                className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-8 text-center text-xs text-[#74818A]"
                data-testid="share-links-empty"
              >
                {categories.length === 0
                  ? "No tour categories found yet."
                  : "No categories match your search."}
              </div>
            ) : (
              filteredCategories.map((category) => {
                const categoryUrl = buildCategoryUrl(category.slug);
                const whatsappUrl = buildWhatsAppShareUrl(
                  buildCategoryShareMessage(category.name),
                  categoryUrl
                );
                const isCopied = copiedId === `cat-${category.id}`;

                return (
                  <div
                    key={category.id}
                    data-testid={`share-category-row-${category.slug}`}
                    className="flex flex-col gap-2 rounded-xl border border-[#E5EAED] bg-white p-3 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9D6D8] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-[#18282A]">
                          {category.name}
                        </span>
                        {typeof category.usageCount === "number" && (
                          <span className="shrink-0 rounded-full bg-[#F5F8F9] px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                            {category.usageCount}{" "}
                            {category.usageCount === 1 ? "tour" : "tours"}
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-0.5 truncate text-[11px] text-[#74818A]"
                        title={categoryUrl}
                      >
                        {categoryUrl}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleCopy(`cat-${category.id}`, categoryUrl)
                        }
                        data-testid={`copy-category-url-${category.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Link2 className="h-3.5 w-3.5 text-[#74818A]" />
                        )}
                        <span>{isCopied ? "Copied!" : "Copy URL"}</span>
                      </Button>

                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`whatsapp-category-${category.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Share via WhatsApp</span>
                      </a>
                    </div>
                  </div>
                );
              })
            ))}

          {activeTab === "tours" &&
            (isToursInitialLoading ? (
              <ListSkeleton rows={5} />
            ) : toursError && tourItems.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-8 text-center"
                data-testid="share-tours-error"
              >
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-xs font-medium text-red-700">
                  Unable to load published tours.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    fetchToursBatch({
                      cursor: null,
                      search: debouncedTourSearch,
                      reset: true,
                    })
                  }
                  className="rounded-lg text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            ) : tourItems.length === 0 ? (
              <div
                className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-8 text-center text-xs text-[#74818A]"
                data-testid="share-tours-empty"
              >
                {debouncedTourSearch
                  ? "No published tours match your search."
                  : "No published tours available to share."}
              </div>
            ) : (
              <>
                {tourItems.map((tour) => {
                  const tourUrl = buildTourUrl(tour.id);
                  const whatsappUrl = buildWhatsAppShareUrl(
                    buildTourShareMessage(tour.name),
                    tourUrl
                  );
                  const isCopied = copiedId === `tour-${tour.id}`;

                  return (
                    <div
                      key={tour.id}
                      data-testid={`share-tour-row-${tour.id}`}
                      className="flex flex-col gap-2 rounded-xl border border-[#E5EAED] bg-white p-3 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9D6D8] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-[#18282A]">
                          {tour.name}
                        </span>
                        <p
                          className="mt-0.5 truncate text-[11px] text-[#74818A]"
                          title={tourUrl}
                        >
                          {tourUrl}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy(`tour-${tour.id}`, tourUrl)}
                          data-testid={`copy-tour-url-${tour.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] cursor-pointer"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Link2 className="h-3.5 w-3.5 text-[#74818A]" />
                          )}
                          <span>{isCopied ? "Copied!" : "Copy URL"}</span>
                        </Button>

                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`whatsapp-tour-${tour.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Share via WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  );
                })}

                {/* Infinite Scroll Sentinel */}
                {hasMoreTours && (
                  <div
                    ref={sentinelRef}
                    data-testid="share-tours-sentinel"
                    className="h-2 w-full"
                    aria-hidden="true"
                  />
                )}

                {isToursLoadingMore && (
                  <div
                    className="flex items-center justify-center gap-2 py-3 text-xs text-[#74818A]"
                    data-testid="share-tours-loading-more"
                  >
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#176779]" />
                    <span>Loading more tours...</span>
                  </div>
                )}

                {toursError && tourItems.length > 0 && (
                  <div
                    className="flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-2.5 text-xs text-red-700"
                    data-testid="share-tours-load-more-error"
                  >
                    <span>Failed to load more tours.</span>
                    <button
                      type="button"
                      onClick={() =>
                        fetchToursBatch({
                          cursor: nextCursor,
                          search: debouncedTourSearch,
                          reset: false,
                        })
                      }
                      className="font-semibold underline cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {!hasMoreTours && !isToursLoadingMore && !toursError && (
                  <p
                    className="py-2 text-center text-[11px] text-[#8A9A9C]"
                    data-testid="share-tours-end-of-list"
                  >
                    All {totalTours ?? tourItems.length} published{" "}
                    {(totalTours ?? tourItems.length) === 1 ? "tour" : "tours"}{" "}
                    loaded
                  </p>
                )}
              </>
            ))}

          {activeTab === "destinations" &&
            (isDestinationsLoading ? (
              <ListSkeleton rows={4} />
            ) : isDestinationsError ? (
              <div
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/50 py-8 text-center"
                data-testid="share-destinations-error"
              >
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-xs font-medium text-red-700">
                  Unable to load destinations.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetchDestinations()}
                  className="rounded-lg text-xs cursor-pointer"
                >
                  Retry
                </Button>
              </div>
            ) : filteredDestinations.length === 0 ? (
              <div
                className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] py-8 text-center text-xs text-[#74818A]"
                data-testid="share-destinations-empty"
              >
                {publishedDestinations.length === 0
                  ? "No published SEO destinations available to share."
                  : "No destinations match your search."}
              </div>
            ) : (
              filteredDestinations.map((dest) => {
                const destUrl = buildDestinationUrl(dest.slug);
                const whatsappUrl = buildWhatsAppShareUrl(
                  buildDestinationShareMessage(dest.name),
                  destUrl
                );
                const isCopied = copiedId === `dest-${dest.id}`;

                return (
                  <div
                    key={dest.id}
                    data-testid={`share-destination-row-${dest.slug}`}
                    className="flex flex-col gap-2 rounded-xl border border-[#E5EAED] bg-white p-3 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9D6D8] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-[#18282A]">
                          {dest.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#F5F8F9] px-2 py-0.5 text-[10px] font-medium text-[#74818A]">
                          {dest.publishedTourCount}{" "}
                          {dest.publishedTourCount === 1 ? "tour" : "tours"}
                        </span>
                      </div>
                      <p
                        className="mt-0.5 truncate text-[11px] text-[#74818A]"
                        title={destUrl}
                      >
                        {destUrl}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy(`dest-${dest.id}`, destUrl)}
                        data-testid={`copy-destination-url-${dest.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Link2 className="h-3.5 w-3.5 text-[#74818A]" />
                        )}
                        <span>{isCopied ? "Copied!" : "Copy URL"}</span>
                      </Button>

                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`whatsapp-destination-${dest.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Share via WhatsApp</span>
                      </a>
                    </div>
                  </div>
                );
              })
            ))}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#E5EAED] pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFB] cursor-pointer"
          >
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
