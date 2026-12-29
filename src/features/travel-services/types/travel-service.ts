export const TRAVEL_SERVICE_ICON_OPTIONS = [
  { value: "hotel", label: "Hotel" },
  { value: "car", label: "Car / Transfer" },
  { value: "plane", label: "Flight / Airport" },
  { value: "ship", label: "Ferry / Boat" },
  { value: "train", label: "Train / Rail" },
  { value: "compass", label: "Tours / Compass" },
  { value: "briefcase", label: "Business / Luggage" },
  { value: "globe", label: "Global / Partner" },
  { value: "map-pin", label: "Destination / Map" },
  { value: "ticket", label: "Tickets / Passes" },
] as const;

export type TravelServiceIconKey =
  (typeof TRAVEL_SERVICE_ICON_OPTIONS)[number]["value"];

export interface TravelServiceRecord {
  id: string;
  title: string;
  provider: string;
  description: string;
  href: string;
  icon: TravelServiceIconKey | string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTravelServiceInput {
  title: string;
  provider: string;
  description?: string;
  href: string;
  icon?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdateTravelServiceInput {
  id: string;
  title?: string;
  provider?: string;
  description?: string;
  href?: string;
  icon?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface TravelServicesListResponse {
  success: boolean;
  message: string;
  data: TravelServiceRecord[];
}

export interface TravelServiceSingleResponse {
  success: boolean;
  message: string;
  data: TravelServiceRecord;
}

export interface TravelServiceDeleteResponse {
  success: boolean;
  message: string;
  data: { id: string };
}
