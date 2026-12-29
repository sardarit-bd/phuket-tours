export type DraftRevisionStatus = "ACTIVE" | "APPLIED" | "DISCARDED";

export type BuilderPackageType =
  | "TOUR_PACKAGE"
  | "AQUATHRILL"
  | "JETSKI"
  | "ATV"
  | "BUGGY"
  | "SIREY_ELEPHANTS"
  | "CATAMARAN";

export type CatamaranSeasonType = "STANDARD" | "PEAK";
export type CatamaranPriceBasis = "RECOMMENDED" | "NET" | "UNCONFIRMED";

export interface CatamaranProgramConfig {
  id: string;
  name: string;
  durationLabel: string;
  durationHours?: number | null;
  destinationIds?: string[];
  departureSchedules?: string[];
  includedGuests: number;
  maxGuests: number;
  recommendedSellingPrice: number | null;
  netSellingPrice: number | null;
  additionalGuestPrice: number;
  additionalGuestNetPrice?: number | null;
  peakRecommendedSellingPrice?: number | null;
  peakNetSellingPrice?: number | null;
  peakAdditionalGuestPrice?: number | null;
  peakAdditionalGuestNetPrice?: number | null;
  peakAvailable?: boolean;
  isActive?: boolean;
  notes?: string;
}

export interface CatamaranDestinationConfig {
  id: string;
  name: string;
  description?: string;
  departureSchedules?: string[];
  additionalPrice?: number;
  isActive?: boolean;
}

export interface CatamaranSeasonPeriodConfig {
  id: string;
  name: string;
  seasonType: CatamaranSeasonType;
  startDate: string;
  endDate: string;
  isAvailable?: boolean;
  notes?: string;
}

export interface CatamaranFoodMenuOptionConfig {
  id: string;
  name: string;
  description?: string;
  pricingMode: "INCLUDED" | "PER_GUEST" | "PER_BOOKING";
  price: number;
  minPax?: number;
  isActive?: boolean;
}

export interface CatamaranOptionalServiceConfig {
  id: string;
  name: string;
  description?: string;
  pricingMode: "PER_BOOKING" | "PER_GUEST" | "PER_HOUR";
  price: number;
  isActive?: boolean;
}

export type JetskiInsurancePricingBasis = "PER_BOOKING" | "PER_JETSKI";

export interface JetskiInsuranceConfig {
  enabled: boolean;
  price: number;
  maxCoverage: number;
  pricingBasis?: JetskiInsurancePricingBasis;
  currency?: string;
  description?: string;
}

export interface CatamaranConfig {
  customerFacingPriceBasis?: CatamaranPriceBasis;
  departurePier?: string;
  oneFoodSetPerTrip?: boolean;
  foodMinPax?: number;
  programs: CatamaranProgramConfig[];
  destinations?: CatamaranDestinationConfig[];
  seasonPeriods?: CatamaranSeasonPeriodConfig[];
  foodMenuOptions?: CatamaranFoodMenuOptionConfig[];
  optionalServices?: CatamaranOptionalServiceConfig[];
  facilities?: string[];
  inclusions?: string[];
  exclusions?: string[];
  termsAndConditions?: string[];
  vatApplicable?: boolean;
}

export interface SireyProgramConfig {
  id: string;
  name: string;
  description?: string;
  duration: string;
  availability: string;
  activities: string[];
  adultSellingPrice: number;
  childSellingPrice: number;
  adultNetPrice?: number | null;
  childNetPrice?: number | null;
}

export interface SireyPhotographyConfig {
  enabled: boolean;
  startingPrice: number;
  price: number;
}

export interface SireyElephantsConfig {
  programs: SireyProgramConfig[];
  photography?: SireyPhotographyConfig;
  privateVanPriceRange?: string;
  privateVanPrice?: number | null;
  privateVanMaxCapacity?: number;
}

export type AquaThrillTransferMode = "SELF_TRANSFER" | "HOTEL_TRANSFER";
export type AquaThrillTransferChargeType = "COMPLIMENTARY" | "PER_PERSON" | "PER_VEHICLE";

export interface AquaThrillDurationOption {
  id: string;
  label: string;
  durationMinutes: number;
  transferMode: AquaThrillTransferMode;
  isActive: boolean;
}

export interface AquaThrillBoatOption {
  id: string;
  durationId: string;
  boatModel: string;
  boatLengthFt: number;
  minPax: number;
  maxPassengers: number;
  maxWeightKg: number;
  sellingPrice: number;
  discountedPrice?: number | null;
  netPrice?: number | null;
  currency?: string;
  vatApplicable?: boolean;
  isActive: boolean;
}

export interface AquaThrillTransferRule {
  id: string;
  label: string;
  chargeType: AquaThrillTransferChargeType;
  amount: number;
  areas: string[];
  applicableDurationIds?: string[];
}

export interface AquaThrillPolicyConfig {
  reschedulingBefore5pm?: string;
  reschedulingAfter5pmFeePerBoat?: number;
  cancellationBefore5pm?: string;
  cancellationAfter5pmNetPercent?: number;
  noShowNetPercent?: number;
  illnessPolicy?: string;
  paymentPolicy?: string;
  weatherDisclaimer?: string;
}

export interface AquaThrillConfig {
  durations: AquaThrillDurationOption[];
  boats: AquaThrillBoatOption[];
  transferRules: AquaThrillTransferRule[];
  includedServices?: string[];
  policies?: AquaThrillPolicyConfig;
  currency?: string;
}

