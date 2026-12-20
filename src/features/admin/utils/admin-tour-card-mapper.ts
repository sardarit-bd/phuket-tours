import type { AdminServiceRecord } from "../types/admin";
import type {
  BuilderPackageType,
  CatamaranConfig,
  SireyProgramConfig,
} from "../types/product-builder";

export interface AdminTourAvailabilityDisplay {
  label: string;
  tone: "available" | "full";
}

export interface AdminTourCardMappedData {
  packageType: BuilderPackageType;
  location: string | null;
  provider: string | null;
  availability: AdminTourAvailabilityDisplay | null;
}

const KNOWN_PACKAGE_TYPES = new Set<BuilderPackageType>([
  "TOUR_PACKAGE",
  "AQUATHRILL",
  "JETSKI",
  "ATV",
  "BUGGY",
  "SIREY_ELEPHANTS",
  "CATAMARAN",
]);

/**
 * Resolves the authoritative BuilderPackageType from a service's metadata.
 */
export function resolveAdminPackageType(
  tour: AdminServiceRecord
): BuilderPackageType {
  const metadata = (tour.metadata ?? {}) as Record<string, unknown>;
  const raw =
    (typeof metadata.builderPackageType === "string" &&
      metadata.builderPackageType.toUpperCase()) ||
    (typeof metadata.packageType === "string" &&
      metadata.packageType.toUpperCase()) ||
    "";

  if (KNOWN_PACKAGE_TYPES.has(raw as BuilderPackageType)) {
    return raw as BuilderPackageType;
  }

  if (metadata.catamaranConfig && typeof metadata.catamaranConfig === "object") {
    return "CATAMARAN";
  }
  if (Array.isArray(metadata.sireyPrograms) && metadata.sireyPrograms.length > 0) {
    return "SIREY_ELEPHANTS";
  }

  return "TOUR_PACKAGE";
}

/**
 * Resolves Location strictly from each package type's authoritative builder fields.
 * Never hardcodes "Phuket" and never borrows pickup zones as destination.
 */
export function resolveAdminTourLocation(
  tour: AdminServiceRecord,
  packageType: BuilderPackageType
): string | null {
  const metadata = (tour.metadata ?? {}) as Record<string, unknown>;

  if (packageType === "CATAMARAN") {
    const cfg = metadata.catamaranConfig as CatamaranConfig | undefined;
    if (cfg) {
      const activeDestNames = Array.isArray(cfg.destinations)
        ? cfg.destinations
            .filter((d) => d && d.isActive !== false && typeof d.name === "string" && d.name.trim())
            .map((d) => d.name.trim())
        : [];
      if (activeDestNames.length > 0) {
        return activeDestNames.slice(0, 2).join(", ") +
          (activeDestNames.length > 2 ? ` +${activeDestNames.length - 2}` : "");
      }
      if (typeof cfg.departurePier === "string" && cfg.departurePier.trim()) {
        return cfg.departurePier.trim();
      }
    }
  }

  const direct =
    typeof metadata.destination === "string" ? metadata.destination.trim() : "";
  if (direct) return direct;

  const locationObj = metadata.location as { city?: unknown } | undefined;
  const city =
    typeof locationObj?.city === "string" ? locationObj.city.trim() : "";
  if (city) return city;

  const category =
    typeof metadata.destinationCategory === "string"
      ? metadata.destinationCategory.trim()
      : "";
  if (category) return category;

  return null;
}

function isValidProviderName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === "unassigned") return null;
  return trimmed;
}

/**
 * Resolves Provider from authoritative service/operator fields only.
 * Never fabricates a provider name from the package type.
 */
export function resolveAdminTourProvider(
  tour: AdminServiceRecord
): string | null {
  const direct = isValidProviderName(tour.providerName);
  if (direct) return direct;

  const nestedProvider = (
    tour as unknown as { provider?: { name?: unknown } }
  ).provider;
  const nestedName = isValidProviderName(nestedProvider?.name);
  if (nestedName) return nestedName;

  const metadata = (tour.metadata ?? {}) as Record<string, unknown>;
  const operator = isValidProviderName(metadata.operator);
  if (operator) return operator;

  return null;
}

/**
 * Resolves Availability from the authoritative mechanism for each package type:
 * - Backend-computed ServiceAvailability summary (dates & capacity)
 * - CATAMARAN: catamaranConfig.seasonPeriods / active programs
 * - SIREY_ELEPHANTS: sireyPrograms availability / scheduleDetails
 * - TOUR_PACKAGE, AQUATHRILL, JETSKI, ATV, BUGGY: scheduleDetails (daily/weekdays/programOperatingHours) & active timeSlots
 */
