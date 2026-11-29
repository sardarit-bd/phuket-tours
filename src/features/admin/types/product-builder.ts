export type DraftRevisionStatus = "ACTIVE" | "APPLIED" | "DISCARDED";

export type BuilderPackageType = "JETSKI" | "ATV" | "BUGGY";

export interface AtvPricingConfig {
  atvCharterPrice: number;
  adultPrice: number;
  childPrice: number;
}

export interface BuggyPricingConfig {
  riderPrice: number;
  adultPassengerPrice: number;
  childPassengerPrice: number;
}

export interface AtvPickupSessionItem {
  area: string;
  firstPickup: string;
  secondPickup: string;
  thirdPickup: string;
}

export type AtvTransferChargeType =
  | "INCLUDED"
  | "FIXED_AMOUNT"
  | "PER_VAN"
  | "PRICE_RANGE";

export interface AtvTransferZoneGroup {
  id?: string;
  label: string;
  areas: string[];
  chargeLabel: string;
  chargeAmount?: number | null;
  chargeMin?: number | null;
  chargeMax?: number | null;
  chargeUnit: AtvTransferChargeType | "PER_PERSON";
}

export interface AtvPickupScheduleConfig {
  sessions: AtvPickupSessionItem[];
  transferGroups: AtvTransferZoneGroup[];
}

export interface BuilderOptionItem {
  id?: string;
  name: string;
  description?: string | null;
  boatSize?: string | null;
  durationMinutes: number;
  minPax: number;
  maxCapacity: number;
  sellingPrice: number;
  netPrice?: number | null;
  currency: string;
  isActive: boolean;
  sortOrder: number;
}

export interface BuilderPricingData {
  currency: string;
  basePrice: number;
  discountedPrice?: number | null;
  taxRate: number;
}

export interface BuilderPickupAssignment {
  pickupZoneId: string;
  morningPickupTimeOverride?: string | null;
  afternoonPickupTimeOverride?: string | null;
  surchargeOverride?: number | null;
  privateTransferChargeOverride?: number | null;
  isActive: boolean;
  sortOrder: number;
}

export interface BuilderItineraryStop {
  id?: string;
  day?: number | null;
  time?: string;
  title: string;
  description: string;
}

export interface BuilderTimeSlotItem {
  id?: string;
  name: string;
  departureTime: string;
  capacity?: number | null;
  isActive: boolean;
  sortOrder: number;
}

export interface BuilderScheduleDetails {
  isDaily: boolean;
  daysOfWeek: number[];
  operatingHours?: string;
}

export interface BuilderAvailabilityDate {
  date: string;
  isAvailable: boolean;
  capacity?: number | null;
}

export interface BuilderDraftData {
  // Step 1: Basic Information (strictly Package Name + Description)
  name: string;
  description: string;

  // Step 2: Itinerary (Service.metadata.itineraryContent — rich text; legacy metadata.itinerary preserved)
  itineraryContent: string;
  itinerary: BuilderItineraryStop[];
  importantInfo: string[];

  // Step 3: Jet Ski Models (ServicePackage[])
  packages: BuilderOptionItem[];

  // Step 4: Pricing (ServicePricing + optional ATV/Buggy pricing config)
  pricing: BuilderPricingData;
  atvPricingConfig?: AtvPricingConfig;
  buggyPricingConfig?: BuggyPricingConfig;

  // Step 5: Pickup (ServicePickupZoneAssignment[] + optional ATV/Buggy pickup schedule & transfer charges)
  pickupAssignments: BuilderPickupAssignment[];
  atvPickupSchedule?: AtvPickupScheduleConfig;
  buggyPickupSchedule?: AtvPickupScheduleConfig;

  // Step 6: Photos & Gallery (Service.metadata)
  featuredImage?: string | null;
  images: string[];
  imageAlts: Record<string, string>;

  // Step 7: Availability (ServiceTimeSlot[], ServiceAvailability[], metadata.scheduleDetails)
  timeSlots: BuilderTimeSlotItem[];
  scheduleDetails: BuilderScheduleDetails;
  availability: BuilderAvailabilityDate[];

  // Preserved backend metadata & legacy fields (never wiped on save)
  metadata?: Record<string, unknown>;
}

export interface ServiceDraftRevision {
  id: string;
  serviceId: string;
  draftData: BuilderDraftData;
  version: number;
  baseServiceVersion: number;
  status: DraftRevisionStatus;
  createdById?: string | null;
  updatedById?: string | null;
  createdAt: string;
  updatedAt: string;
  appliedAt?: string | null;
  discardedAt?: string | null;
}

export interface SaveServiceRevisionInput {
  serviceId: string;
  revisionId: string;
  draftData: BuilderDraftData;
  expectedVersion: number;
}

export interface PublishServiceRevisionInput {
  serviceId: string;
  revisionId: string;
  expectedVersion?: number;
  expectedServiceVersion?: number;
}

export interface DiscardServiceRevisionInput {
  serviceId: string;
  revisionId: string;
}

export interface GlobalPickupZone {
  id: string;
  zoneName: string;
  areaName?: string | null;
  morningPickupTime?: string | null;
  afternoonPickupTime?: string | null;
  surchargeAmount?: number | null;
  privateTransferCharge?: number | null;
  surcharge?: number | null;
  privateTransferPrice?: number | null;
  isActive?: boolean;
  serviceId?: string | null;
}

export interface SetServicePickupAssignmentsInput {
  serviceId: string;
  assignments: BuilderPickupAssignment[];
}

export interface ArchiveRestoreServiceResult {
  id: string;
  name: string;
  status: string;
  archivedAt: string | null;
}
