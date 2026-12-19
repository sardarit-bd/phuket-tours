"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/container";
import {
  TourSearchBar,
  TourCategoryTabs,
  TourFiltersSidebar,
  TourMobileFilterDrawer,
  TourResultsHeader,
  TourGrid,
  TourPagination,
} from "./index";
import { TourHero } from "./tour-hero";
import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useTourFilters } from "../hooks/use-tour-filters";
import { useGetToursQuery } from "../api/tours-api";
import { FilterGroup, FilterOption } from "../types/tour";

/**
 * Derives destination filter options from the backend facets or loaded tour data.
 * Returns a FilterGroup with destination options and their counts.
 */
function useDestinationFilterGroup(
  tours: import("../types/tour").Tour[],
  facets?: FilterOption[]
): FilterGroup | null {
  return React.useMemo(() => {
    if (facets && facets.length > 0) {
      return {
        id: "destination",
        title: "Destination",
        options: facets,
      };
    }

    if (tours.length === 0) return null;

    const destCounts: Record<string, { count: number; label: string }> = {};
    tours.forEach((tour) => {
      const key = tour.destinationCategory;
      if (!key || !tour.destination) return;
      if (!destCounts[key]) {
        destCounts[key] = { count: 0, label: tour.destination };
      }
      destCounts[key].count += 1;
    });

    const options = Object.entries(destCounts)
      .sort((a, b) => b[1].count - a[1].count)
      .map(([id, info]) => ({
        id,
        label: info.label,
        count: info.count,
      }));

    if (options.length === 0) return null;

    return {
      id: "destination",
      title: "Destination",
      options,
    };
  }, [tours, facets]);
}

/**
 * Derives category filter options from authoritative backend facets, or falls back
 * to loaded tour data only when backend facet data is genuinely unavailable (`undefined`).
 * Never fabricates categories when `facets` is explicitly `[]`.
 */
export function deriveCategoryFilterGroup(
  tours: import("../types/tour").Tour[],
  facets?: FilterOption[]
): FilterGroup | null {
  if (facets !== undefined) {
    const nonEmpty = facets.filter(
      (f) => f && typeof f.id === "string" && f.id.trim() !== "" && f.count > 0
    );
    if (nonEmpty.length === 0) return null;
    return {
      id: "category",
      title: "Categories",
      options: nonEmpty,
    };
  }

  if (tours.length === 0) return null;

  const catCounts: Record<string, { count: number; label: string }> = {};
  tours.forEach((tour) => {
    const key = (tour.tourType || tour.categoryId || "").trim();
    if (!key || key.toLowerCase() === "all") return;
    const label =
      tour.categoryName?.trim() ||
      key
        .split("-")
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    if (!catCounts[key]) {
      catCounts[key] = { count: 0, label };
    }
    catCounts[key].count += 1;
  });

  const options = Object.entries(catCounts)
    .sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label))
    .map(([id, info]) => ({
      id,
      label: info.label,
      count: info.count,
    }));

  if (options.length === 0) return null;

  return {
    id: "category",
    title: "Categories",
    options,
  };
}

function useCategoryFilterGroup(
  tours: import("../types/tour").Tour[],
  facets?: FilterOption[]
): FilterGroup | null {
  return React.useMemo(() => deriveCategoryFilterGroup(tours, facets), [tours, facets]);
}

/**
 * Derives the maximum price from the backend priceRange or loaded tour data
 * so the price slider can adapt to real prices.
 */
function useMaxPriceFromData(
  tours: import("../types/tour").Tour[],
  priceRange?: { min: number; max: number }
): number {
  return React.useMemo(() => {
    if (priceRange?.max && priceRange.max > 0) {
      return Math.ceil(priceRange.max / 50) * 50;
    }
    if (tours.length === 0) return 500; // fallback
    const maxPrice = Math.max(
      ...tours.map((t) => t.price.amount)
    );
    // Round up to nearest 50 for a clean slider
    return Math.ceil(maxPrice / 50) * 50;
  }, [tours, priceRange]);
}

