/**
 * Admin Operational Bookings Types
 *
 * Strictly aligned with verified backend operational contracts in:
 * - src/modules/operations/operationsRoutes.ts
 * - src/modules/operations/operationsRepository.ts (operationalSelect)
 * - src/modules/operations/operationsService.ts
 * - src/modules/operations/operationsTypes.ts
 */

export type OperationalBookingStatus = "CONFIRMED" | "IN_PROGRESS" | "COMPLETED";

export type AdminUnifiedBookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "AWAITING_APPROVAL"
  | "FAILED";

export type FulfillmentStatusValue = "NOT_STARTED" | "IN_PROGRESS" | "FULFILLED";

export type BookingPaymentStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID";

export type BookingSourceValue = "AGENT" | "ADMIN" | "CUSTOMER" | "DIRECT";

export interface AgentAttributionInfo {
  id: string;
  name: string;
  email: string;
  agentProfile?: {
    agencyName: string | null;
  } | null;
}

export interface CreatorAttributionInfo {
  id: string;
  name: string;
  role: string;
}

export interface OperationalBookingRecord {
  id: string;
  bookingNumber?: string | null;
  status: OperationalBookingStatus | AdminUnifiedBookingStatus;
  fulfillmentStatus: FulfillmentStatusValue;
  paymentStatus: BookingPaymentStatus;
  source?: BookingSourceValue | null;
  agentId?: string | null;
  createdById?: string | null;
  assignedStaffId: string | null;
  operatorId?: string | null;
  currency?: string;
  finalPrice?: number | string;
  basePrice?: number | string;
  proposedPrice?: number | string | null;
  requiresApproval?: boolean;
  notes: string | null;
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
  service: {
    id: string;
    name: string;
    type: string;
  };
  availability: {
    id: string;
    date: string;
  } | null;
  customer: {
    id: string;
    name: string;
    email?: string;
    phone: string | null;
  };
  agent?: AgentAttributionInfo | null;
  createdBy?: CreatorAttributionInfo | null;
  assignedStaff: {
    id: string;
    name: string;
  } | null;
  payments?: Array<{
    id: string;
    amount: number | string;
    currency: string;
    method: string;
    status: string;
    reference: string | null;
    stripeSessionId: string | null;
    receivedAt: string | null;
    createdAt: string;
  }>;
  priceApproval?: {
    id: string;
    requestedPrice: number | string;
    approvedPrice: number | string | null;
    status: string;
    notes: string | null;
    reviewedAt: string | null;
  } | null;
  discountRequests?: Array<{
    id: string;
    discountType: "PERCENTAGE" | "FIXED_AMOUNT";
    discountValue: number;
    originalPrice: number;
    discountAmount: number;
    proposedFinalPrice: number;
    approvedDiscountAmount?: number | null;
    approvedFinalPrice?: number | null;
    status: string;
    reason: string;
    rejectionReason: string | null;
    adminNotes: string | null;
    requestedById: string;
    reviewedById: string | null;
    reviewedAt: string | null;
    createdAt: string;
    requestedBy?: {
      id: string;
      name: string;
      email: string;
      role: string;
    } | null;
  }>;
}

export interface GetAdminBookingsParams {
  page?: number;
  limit?: number;
  fulfillmentStatus?: string;
  assignedStaffId?: string;
  createdById?: string;
  agentId?: string;
  source?: string;
}

export interface GetStaffBookingsParams {
  page?: number;
  limit?: number;
  scope?: "my" | "all";
  fulfillmentStatus?: string;
  status?: string;
  paymentStatus?: string;
  search?: string;
}

export interface StaffBookingRecord extends OperationalBookingRecord {}

export interface StaffBookingsListResponse {
  items: StaffBookingRecord[];
  page: number;
  limit: number;
  total: number;
}

export interface AdminBookingsListResponse {
  items: OperationalBookingRecord[];
  page: number;
  limit: number;
  total: number;
}

export interface AssignBookingStaffInput {
  bookingId: string;
  staffId: string | null;
  notes?: string;
}

export interface UpdateBookingFulfillmentInput {
  bookingId: string;
  fulfillmentStatus: FulfillmentStatusValue;
  notes: string;
}

export interface ReviewBookingPriceApprovalInput {
  bookingId: string;
  status: "APPROVED" | "REJECTED";
  approvedPrice?: number;
  notes?: string;
}

