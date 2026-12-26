import { baseApi } from "@/lib/api/base-api";
import { resolveTourPricing, deriveJetskiDisplayPrice } from "@/lib/pricing";
import {
  GetServicesParams,
  ServicesApiResponse,
  TourFilterParams,
  ToursResponse,
} from "../types/tour";
import {
  mockTourDataProvider,
  filterAndSortToursLocally,
} from "../services/tour-data-provider";
import type {
  ServiceRecord,
  ServicePricingRecord,
  ServiceAvailabilityRecord,
} from "../types/tour";

export { filterAndSortToursLocally };

/**
 * Tours RTK Query API Slice
 *
 * Data Source:
 * Uses the backend GET /services endpoint (public, no auth required).
 * The endpoint returns only PUBLISHED TOUR services.
 *
 * The queryFn maps backend `ServiceRecord[]` → frontend `Tour[]`
 * so that presentation components (`TourCard`, `TourGrid`, etc.)
 * continue to consume the same `useGetToursQuery` contract.
 *
 * For search, price range, and sorting that the backend does not
 * support, the results are filtered/sorted client-side over the
 * current page. This is a progressive enhancement; when the
 * backend adds those query params, this local filtering becomes
 * a no-op.
 */
export const toursApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTours: builder.query<
      ToursResponse,
      TourFilterParams | void
    >({
      queryFn: async (params, _api, _extraOptions, baseQuery) => {
        try {
          // Build backend query params
          const backendParams: GetServicesParams = {
            page: params?.page ?? 1,
            limit: params?.limit ?? 12,
          };

          if (params?.search && params.search.trim()) {
            backendParams.search = params.search.trim();
          }

          if (params?.destinations && params.destinations.length > 0) {
            backendParams.destinations = params.destinations.join(",");
          }

          const selectedCategories = new Set<string>();
          if (params?.tourTypes && params.tourTypes.length > 0) {
            for (const c of params.tourTypes) {
              if (c && c.trim() && c !== "all") selectedCategories.add(c.trim());
            }
          }
          if (params?.category && params.category.trim() && params.category !== "all") {
            selectedCategories.add(params.category.trim());
          }
          if (selectedCategories.size > 0) {
            backendParams.categories = Array.from(selectedCategories).join(",");
          }

          if (params?.minPrice !== undefined && params.minPrice > 0) {
            backendParams.minPrice = params.minPrice;
          }

          if (params?.maxPrice !== undefined && params.maxPrice > 0) {
            backendParams.maxPrice = params.maxPrice;
          }

          if (params?.sortBy) {
            backendParams.sortBy = params.sortBy;
          }

          if (params?.isFeatured !== undefined) {
            backendParams.isFeatured = params.isFeatured;
          }

          // Execute the HTTP request
          const response = await baseQuery({
            url: "/services",
            method: "GET",
            params: backendParams,
          });

          if (response.error) {
            return { error: response.error };
          }

          const apiResponse = response.data as unknown as ServicesApiResponse;
          const items = apiResponse.data?.items ?? [];
          const pagination = apiResponse.data?.pagination;
          const totalPublishedCount = apiResponse.data?.totalPublishedCount;
          const destinationFacets = apiResponse.data?.destinations;
          const categoryFacets = apiResponse.data?.categories;
          const priceRange = apiResponse.data?.priceRange;

          // Map backend ServiceRecord[] → frontend Tour[]
          const mappedTours = items.map(mapServiceToTour);

          // Apply client-side sort if needed as fallback
          let filteredTours = mappedTours;
          if (params?.sortBy) {
            switch (params.sortBy) {
              case "price-asc":
                filteredTours = [...filteredTours].sort(
                  (a, b) =>
                    (a.price.hasPrice === false ? Number.MAX_SAFE_INTEGER : a.price.amount) -
                    (b.price.hasPrice === false ? Number.MAX_SAFE_INTEGER : b.price.amount)
                );
                break;
              case "price-desc":
                filteredTours = [...filteredTours].sort(
                  (a, b) =>
                    (b.price.hasPrice === false ? Number.MAX_SAFE_INTEGER : b.price.amount) -
                    (a.price.hasPrice === false ? Number.MAX_SAFE_INTEGER : a.price.amount)
                );
                break;
              case "highest-rated":
                filteredTours = [...filteredTours].sort(
                  (a, b) =>
                    (b.reviews?.rating ?? 0) - (a.reviews?.rating ?? 0)
                );
                break;
              case "duration":
                filteredTours = [...filteredTours].sort((a, b) =>
                  a.duration.localeCompare(b.duration)
                );
                break;
              case "most-popular":
              default:
                filteredTours = [...filteredTours].sort((a, b) => {
                  const countDiff =
                    (b.reviews?.reviewCount ?? 0) -
                    (a.reviews?.reviewCount ?? 0);
                  if (countDiff !== 0) return countDiff;
                  const ratingDiff =
                    (b.reviews?.rating ?? 0) - (a.reviews?.rating ?? 0);
                  if (ratingDiff !== 0) return ratingDiff;
                  return a.title.localeCompare(b.title);
                });
                break;
            }
          }

          const total = pagination?.total ?? filteredTours.length;
          const totalPages = pagination?.totalPages ?? Math.max(1, Math.ceil(total / (params?.limit ?? 12)));

          return {
            data: {
              data: filteredTours,
              total,
              page: pagination?.page ?? params?.page ?? 1,
              limit: pagination?.limit ?? params?.limit ?? 12,
              totalPages,
              totalPublishedCount: totalPublishedCount ?? total,
              destinationFacets,
              categoryFacets,
              priceRange,
            },
          };
        } catch (error) {
          return {
            error: {
              status: "CUSTOM_ERROR",
              error:
                error instanceof Error
                  ? error.message
                  : "Failed to load tours",
            },
          };
        }
      },
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({ type: "Tour" as const, id })),
              { type: "Tour", id: "LIST" },
            ]
          : [{ type: "Tour", id: "LIST" }],
    }),

    /**
     * Fetch a single published tour by its backend UUID.
     * Uses GET /services/:serviceId (public, no auth required).
     * Returns 404 if the tour doesn't exist or is unpublished.
     */
    getTourById: builder.query<
      import("../types/tour").Tour,
      string
    >({
      queryFn: async (id, _api, _extraOptions, baseQuery) => {
        const response = await baseQuery({
          url: `/services/${id}`,
          method: "GET",
        });

        if (response.error) {
          // Map backend 404 to a consistent error the UI can handle
          if (
            "status" in response.error &&
            (response.error as { status?: number }).status === 404
          ) {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "Tour not found",
              },
            };
          }
          return { error: response.error };
        }

        const apiResponse = response.data as unknown as import("../types/tour").ServiceDetailApiResponse;
        const detail = apiResponse.data;

        if (!detail) {
          return {
            error: {
              status: "CUSTOM_ERROR",
              error: "Tour not found",
            },
          };
        }

        return { data: mapServiceToTour(detail) };
      },
      providesTags: (result) =>
        result
          ? [
              { type: "Tour" as const, id: result.id },
              { type: "Tour" as const, id: "LIST" },
            ]
          : [{ type: "Tour" as const, id: "LIST" }],
    }),
  }),
});