export function resolveAdminTourAvailability(
  tour: AdminServiceRecord,
  packageType: BuilderPackageType
): AdminTourAvailabilityDisplay | null {
  // 1. Authoritative backend-computed ServiceAvailability summary
  const summary = tour.availabilitySummary;
  if (summary) {
    const openDates = summary.availableDateCount ?? 0;
    const closedDates = summary.unavailableDateCount ?? 0;
    const hasCapacity =
      summary.totalCapacity !== null &&
      summary.totalCapacity !== undefined &&
      summary.totalCapacity > 0;
    const isExhausted =
      hasCapacity &&
      (summary.bookedCount ?? 0) >= (summary.totalCapacity as number);

    if (openDates > 0) {
      if (isExhausted) {
        return { label: "Fully booked", tone: "full" };
      }
      return {
        label: `${openDates} ${openDates === 1 ? "available date" : "available dates"}`,
        tone: "available",
      };
    }
    if (closedDates > 0 || isExhausted) {
      return { label: "Fully booked", tone: "full" };
    }
  }

  const metadata = (tour.metadata ?? {}) as Record<string, unknown>;

  // 2. CATAMARAN-specific availability (seasonPeriods & active charter programs)
  if (packageType === "CATAMARAN") {
    const cfg = metadata.catamaranConfig as CatamaranConfig | undefined;
    if (cfg) {
      const availableSeasons = Array.isArray(cfg.seasonPeriods)
        ? cfg.seasonPeriods.filter((s) => s && s.isAvailable !== false)
        : [];
      if (availableSeasons.length > 0) {
        return {
          label: `Available (${availableSeasons.length} ${availableSeasons.length === 1 ? "season" : "seasons"})`,
          tone: "available",
        };
      }
      const activePrograms = Array.isArray(cfg.programs)
        ? cfg.programs.filter((p) => p && p.isActive !== false)
        : [];
      if (activePrograms.length > 0) {
        return {
          label: `Available (${activePrograms.length} ${activePrograms.length === 1 ? "program" : "programs"})`,
          tone: "available",
        };
      }
    }
  }

  // 3. SIREY_ELEPHANTS-specific program availability
  if (packageType === "SIREY_ELEPHANTS") {
    const programs = Array.isArray(metadata.sireyPrograms)
      ? (metadata.sireyPrograms as SireyProgramConfig[])
      : [];
    const configuredAvail = programs.find(
      (p) => typeof p?.availability === "string" && p.availability.trim().length > 0
    );
    if (configuredAvail) {
      return { label: configuredAvail.availability.trim(), tone: "available" };
    }
  }

  // 4. Shared Builder scheduleDetails (daily, weekdays, or program operating hours)
  const sched = metadata.scheduleDetails as
    | {
        isDaily?: boolean;
        daysOfWeek?: number[];
        programOperatingHours?: Array<{ operatingHours?: string }>;
      }
    | undefined;
  if (sched) {
    if (
      sched.isDaily ||
      (Array.isArray(sched.daysOfWeek) && sched.daysOfWeek.length === 7)
    ) {
      return { label: "Available daily", tone: "available" };
    }
    if (Array.isArray(sched.daysOfWeek) && sched.daysOfWeek.length > 0) {
      return {
        label: `Available (${sched.daysOfWeek.length} days/wk)`,
        tone: "available",
      };
    }
    if (
      Array.isArray(sched.programOperatingHours) &&
      sched.programOperatingHours.length > 0
    ) {
      return { label: "Available", tone: "available" };
    }
  }

  // 5. Active departure timeSlots if returned on the record
  const timeSlots = (
    tour as unknown as { timeSlots?: Array<{ isActive?: boolean }> }
  ).timeSlots;
  if (
    Array.isArray(timeSlots) &&
    timeSlots.some((slot) => slot && slot.isActive !== false)
  ) {
    const activeCount = timeSlots.filter(
      (slot) => slot && slot.isActive !== false
    ).length;
    return {
      label: `${activeCount} departure ${activeCount === 1 ? "session" : "sessions"}`,
      tone: "available",
    };
  }

  return null;
}

/**
 * Centralized package-type-aware mapper for Admin/Staff Tour Cards.
 */
export function mapAdminTourCardData(
  tour: AdminServiceRecord
): AdminTourCardMappedData {
  const packageType = resolveAdminPackageType(tour);
  return {
    packageType,
    location: resolveAdminTourLocation(tour, packageType),
    provider: resolveAdminTourProvider(tour),
    availability: resolveAdminTourAvailability(tour, packageType),
  };
}