export interface AdminStaffMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "staff";
  status: "active" | "deactivated";
  createdAt: string;
  updatedAt: string;
}

export interface AdminStaffListResponse {
  items: AdminStaffMember[];
  page: number;
  limit: number;
  total: number;
}

export interface PendingReservationRecord {
  id: string;
  status: "PENDING" | "AWAITING_APPROVAL" | "CONFIRMED" | "CANCELLED";
  paymentStatus: BookingPaymentStatus;
  fulfillmentStatus: FulfillmentStatusValue;
  source?: BookingSourceValue | null;
  currency: string;
  basePrice: number | string;
  proposedPrice?: number | string | null;
  finalPrice: number | string;
  requiresApproval: boolean;
  notes: string | null;
  internalNotes: string | null;
  createdById?: string | null;
  createdBy?: CreatorAttributionInfo | null;
  assignedStaffId?: string | null;
  assignedStaff?: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  agent?: {
    id: string;
    name: string;
    email: string;
  } | null;
  service: {
    id: string;
    name: string;
    type: string;
  };
  availability?: {
    id: string;
    date: string;
  } | null;
  payments?: Array<{
    id: string;
    amount: number | string;
    currency: string;
    method: string;
    status: string;
    reference: string | null;
    stripeSessionId: string | null;
    receivedAt: string | null;
    createdAt: string;
  }>;
  priceApproval?: {
    id: string;
    requestedPrice: number | string;
    approvedPrice: number | string | null;
    status: string;
    notes: string | null;
    reviewedAt: string | null;
  } | null;
  discountRequests?: Array<{
    id: string;
    discountType: "PERCENTAGE" | "FIXED_AMOUNT";
    discountValue: number;
    originalPrice: number;
    discountAmount: number;
    proposedFinalPrice: number;
    approvedDiscountAmount?: number | null;
    approvedFinalPrice?: number | null;
    status: string;
    reason: string;
    rejectionReason: string | null;
    adminNotes: string | null;
    requestedById: string;
    reviewedById: string | null;
    reviewedAt: string | null;
    createdAt: string;
    requestedBy?: {
      id: string;
      name: string;
      email: string;
      role: string;
    } | null;
  }>;
}

export interface AdminPendingReservationsResponse {
  items: PendingReservationRecord[];
  page: number;
  limit: number;
  total: number;
}

export interface ReviewPendingReservationInput {
  bookingId: string;
  action: "CONFIRM" | "REJECT";
  notes?: string;
  approvedDiscountValue?: number;
  rejectionReason?: string;
}

export interface BookingHistoryRecord {
  id: string;
  bookingId: string;
  actorId: string;
  actorName: string | null;
  actorRole: string;
  action: string;
  changes: Record<string, any>;
  createdAt: string;
}

export interface BookingHistoryListResponse {
  items: BookingHistoryRecord[];
  page: number;
  limit: number;
  total: number;
}

export interface AmendStaffBookingInput {
  bookingId: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string | null;
  travelDate?: string;
  packageId?: string;
  packageQuantity?: number;
  timeSlotId?: string;
  pickupZoneId?: string | null;
  isPrivateTransfer?: boolean;
  transferMode?: "STANDARD_PICKUP" | "PRIVATE_TRANSFER" | "NO_TRANSFER" | null;
  includeLanguageGuide?: boolean;
  adults?: number;
  children?: number;
  infants?: number;
  pickupLocation?: string;
  departureTime?: string;
  notes?: string;
  discount?: {
    discountType: "PERCENTAGE" | "FIXED_AMOUNT";
    discountValue: number;
    reason: string;
  };
}

export interface CancelStaffBookingInput {
  bookingId: string;
  reason?: string;
}

export interface GlobalActivityHistoryItem {
  id: string;
  bookingId: string;
  actorId: string;
  actorName: string | null;
  actorEmail?: string | null;
  actorRole: string;
  action: string;
  changes: Record<string, any>;
  createdAt: string;
  booking?: {
    id: string;
    status: string;
    finalPrice: number;
    currency: string;
    customer?: { id: string; name: string; email: string };
    service?: { id: string; name: string };
  };
}

export interface GlobalActivityHistoryResponse {
  items: GlobalActivityHistoryItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetGlobalActivityHistoryParams {
  bookingId?: string;
  actorId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}



