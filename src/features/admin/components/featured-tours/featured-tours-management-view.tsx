"use client";

import * as React from "react";
import Link from "next/link";
import {
  Star,
  Search,
  Plus,
  Trash2,
  Eye,
  ExternalLink,
  Compass,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  useGetAdminServicesQuery,
  useUpdateAdminServiceFeaturedMutation,
} from "@/features/admin/api/admin-api";
import type { AdminServiceRecord } from "@/features/admin/types/admin-services";
import { Button } from "@/components/ui/button";

function getTourImage(tour: AdminServiceRecord): string | null {
  const meta = (tour.metadata || {}) as Record<string, unknown>;
  if (typeof meta.featuredImage === "string" && meta.featuredImage.trim()) {
    return meta.featuredImage;
  }
  if (Array.isArray(meta.images) && typeof meta.images[0] === "string") {
    return meta.images[0];
  }
  return null;
}

function getTourCategory(tour: AdminServiceRecord): string {
  const meta = (tour.metadata || {}) as Record<string, unknown>;
  if (typeof meta.categoryName === "string" && meta.categoryName.trim()) {
    return meta.categoryName;
  }
  if (typeof meta.tourType === "string" && meta.tourType.trim()) {
    return meta.tourType;
  }
  return tour.type;
}

function getTourDuration(tour: AdminServiceRecord): string | null {
  const meta = (tour.metadata || {}) as Record<string, unknown>;
  if (typeof meta.duration === "string" && meta.duration.trim()) {
    return meta.duration;
  }
  return null;
}

function formatPrice(tour: AdminServiceRecord): string {
  const summary = tour.pricingSummary;
  if (!summary) return "Price on request";
  const amount = summary.discountedPrice ?? summary.basePrice;
  const currency = summary.currency || "THB";
  return `${currency} ${Number(amount).toLocaleString()}`;
}

