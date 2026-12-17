import {
  resolveBookingPackageType,
  type BookingPackageTypeInput,
} from "@/features/staff/utils/booking-package-type";
import type {
  AquaThrillEditorState,
  AtvDurationOptionItem,
  AtvEditorState,
  BuggyEditorState,
  JetSkiEditorState,
  SireyElephantsEditorState,
  CatamaranEditorState,
  StrictBookingPackageType,
  TourPackageEditorState,
} from "./types";

interface RawBookingLike extends BookingPackageTypeInput {
  packageId?: string | null;
  packageQuantity?: number | null;
  adults?: number | null;
  children?: number | null;
  infants?: number | null;
}

const KNOWN_EDITOR_TYPES = new Set([
  "TOUR_PACKAGE",
  "STANDARD",
  "AQUATHRILL",
  "JETSKI",
  "ATV",
  "BUGGY",
  "SIREY_ELEPHANTS",
  "CATAMARAN",
]);

/**
 * Resolves a booking's package type strictly. If an explicit `editorType` is present
 * and not one of the 6 supported types, returns `"UNKNOWN"` instead of silently
 * falling back to another package type's editor.
 */
export function resolveStrictBookingPackageType(
  input?: BookingPackageTypeInput | null
): StrictBookingPackageType {
  const svcMeta = (input?.service?.metadata || {}) as Record<string, unknown>;
  const rawEditorType = String(svcMeta.editorType || "").trim().toUpperCase();
  if (rawEditorType && !KNOWN_EDITOR_TYPES.has(rawEditorType)) {
    return "UNKNOWN";
  }
  return resolveBookingPackageType(input);
}

export function extractActiveAtvDurations(
  serviceMetadata?: Record<string, unknown> | null
): AtvDurationOptionItem[] {
  const raw = (
    serviceMetadata as {
      atvPricingConfig?: { durationOptions?: AtvDurationOptionItem[] };
    } | null | undefined
  )?.atvPricingConfig?.durationOptions;
  return Array.isArray(raw) ? raw.filter((o) => o.isActive) : [];
}

export function mapTourPackageBooking(booking?: RawBookingLike | null): TourPackageEditorState {
  const snap = ((booking?.metadata || {}) as Record<string, unknown>).tourPackageSnapshot as
    | {
        adults?: number;
        children?: number;
        infants?: number;
        languageGuideSelected?: boolean;
        isPrivateTransfer?: boolean;
      }
    | undefined;
  return {
    type: "TOUR_PACKAGE",
    adults: Math.max(1, Number(snap?.adults ?? booking?.adults ?? 1)),
    children: Math.max(0, Number(snap?.children ?? booking?.children ?? 0)),
    infants: Math.max(0, Number(snap?.infants ?? booking?.infants ?? 0)),
    includeLanguageGuide: Boolean(snap?.languageGuideSelected),
    isPrivateTransfer: Boolean(snap?.isPrivateTransfer),
  };
}

export function mapAquaThrillBooking(booking?: RawBookingLike | null): AquaThrillEditorState {
  const snap = ((booking?.metadata || {}) as Record<string, unknown>).aquaThrillSnapshot as
    | { boatOptionId?: string; passengers?: number }
    | undefined;
  return {
    type: "AQUATHRILL",
    packageId: String(snap?.boatOptionId ?? booking?.packageId ?? ""),
    passengers: Math.max(1, Number(snap?.passengers ?? booking?.adults ?? 1)),
  };
}

export function mapJetSkiBooking(booking?: RawBookingLike | null): JetSkiEditorState {
  const pkgId = String(booking?.packageId ?? "");
  const qty = Math.max(1, Number(booking?.packageQuantity ?? 1));
  const riders = Math.max(1, Number(booking?.adults ?? 1));
  return {
    type: "JETSKI",
    packageId: pkgId,
    packageQuantity: qty,
    riders,
    selectedModels: pkgId ? { [pkgId]: { quantity: qty, riders } } : {},
  };
}

