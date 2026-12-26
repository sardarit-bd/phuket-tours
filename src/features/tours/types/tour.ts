export interface TourPrice {
  amount: number;
  currency: string;
  originalAmount?: number;
  discountPercentage?: number;
  perPersonLabel?: string;
  /**
   * Indicates whether the backend provided a concrete price.
   * When `false`, `amount` is 0 as a sentinel — display "Price unavailable".
   * When `true` and `amount === 0`, the tour is genuinely free.
   */
  hasPrice?: boolean;
}

export interface TourAvailability {
  dates?: string[];
  daysOfWeek?: number[]; // 0 = Sunday, 1 = Monday...
  isDaily?: boolean;
  nextAvailableDate?: string;
}

export interface TourLocation {
  city: string;
  country: string;
  departurePoint?: string;
}

export interface TourReviewSummary {
  rating: number; // e.g., 4.9
  reviewCount: number;
}

export interface TourItineraryItem {
  day?: number;
  time?: string;
  title: string;
  description: string;
}

/**
 * A pricing tier for a specific passenger type or package option.
 * Stored in metadata.pricingTiers by the admin form.
 */
export interface TourPricingTier {
  tierName: string;
  price: number;
  description?: string;
}

/**
 * Schedule details stored in metadata.scheduleDetails by the admin form.
 */
export interface TourScheduleDetails {
  isDaily?: boolean;
  daysOfWeek?: number[];
  timeSlots?: string[];
  operatingHours?: string;
}

export type TourBadgeType = "Popular" | "Bestseller" | "New";
export type TourBadgeVariant = "popular" | "bestseller" | "new";

export interface TourPackageItem {
  id: string;
  name: string;
  description?: string | null;
  durationMinutes: number;
  boatSize?: string | null;
  minPax: number;
  maxCapacity: number;
  maxWeightKg?: number | null;
  sellingPrice: number;
  currency: string;
  isActive: boolean;
  sortOrder: number;
  isCustom?: boolean;
  transferType?: "FREE" | "PAID" | "PRIVATE";
}

export interface TourTimeSlotItem {
  id: string;
  name: string;
  departureTime: string;
  capacity?: number | null;
  isActive: boolean;
  sortOrder: number;
}

export interface TourPickupZoneItem {
  id: string;
  zoneName: string;
  description?: string | null;
  morningPickupTime?: string | null;
  afternoonPickupTime?: string | null;
  hasPrivateTransfer?: boolean;
  privateTransferCharge?: number | null;
  morningPierArrival?: string | null;
  afternoonPierArrival?: string | null;
  surchargeAmount: number;
  surchargeUnit: "PER_BOOKING" | "PER_VEHICLE" | "PER_PERSON";
  currency: string;
  isActive: boolean;
  sortOrder: number;
  isCustom?: boolean;
  transferType?: "FREE" | "PAID" | "PRIVATE";
}

export interface Tour {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  images: string[];
  featuredImage?: string;
  duration: string; // e.g., "Full Day", "Half Day", "Evening"
  durationCategory: "half-day" | "full-day" | "multi-day";
  destination: string; // e.g., "Phi Phi Islands", "Similan Islands", "Phuket"
  destinationCategory: string; // e.g., "phuket", "phi-phi-islands", "similan-islands", "james-bond-island", "krabi"
  tourType: string; // e.g., "island-tours", "adventure", "water-activities", "cultural-sightseeing", "shows-entertainment"
  pricingType?: "PER_PERSON" | "PER_PACKAGE";
  packages?: TourPackageItem[];
  timeSlots?: TourTimeSlotItem[];
  pickupZones?: TourPickupZoneItem[];
  groupSize?: string;
  languages?: string[];
  badge?: TourBadgeType;
  badgeVariant?: TourBadgeVariant;
  isFeatured?: boolean;
  providerName?: string;
  price: TourPrice;
  pricingTiers?: TourPricingTier[];
  availability?: TourAvailability;
  location?: TourLocation;
  scheduleDetails?: TourScheduleDetails;
  reviews?: TourReviewSummary;
  highlights?: string[];
  itinerary?: TourItineraryItem[];
  itineraryContent?: string;
  included?: string[];
  excluded?: string[];
  editorType?: string;
  operator?: string;
  metadata?: Record<string, unknown> | null;
}

