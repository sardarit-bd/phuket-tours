import type { BookingPackageType } from "@/features/staff/utils/booking-package-type";

export type StrictBookingPackageType = BookingPackageType | "UNKNOWN";

export interface AtvDurationOptionItem {
  id: string;
  durationValue: number;
  durationUnit: "MINUTES" | "HOURS";
  label?: string;
  driverPrice: number;
  passengerPrice: number;
  routeDescription?: string;
  isActive: boolean;
}

export interface BookingPackageOption {
  id: string;
  name: string;
  sellingPrice: number;
  durationMinutes?: number;
  duration?: string;
  minPax?: number;
  maxCapacity?: number;
  boatSize?: string;
  isActive?: boolean;
}

export interface TourPackageEditorState {
  type: "TOUR_PACKAGE";
  adults: number;
  children: number;
  infants: number;
  includeLanguageGuide: boolean;
  isPrivateTransfer: boolean;
}

export interface AquaThrillEditorState {
  type: "AQUATHRILL";
  packageId: string;
  passengers: number;
}

export interface JetSkiEditorState {
  type: "JETSKI";
  packageId: string;
  packageQuantity: number;
  riders: number;
  selectedModels: Record<string, { quantity: number; riders: number }>;
  includeJetskiInsurance?: boolean;
  jetskiInsurancePriceOverride?: number | null;
}

export interface AtvEditorState {
  type: "ATV";
  durationOptionId: string;
  riderQuantity: number;
  passengerQuantity: number;
  /** Only populated for legacy ATV bookings without durationOptions */
  legacyChildQuantity: number;
  pickupArea?: string;
  pickupTime?: string;
}

export interface BuggyEditorState {
  type: "BUGGY";
  packageId: string;
  durationOptionId?: string;
  buggyQuantity: number;
  riderQuantity: number;
  adultPassengerQuantity: number;
  childPassengerQuantity: number;
}

export interface SireyElephantsEditorState {
  type: "SIREY_ELEPHANTS";
  packageId: string;
  adults: number;
  children: number;
  infants: number;
  includePhotography: boolean;
}

export interface CatamaranEditorState {
  type: "CATAMARAN";
  packageId: string;
  destinationId?: string | null;
  departureSchedule?: string | null;
  adults: number;
  children: number;
  infants: number;
}

export type PackageEditorState =
  | TourPackageEditorState
  | AquaThrillEditorState
  | JetSkiEditorState
  | AtvEditorState
  | BuggyEditorState
  | SireyElephantsEditorState
  | CatamaranEditorState;

export type PackageAmendmentPayload =
  | {
      type: "TOUR_PACKAGE";
      adults: number;
      children: number;
      infants: number;
      includeLanguageGuide: boolean;
      isPrivateTransfer: boolean;
    }
  | {
      type: "AQUATHRILL";
      packageId: string;
      adults: number;
      children: 0;
      infants: 0;
    }
  | {
      type: "JETSKI";
      packageId: string;
      packageQuantity: number;
      adults: number;
      children: 0;
      infants: 0;
      packageItems?: Array<{ packageId: string; quantity: number; riders: number }>;
    }
  | {
      type: "ATV";
      durationOptionId?: string;
      riderQuantity: number;
      passengerQuantity: number;
      packageQuantity: number;
      adults: number;
      children: number;
      infants: 0;
    }
  | {
      type: "BUGGY";
      packageId: string;
      packageQuantity: number;
      riders: number;
      adults: number;
      children: number;
      infants: 0;
    }
  | {
      type: "SIREY_ELEPHANTS";
      packageId: string;
      adults: number;
      children: number;
      infants: number;
      includePhotography: boolean;
    };