export function mapAtvBooking(booking?: RawBookingLike | null): AtvEditorState {
  const snap = ((booking?.metadata || {}) as Record<string, unknown>).atvPricingSnapshot as
    | {
        durationOptionId?: string;
        riderQuantity?: number;
        driverQuantity?: number;
        atvQuantity?: number;
        passengerQuantity?: number;
        adultQuantity?: number;
        childQuantity?: number;
      }
    | undefined;
  return {
    type: "ATV",
    durationOptionId: String(snap?.durationOptionId ?? ""),
    riderQuantity: Math.max(
      1,
      Number(snap?.riderQuantity ?? snap?.driverQuantity ?? snap?.atvQuantity ?? booking?.packageQuantity ?? 1)
    ),
    passengerQuantity: Math.max(
      0,
      Number(snap?.passengerQuantity ?? snap?.adultQuantity ?? booking?.adults ?? 0)
    ),
    legacyChildQuantity: Math.max(0, Number(snap?.childQuantity ?? booking?.children ?? 0)),
  };
}

export function extractBuggyDurationOptions(
  serviceMetadata?: Record<string, unknown> | null
): AtvDurationOptionItem[] {
  const raw = (
    serviceMetadata as
      | { buggyPricingConfig?: { durationOptions?: AtvDurationOptionItem[] } }
      | null
      | undefined
  )?.buggyPricingConfig?.durationOptions;
  return Array.isArray(raw) ? raw.filter((o) => o && o.isActive) : [];
}

export function mapBuggyBooking(booking?: RawBookingLike | null): BuggyEditorState {
  const snap = ((booking?.metadata || {}) as Record<string, unknown>).buggyPricingSnapshot as
    | {
        durationOptionId?: string;
        buggyQuantity?: number;
        riderQuantity?: number;
        adultPassengerQuantity?: number;
        childPassengerQuantity?: number;
      }
    | undefined;
  return {
    type: "BUGGY",
    packageId: String(booking?.packageId ?? ""),
    durationOptionId: String(snap?.durationOptionId ?? ""),
    buggyQuantity: Math.max(1, Number(snap?.buggyQuantity ?? booking?.packageQuantity ?? 1)),
    riderQuantity: Math.max(0, Number(snap?.riderQuantity ?? 0)),
    adultPassengerQuantity: Math.max(0, Number(snap?.adultPassengerQuantity ?? booking?.adults ?? 0)),
    childPassengerQuantity: Math.max(0, Number(snap?.childPassengerQuantity ?? booking?.children ?? 0)),
  };
}

export function mapSireyElephantsBooking(booking?: RawBookingLike | null): SireyElephantsEditorState {
  const snap = ((booking?.metadata || {}) as Record<string, unknown>).sireyElephantsSnapshot as
    | {
        programId?: string;
        adultQuantity?: number;
        childQuantity?: number;
        infantQuantity?: number;
        photographySelected?: boolean;
      }
    | undefined;
  return {
    type: "SIREY_ELEPHANTS",
    packageId: String(snap?.programId ?? booking?.packageId ?? ""),
    adults: Math.max(1, Number(snap?.adultQuantity ?? booking?.adults ?? 1)),
    children: Math.max(0, Number(snap?.childQuantity ?? booking?.children ?? 0)),
    infants: Math.max(0, Number(snap?.infantQuantity ?? booking?.infants ?? 0)),
    includePhotography: Boolean(snap?.photographySelected),
  };
}

export function mapCatamaranBooking(booking?: RawBookingLike | null): CatamaranEditorState {
  const snap = ((booking?.metadata || {}) as Record<string, unknown>).catamaranPricingSnapshot as
    | {
        programId?: string;
        destinationId?: string | null;
        departureSchedule?: string | null;
        totalGuests?: number;
      }
    | undefined;
  return {
    type: "CATAMARAN",
    packageId: String(snap?.programId ?? booking?.packageId ?? ""),
    destinationId: snap?.destinationId ?? null,
    departureSchedule: snap?.departureSchedule ?? null,
    adults: Math.max(1, Number(booking?.adults ?? snap?.totalGuests ?? 1)),
    children: Math.max(0, Number(booking?.children ?? 0)),
    infants: Math.max(0, Number(booking?.infants ?? 0)),
  };
}
