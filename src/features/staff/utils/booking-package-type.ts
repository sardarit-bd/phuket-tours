export type BookingPackageType =
  | "TOUR_PACKAGE"
  | "AQUATHRILL"
  | "JETSKI"
  | "ATV"
  | "BUGGY"
  | "SIREY_ELEPHANTS"
  | "CATAMARAN";

export interface BookingPackageTypeInput {
  service?: {
    name?: string | null;
    providerName?: string | null;
    metadata?: Record<string, unknown> | null;
  } | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Resolves one of the 6 supported package types strictly from authoritative
 * `service.metadata.editorType` (and booking snapshot metadata) first,
 * falling back to verified operator/provider identifiers only for legacy records.
 */
export function resolveBookingPackageType(
  booking?: BookingPackageTypeInput | null
): BookingPackageType {
  const svcMeta = (booking?.service?.metadata || {}) as Record<string, unknown>;
  const bkgMeta = (booking?.metadata || {}) as Record<string, unknown>;
  const editorType = String(svcMeta.editorType || "").trim().toUpperCase();

  if (editorType === "AQUATHRILL" || bkgMeta.aquaThrillSnapshot) return "AQUATHRILL";
  if (editorType === "ATV" || bkgMeta.atvPricingSnapshot) return "ATV";
  if (editorType === "BUGGY" || bkgMeta.buggyPricingSnapshot) return "BUGGY";
  if (editorType === "SIREY_ELEPHANTS" || bkgMeta.sireyElephantsSnapshot) return "SIREY_ELEPHANTS";
  if (editorType === "CATAMARAN" || bkgMeta.catamaranPricingSnapshot) return "CATAMARAN";
  if (editorType === "JETSKI") return "JETSKI";
  if (editorType === "TOUR_PACKAGE" || editorType === "STANDARD" || bkgMeta.tourPackageSnapshot) {
    return "TOUR_PACKAGE";
  }

  // Legacy fallback using operator/provider metadata (never title alone)
  const operator = String(svcMeta.operator || booking?.service?.providerName || "").toUpperCase();
  if (operator.includes("AQUATHRILL")) return "AQUATHRILL";
  if (operator.includes("SUNRISE") || operator.includes("JETSKI")) return "JETSKI";
  if (operator.includes("SIREY") || operator.includes("ELEPHANT")) return "SIREY_ELEPHANTS";

  return "TOUR_PACKAGE";
}

export const BOOKING_PACKAGE_TYPE_LABELS: Record<BookingPackageType, string> = {
  TOUR_PACKAGE: "Tour Package",
  AQUATHRILL: "AquaThrill",
  JETSKI: "Jetski Package",
  ATV: "ATV Package",
  BUGGY: "Buggy Package",
  SIREY_ELEPHANTS: "Sirey Elephants Package",
  CATAMARAN: "Catamaran Package",
};