export function FeaturedToursManagementView() {
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [previewTour, setPreviewTour] = React.useState<AdminServiceRecord | null>(null);
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // 1. Currently Featured Tours
  const {
    data: featuredRes,
    isLoading: isLoadingFeatured,
    isError: isFeaturedError,
    refetch: refetchFeatured,
  } = useGetAdminServicesQuery({
    type: "TOUR",
    isFeatured: true,
    limit: 100,
  });

  // 2. Browse / Search All Tours
  const {
    data: allToursRes,
    isLoading: isLoadingAll,
    isFetching: isFetchingAll,
    isError: isAllError,
    refetch: refetchAll,
  } = useGetAdminServicesQuery({
    type: "TOUR",
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const [updateFeatured] = useUpdateAdminServiceFeaturedMutation();

  const featuredTours = featuredRes?.data?.items ?? [];
  const allTours = allToursRes?.data?.items ?? [];
  const pagination = allToursRes?.data?.pagination;

  const featuredIdSet = React.useMemo(
    () => new Set(featuredTours.map((t) => t.id)),
    [featuredTours]
  );

  const handleToggleFeatured = async (
    tour: AdminServiceRecord,
    nextFeatured: boolean
  ) => {
    setPendingId(tour.id);
    setFeedback(null);
    try {
      await updateFeatured({
        serviceId: tour.id,
        isFeatured: nextFeatured,
      }).unwrap();
      setFeedback({
        type: "success",
        message: nextFeatured
          ? `"${tour.name}" added to Featured Tours.`
          : `"${tour.name}" removed from Featured Tours.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message:
          err?.data?.message ||
          "Failed to update featured status. Please try again.",
      });
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18282A]">
            Featured Tours Management
          </h1>
          <p className="text-sm text-[#5C6C6E]">
            Manage which tours appear in the Featured Tours section on the public homepage.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF7F8] px-3.5 py-1.5 text-xs font-semibold text-[#176779]">
          <Star className="h-3.5 w-3.5 fill-[#3297A3] text-[#3297A3]" />
          <span>{featuredTours.length} Featured</span>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 hover:bg-black/5"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Section 1: Currently Featured Tours */}
      <section className="rounded-2xl border border-[#E5EAEB] bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#18282A]">
              Currently Featured Tours
            </h2>
            <p className="text-xs text-[#5C6C6E]">
              Published featured tours are displayed on the homepage.
            </p>
          </div>
        </div>

        {isLoadingFeatured ? (
          <div className="flex items-center justify-center py-10 text-sm text-[#5C6C6E]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3297A3]" />
            Loading featured tours...
          </div>
        ) : isFeaturedError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
            <p className="text-sm text-red-600">
              Could not load featured tours.
            </p>
            <Button variant="outline" size="sm" onClick={() => refetchFeatured()}>
              Retry
            </Button>
          </div>
        ) : featuredTours.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7E2E4] bg-[#F8FAFB] py-10 text-center">
            <Star className="mx-auto mb-2 h-7 w-7 text-[#8A9A9C]" />
            <p className="text-sm font-medium text-[#18282A]">
              No featured tours selected yet
            </p>
            <p className="mt-1 text-xs text-[#5C6C6E]">
              Search and add existing tours below to display them on the homepage.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF2F3] rounded-xl border border-[#EEF2F3]">
            {featuredTours.map((tour) => {
              const img = getTourImage(tour);
              const isBusy = pendingId === tour.id;
              return (
                <div
                  key={tour.id}
                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-[#EEF4F5]">
                      {img ? (
                        <img
                          src={img}
                          alt={tour.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#8A9A9C]">
                          <Compass className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-[#18282A]">
                          {tour.name}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            tour.status === "PUBLISHED"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {tour.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#5C6C6E]">
                        {getTourCategory(tour)} • {formatPrice(tour)}
                      </p>
                      {tour.status !== "PUBLISHED" && (
                        <p className="mt-0.5 text-[11px] text-amber-700">
                          Not visible on homepage until published.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewTour(tour)}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleToggleFeatured(tour, false)}
                      className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      {isBusy ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Remove
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Browse & Add Existing Tours */}
      <section className="rounded-2xl border border-[#E5EAEB] bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#18282A]">
              Add Tours to Featured
            </h2>
            <p className="text-xs text-[#5C6C6E]">
              Browse and search existing tours from the database.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A9A9C]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tours by name..."
              aria-label="Search tours"
              className="w-full rounded-xl border border-[#D7E2E4] bg-white py-2 pl-9 pr-3 text-sm text-[#18282A] placeholder:text-[#8A9A9C] focus:border-[#3297A3] focus:outline-none focus:ring-2 focus:ring-[#3297A3]/20"
            />
          </div>
        </div>

        {isLoadingAll ? (
          <div className="flex items-center justify-center py-10 text-sm text-[#5C6C6E]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#3297A3]" />
            Loading tours...
          </div>
        ) : isAllError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
            <p className="text-sm text-red-600">Could not load tours.</p>
            <Button variant="outline" size="sm" onClick={() => refetchAll()}>
              Retry
            </Button>
          </div>
        ) : allTours.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7E2E4] bg-[#F8FAFB] py-10 text-center">
            <p className="text-sm text-[#5C6C6E]">
              No tours found matching your search.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#EEF2F3] rounded-xl border border-[#EEF2F3]">
              {allTours.map((tour) => {
                const img = getTourImage(tour);
                const alreadyFeatured =
                  Boolean(tour.isFeatured) || featuredIdSet.has(tour.id);
                const isBusy = pendingId === tour.id;

                return (
                  <div
                    key={tour.id}
                    className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EEF4F5]">
                        {img ? (
                          <img
                            src={img}
                            alt={tour.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#8A9A9C]">
                            <Compass className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-[#18282A]">
                            {tour.name}
                          </p>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              tour.status === "PUBLISHED"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {tour.status}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#5C6C6E]">
                          {getTourCategory(tour)} • {formatPrice(tour)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewTour(tour)}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Preview
                      </Button>

                      {alreadyFeatured ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#EEF7F8] px-3 py-1.5 text-xs font-semibold text-[#176779]">
                          <Star className="h-3.5 w-3.5 fill-[#3297A3] text-[#3297A3]" />
                          Featured
                        </span>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleToggleFeatured(tour, true)}
                          className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
                        >
                          {isBusy ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Add to Featured
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-xs text-[#5C6C6E]">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} tours)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || isFetchingAll}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages || isFetchingAll}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Preview Modal */}
      {previewTour && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-tour-title"
          onClick={() => setPreviewTour(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/10] w-full bg-[#EEF4F5]">
              {getTourImage(previewTour) ? (
                <img
                  src={getTourImage(previewTour)!}
                  alt={previewTour.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#8A9A9C]">
                  <Compass className="h-10 w-10 opacity-40" />
                </div>
              )}
              <button
                type="button"
                onClick={() => setPreviewTour(null)}
                aria-label="Close preview"
                className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-[#18282A] shadow hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#3297A3]">
                  {getTourCategory(previewTour)}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    previewTour.status === "PUBLISHED"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {previewTour.status}
                </span>
              </div>

              <h3
                id="preview-tour-title"
                className="text-lg font-bold text-[#18282A]"
              >
                {previewTour.name}
              </h3>

              {previewTour.description && (
                <p className="line-clamp-3 text-sm text-[#5C6C6E]">
                  {previewTour.description}
                </p>
              )}

              <div className="flex items-center justify-between border-t border-[#EEF2F3] pt-3 text-sm">
                <div>
                  <span className="text-xs text-[#8A9A9C]">
                    {getTourDuration(previewTour) || "Price"}
                  </span>
                  <p className="font-semibold text-[#18282A]">
                    {formatPrice(previewTour)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {previewTour.status === "PUBLISHED" && (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={`/tours/${previewTour.slug || previewTour.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                        Open Tour Page
                      </Link>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setPreviewTour(null)}
                    className="bg-[#3297A3] text-white hover:bg-[#2B8691]"
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