export type TourSortOption =
  | "most-popular"
  | "price-asc"
  | "price-desc"
  | "highest-rated"
  | "duration";

export interface TourFilterState {
  search: string;
  category: string;
  destinations: string[];
  tourTypes: string[];
  durations: string[];
  minPrice: number;
  maxPrice: number;
  sortBy: TourSortOption;
  page: number;
  limit: number;
}

export interface TourCategory {
  id: string;
  name: string;
  icon: string;
  count?: number;
}

export interface FilterOption {
  id: string;
  label: string;
  count: number;
}

export interface FilterGroup {
  id: string;
  title: string;
  options: FilterOption[];
}

export interface TourFilterParams {
  category?: string;
  search?: string;
  destinations?: string[];
  tourTypes?: string[];
  durations?: string[];
  minPrice?: number;
  maxPrice?: number;
  sortBy?: TourSortOption;
  isFeatured?: boolean;
  page?: number;
  limit?: number;
}

export interface ToursResponse {
  data: Tour[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalPublishedCount?: number;
  destinationFacets?: FilterOption[];
  categoryFacets?: FilterOption[];
  priceRange?: {
    min: number;
    max: number;
  };
}

/**
 * Backend response shape from GET /services (public).
 * The backend wraps data in a standard envelope: { success, message, data }
 * where data contains { items, pagination, totalPublishedCount, destinations, priceRange }.
 */
export interface ServicePricingSummary {
  currency: string;
  basePrice: number;
  discountedPrice: number | null;
  taxRate: number;
  validFrom: string | null;
  validTo: string | null;
}

export interface ServiceAvailabilitySummary {
  availableDateCount: number;
  unavailableDateCount: number;
  totalCapacity: number | null;
  bookedCount: number;
}

export interface ServiceRecord {
  id: string;
  name: string;
  slug?: string | null;
  description: string | null;
  type: "HOTEL" | "PACKAGE" | "TOUR";
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
  isFeatured?: boolean;
  pricingType?: "PER_PERSON" | "PER_PACKAGE";
  providerName: string | null;
  providerId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  pricingSummary?: ServicePricingSummary | null;
  availabilitySummary?: ServiceAvailabilitySummary | null;
  packages?: TourPackageItem[];
  relevanceScore?: number;
}

export interface ServicePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DestinationFacetItem {
  id: string;
  label: string;
  count: number;
}

export interface ServicePriceRangeResponse {
  min: number;
  max: number;
}

export interface ServicesApiResponse {
  success: boolean;
  message?: string;
  data: {
    items: ServiceRecord[];
    pagination: ServicePagination;
    totalPublishedCount?: number;
    destinations?: DestinationFacetItem[];
    categories?: DestinationFacetItem[];
    priceRange?: ServicePriceRangeResponse;
  };
}

/**
 * Parameters for the public services query.
 * Maps to the backend GET /services query params.
 */
export interface GetServicesParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  categories?: string;
  destination?: string;
  destinations?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  isFeatured?: boolean;
}

/**
 * Full pricing record from GET /services/:id (public details endpoint).
 */
export interface ServicePricingRecord {
  id: string;
  serviceId: string;
  currency: string;
  basePrice: number;
  discountedPrice: number | null;
  taxRate: number;
  validFrom: string | null;
  validTo: string | null;
}

/**
 * Full availability record from GET /services/:id (public details endpoint).
 */
export interface ServiceAvailabilityRecord {
  id: string;
  serviceId: string;
  date: string;
  isAvailable: boolean;
  capacity: number | null;
  bookedCount: number;
}

/**
 * Full media record from GET /services/:id.
 */
export interface ServiceMediaRecord {
  id: string;
  secureUrl: string;
  resourceType?: string;
  format?: string;
}

/**
 * Backend response shape from GET /services/:serviceId (public details).
 * Extends ServiceRecord with full pricing, availability, and media arrays.
 */
export interface ServiceDetail extends ServiceRecord {
  availability: ServiceAvailabilityRecord[];
  pricing: ServicePricingRecord[];
  packages?: TourPackageItem[];
  timeSlots?: TourTimeSlotItem[];
  pickupZones?: TourPickupZoneItem[];
  media?: ServiceMediaRecord[];
}

/**
 * Response envelope for GET /services/:id.
 */
export interface ServiceDetailApiResponse {
  success: boolean;
  message?: string;
  data: ServiceDetail;
}