export function ToursPageContent() {
  const searchParams = useSearchParams();
  const urlCategory = (searchParams?.get("category") || "").trim() || "all";

  const {
    filters,
    setSearch,
    setCategory,
    toggleDestination,
    toggleTourType,
    toggleDuration,
    setPriceRange,
    setSortBy,
    setPage,
    clearAllFilters,
    resetEverything,
    activeFilterCount,
    toggleFavorite,
    favorites,
  } = useTourFilters(urlCategory);

  React.useEffect(() => {
    setCategory(urlCategory);
  }, [urlCategory, setCategory]);

  // Query tours via RTK Query with the backend /services endpoint
  const { data, isLoading, isError, refetch } = useGetToursQuery({
    search: filters.search,
    category: filters.category,
    destinations: filters.destinations,
    tourTypes: filters.tourTypes,
    durations: filters.durations,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    sortBy: filters.sortBy,
    page: filters.page,
    limit: filters.limit,
  });

  const tours = data?.data ?? [];
  const total = data?.total ?? 0;
  const currentPage = data?.page ?? filters.page;
  const totalPages = data?.totalPages ?? 1;
  const limit = data?.limit ?? filters.limit;
  const totalPublishedCount = data?.totalPublishedCount ?? total;

  // Dynamic destination & category filter groups from backend facets or real data
  const destinationGroup = useDestinationFilterGroup(tours, data?.destinationFacets);
  const categoryGroup = useCategoryFilterGroup(tours, data?.categoryFacets);

  // Dynamic max price from backend price range or real data
  const dynamicMaxPrice = useMaxPriceFromData(tours, data?.priceRange);

  return (
    <>
      {/* Dynamic Hero Section */}
      <TourHero totalCount={totalPublishedCount} />

      <div className="py-8 sm:py-10 lg:py-12 bg-white">
        <Container className="max-w-[1320px] lg:px-0">
          <div className="flex flex-col lg:flex-row lg:items-start gap-8 xl:gap-10">
            {/* Desktop Left Sidebar: Filter Groups */}
            <div className="hidden lg:block w-[260px] xl:w-[280px] shrink-0 sticky top-24">
              <TourFiltersSidebar
                filters={filters}
                toggleDestination={toggleDestination}
                toggleTourType={toggleTourType}
                toggleDuration={toggleDuration}
                setPriceRange={setPriceRange}
                clearAllFilters={clearAllFilters}
                destinationGroup={destinationGroup}
                categoryGroup={categoryGroup}
                dynamicMaxPrice={dynamicMaxPrice}
              />
            </div>

            {/* Right Main Content Area */}
            <main
              id="tours-results-section"
              className="flex-1 min-w-0 space-y-5 sm:space-y-6"
            >
              {/* Search Bar with Debounce & Clear */}
              <TourSearchBar
                value={filters.search}
                onChange={setSearch}
              />

              {/* Tour Category Navigation */}
              <TourCategoryTabs
                selectedCategory={filters.category}
                onSelectCategory={setCategory}
              />

              {/* Results Count, Range & Sort Dropdown */}
              <TourResultsHeader
                count={total}
                page={currentPage}
                limit={limit}
                sortBy={filters.sortBy}
                onSortChange={setSortBy}
                mobileFilterSlot={
                  <TourMobileFilterDrawer
                    filters={filters}
                    activeFilterCount={activeFilterCount}
                    toggleDestination={toggleDestination}
                    toggleTourType={toggleTourType}
                    toggleDuration={toggleDuration}
                    setPriceRange={setPriceRange}
                    clearAllFilters={clearAllFilters}
                    totalFound={total}
                    destinationGroup={destinationGroup}
                    categoryGroup={categoryGroup}
                    dynamicMaxPrice={dynamicMaxPrice}
                  />
                }
              />

              {/* Error State */}
              {isError && (
                <ErrorAlert
                  className="p-6"
                  title="Unable to load tours"
                  description="We couldn't reach the tours directory. Please check your internet connection and try again."
                  action={
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => refetch()}
                      className="rounded-full bg-primary hover:bg-primary-dark text-white text-xs px-5 font-semibold"
                    >
                      Retry Loading
                    </Button>
                  }
                />
              )}

              {/* Tour Cards Grid (Renders only active paginated page: 12 cards) */}
              {!isError && (
                <TourGrid
                  tours={tours}
                  isLoading={isLoading}
                  onResetFilters={resetEverything}
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                />
              )}

              {/* Accessible Pagination Navigation */}
              {!isError && (
                <TourPagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              )}
            </main>
          </div>
        </Container>
      </div>
    </>
  );
}
