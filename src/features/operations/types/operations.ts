export interface OperationsScheduleItem {
  id: string;
  bookingRef?: string;
  reference?: string;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  adults: number;
  children: number;
  infants: number;
  totalGuests?: number;
  totalPassengers?: number;
  pickupLocation: string | null;
  specialInstructions: string | null;
  status?: string;
  bookingStatus?: string;
  paymentStatus?: string;
  fulfillmentStatus: string;
  travelDate: string;
  departureTime: string | null;
  assignedStaffId?: string | null;
  assignedStaffName?: string | null;
  serviceImage?: string | null;
}

export interface OperationsScheduleGroup {
  travelDate: string;
  serviceId: string;
  serviceTitle?: string;
  serviceName?: string;
  serviceSlug?: string;
  serviceImage?: string | null;
  departureTime: string | null;
  totalBookings: number;
  totalAdults: number;
  totalChildren: number;
  totalInfants: number;
  totalPassengers: number;
  capacity?:
    | number
    | {
        total: number | null;
        bookedCount: number;
        remaining: number | null;
      }
    | null;
  remainingCapacity?: number | null;
  pickupLocations?: string[];
  pickupSummary?: {
    locationsCount: number;
    locations: string[];
  };
  bookings: OperationsScheduleItem[];
}

export interface OperationsScheduleResponse {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  totalGroups: number;
  totalBookings: number;
  totalPassengers: number;
  groups: OperationsScheduleGroup[];
}

export interface GetOperationsScheduleParams {
  startDate?: string;
  endDate?: string;
  serviceId?: string;
  bookingStatus?: string;
  fulfillmentStatus?: string;
  search?: string;
}
