/**
 * Canonical Tour Type definitions for consistent conditional rendering across:
 * - Admin Product Builder (all steps)
 * - Public Tour Details Page
 * - Tour Overview & Fact Cards
 * - Booking Summary Card
 * - Checkout Page
 */
export type CanonicalTourType =
  | "GENERAL"
  | "JETSKI"
  | "SANCTUARY"
  | "AQUATHRILL"
  | "ATV"
  | "BUGGY"
  | "CATAMARAN";

export interface TourTypeInput {
  editorType?: string | null;
  providerName?: string | null;
  categoryName?: string | null;
  tourType?: string | null;
  pricingType?: string | null;
  packages?: unknown[] | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Resolves a tour's canonical type without relying on fragile string matching.
 * Priority:
 * 1. Explicit `editorType` (from top-level or metadata)
 * 2. Provider / operator identifier for historical records
 * 3. Package-based charter legacy fallback (when pricingType === "PER_PACKAGE")
 * 4. Default to "GENERAL"
 */
export function resolveCanonicalTourType(tour?: TourTypeInput | null): CanonicalTourType {
  if (!tour) return "GENERAL";

  const meta = (tour.metadata || {}) as Record<string, unknown>;
  const rawType = String(tour.editorType || meta.editorType || "").trim().toUpperCase();

  if (rawType === "JETSKI") return "JETSKI";
  if (rawType === "SIREY_ELEPHANTS" || rawType === "SANCTUARY") return "SANCTUARY";
  if (rawType === "AQUATHRILL") return "AQUATHRILL";
  if (rawType === "ATV") return "ATV";
  if (rawType === "BUGGY") return "BUGGY";
  if (rawType === "CATAMARAN") return "CATAMARAN";
  if (rawType === "TOUR_PACKAGE" || rawType === "STANDARD" || rawType === "GENERAL") return "GENERAL";

  // Legacy fallback via operator/provider (never title alone)
  const operator = String(meta.operator || tour.providerName || "").trim().toUpperCase();
  if (operator.includes("AQUATHRILL")) return "AQUATHRILL";
  if (operator.includes("SUNRISE") || operator.includes("JETSKI")) return "JETSKI";
  if (operator.includes("SIREY") || operator.includes("ELEPHANT")) return "SANCTUARY";

  // Legacy fallback for Jet Ski or Package tours where editorType wasn't explicitly set
  const category = String(tour.categoryName || "").trim().toUpperCase();
  if (category.includes("JET SKI") || category.includes("JETSKI")) return "JETSKI";

  if (tour.pricingType === "PER_PACKAGE" && Array.isArray(tour.packages) && tour.packages.length > 0) {
    return "AQUATHRILL";
  }

  return "GENERAL";
}