/**
 * Maps a backend ServiceRecord to the frontend Tour type.
 * Handles missing optional fields gracefully.
 */
export function mapServiceToTour(
  record: import("../types/tour").ServiceRecord &
    Partial<import("../types/tour").ServiceDetail>
): import("../types/tour").Tour {
  const metadata = record.metadata || {};

  // Extract destination info from metadata (never fabricate a default)
  const destination =
    (metadata.destination as string) ||
    (metadata.destinationCategory as string) ||
    "";
  const destinationCategory =
    (metadata.destinationCategory as string) ||
    (metadata.destination as string) ||
    "";

  // Extract tour type from metadata
  const tourType =
    (metadata.tourType as string) ||
    (metadata.type as string) ||
    "";

  // Extract duration from metadata (never fabricate "Full Day")
  const duration =
    (metadata.duration as string) ||
    (metadata.durationCategory as string) ||
    "";
  const durationCategory =
    (metadata.durationCategory as string) ||
    (metadata.duration as string) ||
    "";

  // Extract category from metadata (never fabricate a default when unassigned)
  const categoryId =
    (typeof metadata.categoryId === "string" && metadata.categoryId.trim()) ||
    (typeof metadata.category === "string" && metadata.category.trim()) ||
    "";
  const categoryName =
    (typeof metadata.categoryName === "string" && metadata.categoryName.trim()) ||
    (typeof metadata.category === "string" && metadata.category.trim()) ||
    undefined;

  // Extract location from metadata
  const locationMeta = metadata.location as
    | { city?: string; country?: string; departurePoint?: string }
    | undefined;
  const location =
    locationMeta?.city || locationMeta?.country
      ? {
          city: locationMeta.city || "Phuket",
          country: locationMeta.country || "Thailand",
          departurePoint: locationMeta.departurePoint || undefined,
        }
      : undefined;

  // Extract images from metadata
  const images: string[] =
    (metadata.images as string[]) ||
    (metadata.image as string ? [metadata.image as string] : []) ||
    (metadata.featuredImage
      ? [metadata.featuredImage as string]
      : []);
  const featuredImage =
    (metadata.featuredImage as string) ||
    (metadata.images as string[] | undefined)?.[0] ||
    (metadata.image as string) ||
    undefined;

  // ── Price resolution ──────────────────────────────────────────────────
  // The detail endpoint (GET /services/:id) returns a `pricing` array.
  // The listing endpoint (GET /services) returns a `pricingSummary` object.
  // Prefer the full pricing array when available (detail endpoint),
  // fall back to pricingSummary (listing endpoint).
  const pricingRecord =
    (record as import("../types/tour").ServiceDetail).pricing?.[0];
  const pricingSource = pricingRecord ?? record.pricingSummary;
  const detailPackages = (record as import("../types/tour").ServiceDetail).packages;
  const rawModelWeights =
    metadata.jetskiModelWeights && typeof metadata.jetskiModelWeights === "object"
      ? (metadata.jetskiModelWeights as Record<string, unknown>)
      : undefined;
  const mappedPackages = Array.isArray(detailPackages)
    ? detailPackages.map((pkg) => {
        const rawWeight =
          pkg.maxWeightKg !== undefined && pkg.maxWeightKg !== null
            ? Number(pkg.maxWeightKg)
            : rawModelWeights && pkg.id && rawModelWeights[pkg.id] !== undefined
              ? Number(rawModelWeights[pkg.id])
              : NaN;
        return Number.isFinite(rawWeight) && rawWeight > 0
          ? { ...pkg, maxWeightKg: rawWeight }
          : pkg;
      })
    : detailPackages;
  const isJetskiService =
    String(metadata.editorType || "").toUpperCase() === "JETSKI";

  const resolvedPricing = pricingSource
    ? resolveTourPricing(pricingSource.basePrice, pricingSource.discountedPrice)
    : null;

  let price: import("../types/tour").Tour["price"];
  if (isJetskiService && Array.isArray(detailPackages)) {
    const derivedJetskiPrice = deriveJetskiDisplayPrice(detailPackages);
    const derivedCurrency =
      detailPackages.find((p) => p.isActive !== false && p.currency)?.currency ||
      pricingSource?.currency ||
      "THB";
    price =
      derivedJetskiPrice !== null
        ? {
            amount: derivedJetskiPrice,
            currency: derivedCurrency,
            hasPrice: true,
          }
        : { amount: 0, currency: derivedCurrency, hasPrice: false };
  } else {
    price =
      pricingSource && resolvedPricing
        ? {
            amount: resolvedPricing.effectivePrice,
            currency: pricingSource.currency || "USD",
            originalAmount: resolvedPricing.originalPrice,
            discountPercentage: resolvedPricing.discountPercentage,
            hasPrice: true,
          }
        : { amount: 0, currency: "USD", hasPrice: false };
  }

  // Extract pricing tiers from metadata (child/infant/adult rates)
  const pricingTiers = (metadata.pricingTiers as
    | import("../types/tour").TourPricingTier[]
    | undefined) || undefined;

  // Extract schedule details from metadata
  const scheduleDetails = (metadata.scheduleDetails as
    | import("../types/tour").TourScheduleDetails
    | undefined) || undefined;

  // Extract reviews from metadata
  const reviews =
    metadata.rating !== undefined || metadata.reviewCount !== undefined
      ? {
          rating: (metadata.rating as number) || 0,
          reviewCount: (metadata.reviewCount as number) || 0,
        }
      : undefined;

  // Extract badge from metadata
  const badge = metadata.badge as
    | "Popular"
    | "Bestseller"
    | "New"
    | undefined;
  const badgeVariant = metadata.badgeVariant as
    | "popular"
    | "bestseller"
    | "new"
    | undefined;

  // Prefer persisted backend slug; leave empty if not yet assigned so links fall back safely to UUID
  const slug =
    (typeof record.slug === "string" && record.slug.trim()) ||
    (typeof metadata.slug === "string" && metadata.slug.trim()) ||
    "";

  return {
    id: record.id,
    slug,
    title: record.name,
    subtitle: metadata.subtitle as string | undefined,
    description: record.description || "",
    categoryId,
    categoryName,
    images,
    featuredImage,
    duration,
    durationCategory: durationCategory as
      | "half-day"
      | "full-day"
      | "multi-day",
    destination,
    destinationCategory,
    tourType,
    pricingType: (record as any).pricingType,
    packages: mappedPackages,
    timeSlots: (record as import("../types/tour").ServiceDetail).timeSlots,
    pickupZones: (record as import("../types/tour").ServiceDetail).pickupZones,
    groupSize: metadata.groupSize as string | undefined,
    languages: metadata.languages as string[] | undefined,
    badge,
    badgeVariant,
    isFeatured: record.isFeatured ?? (metadata.isFeatured as boolean | undefined),
    providerName: record.providerName || undefined,
    price,
    pricingTiers,
    availability: undefined,
    location,
    scheduleDetails,
    reviews,
    highlights: metadata.highlights as string[] | undefined,
    itinerary: metadata.itinerary as
      | import("../types/tour").TourItineraryItem[]
      | undefined,
    itineraryContent:
      typeof metadata.itineraryContent === "string"
        ? metadata.itineraryContent
        : undefined,
    included: metadata.included as string[] | undefined,
    excluded: metadata.excluded as string[] | undefined,
    editorType: (metadata.editorType as string | undefined) || undefined,
    operator: (metadata.operator as string | undefined) || undefined,
    metadata: record.metadata || null,
  };
}

export const { useGetToursQuery, useGetTourByIdQuery } = toursApi;