export interface TourPackagePricingConfig {
  adultPrice: number;
  childPrice: number;
  infantPrice?: number;
  freeInfant?: boolean;
  discountedPrice?: number | null;
  originalPrice?: number | null;
  childAgeRange?: string;
  infantAgeRange?: string;
  minGuests?: number | null;
  maxGuests?: number | null;
  languageGuidePrice?: number | null;
  currency?: string;
}

export interface TourPackagePickupLocation {
  id: string;
  location: string;
  pickupTime: string;
}

export interface TourPackagePickupConfig {
  locations: TourPackagePickupLocation[];
  freeTransferPiers: string[];
  privateTransferPrice: number;
  privateTransferMaxPassengers: number;
  currency?: string;
}

export interface AtvDurationOption {
  id: string;
  durationValue: number;
  durationUnit: "MINUTES" | "HOURS";
  label?: string;
  driverPrice: number;
  passengerPrice: number;
  routeDescription?: string;
  isActive: boolean;
}

export interface AtvPricingConfig {
  atvCharterPrice: number;
  adultPrice: number;
  childPrice: number;
  durationOptions?: AtvDurationOption[];
}

export interface BuggyDurationOption {
  id: string;
  durationValue: number;
  durationUnit: "MINUTES" | "HOURS";
  label?: string;
  driverPrice: number;
  passengerPrice: number;
  routeDescription?: string;
  isActive: boolean;
}

export interface BuggyPricingConfig {
  riderPrice: number;
  adultPassengerPrice: number;
  childPassengerPrice: number;
  durationOptions?: BuggyDurationOption[];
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
  maxWeightKg?: number | null;
  sellingPrice: number;
  netPrice?: number | null;
  netPriceChild?: number | null;
  currency: string;
  isActive: boolean;
  sortOrder: number;
}

export interface BuilderPricingData {
  currency: string;
  basePrice: number;
  discountedPrice?: number | null;
  netPrice?: number | null;
  netPriceChild?: number | null;
  taxRate: number;
}

export type PickupTransferType = "FREE" | "PAID" | "PRIVATE";

export type BookingTransferMode = "STANDARD_PICKUP" | "PRIVATE_TRANSFER" | "NO_TRANSFER";

export interface MeetingPointConfig {
  name: string;
  address: string;
  googleMapsUrl: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface PackageTransferSettings {
  allowNoTransferNeeded: boolean;
  meetingPoint?: MeetingPointConfig | null;
}

export interface PickupAssignmentExtra {
  zoneNameOverride?: string | null;
  transferType?: PickupTransferType | null;
}

export interface BuilderCustomPickupZone {
  id?: string;
  zoneName: string;
  description?: string | null;
  morningPickupTime?: string | null;
  afternoonPickupTime?: string | null;
  transferType: PickupTransferType;
  surchargeAmount: number;
  hasPrivateTransfer: boolean;
  privateTransferCharge?: number | null;
  surchargeUnit?: "PER_BOOKING" | "PER_PERSON" | "PER_VEHICLE";
  currency: string;
  isActive: boolean;
  sortOrder: number;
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

export interface BuilderOperatingHoursItem {
  id?: string;
  programName: string;
  duration?: string;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
}

export interface BuilderScheduleDetails {
  isDaily: boolean;
  daysOfWeek: number[];
  operatingHours?: string;
  programOperatingHours?: BuilderOperatingHoursItem[];
}

export interface BuilderAvailabilityDate {
  date: string;
  isAvailable: boolean;
  capacity?: number | null;
}

export interface BuilderDraftData {
  // Step 1: Basic Information (Package Name, Description, Operator/Provider)
  name: string;
  description: string;
  providerName?: string;
  providerId?: string;

  // Step 2: Itinerary (Service.metadata.itineraryContent — rich text; legacy metadata.itinerary preserved)
  itineraryContent: string;
  itinerary: BuilderItineraryStop[];
  importantInfo: string[];

  // Step 3: Jet Ski Models (ServicePackage[])
  packages: BuilderOptionItem[];

  // Step 4: Pricing (ServicePricing + optional ATV/Buggy/Sirey Elephants/AquaThrill pricing config)
  pricing: BuilderPricingData;
  atvPricingConfig?: AtvPricingConfig;
  buggyPricingConfig?: BuggyPricingConfig;
  sireyElephantsConfig?: SireyElephantsConfig;
  aquaThrillConfig?: AquaThrillConfig;
  catamaranConfig?: CatamaranConfig;
  jetskiInsuranceConfig?: JetskiInsuranceConfig;
  showGlobalTime?: boolean;
  tourPackagePricing?: TourPackagePricingConfig;

  // Step 5: Pickup (ServicePickupZoneAssignment[] + package-specific PickupZone[] + No Transfer Needed)
  pickupAssignments: BuilderPickupAssignment[];
  pickupZones?: BuilderCustomPickupZone[];
  pickupAssignmentExtras?: Record<string, PickupAssignmentExtra>;
  removedGlobalZoneIds?: string[];
  transferSettings?: PackageTransferSettings;
  atvPickupSchedule?: AtvPickupScheduleConfig;
  buggyPickupSchedule?: AtvPickupScheduleConfig;
  tourPackagePickup?: TourPackagePickupConfig;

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
