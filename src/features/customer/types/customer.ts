import type { ApiResponse } from "@/types/common";

/* ── Shared helpers ────────────────────────────────────────────────── */

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/* ── Customer-safe booking shape ───────────────────────────────────── */

export interface CustomerBookingTour {
  id: string;
  name: string;
  description?: string | null;
  type: string;
  media?: { secureUrl?: string; url?: string }[];
}

export interface CustomerBookingAvailability {
  id: string;
  date: string;
}

export interface CustomerBookingPayment {
  id: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  reference?: string | null;
  stripeSessionId?: string | null;
  createdAt: string;
}

export interface CustomerBookingRecord {
  id: string;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "CANCELLED"
    | "AWAITING_APPROVAL"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "FAILED";
  paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID";
  fulfillmentStatus: "NOT_STARTED" | "IN_PROGRESS" | "FULFILLED";
  currency?: string;
  basePrice: number;
  finalPrice: number;
  paidAmount?: number;
  outstandingBalance?: number;
  packageId?: string | null;
  packageQuantity?: number;
  packageItems?: Array<{ packageId: string; quantity: number; riders: number }>;
  packagePriceSnapshot?: number | null;
  timeSlotId?: string | null;
  departureTime?: string | null;
  pickupZoneId?: string | null;
  pickupLocation?: string | null;
  pickupSurcharge?: number;
  taxAmount?: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  service: CustomerBookingTour;
  package?: {
    id: string;
    name: string;
    durationMinutes: number;
    boatSize?: string | null;
    maxCapacity: number;
    sellingPrice: number;
    currency: string;
  } | null;
  timeSlot?: {
    id: string;
    name: string;
    departureTime: string;
  } | null;
  pickupZone?: {
    id: string;
    zoneName: string;
    morningPickupTime?: string | null;
    afternoonPickupTime?: string | null;
  } | null;
  availability: CustomerBookingAvailability | null;
  payments?: CustomerBookingPayment[];
  /** Agent-only fields intentionally omitted: commission, proposedPrice, priceApproval, customer, agentId */
}

export interface GetCustomerBookingsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export type CustomerBookingsListResponse = ApiResponse<PaginatedResult<CustomerBookingRecord>>;
export type CustomerBookingDetailResponse = ApiResponse<CustomerBookingRecord>;

export interface CreateCustomerBookingInput {
  customerId: string;
  serviceId: string;
  availabilityId?: string;
  packageId?: string;
  packageQuantity?: number;
  packageItems?: Array<{ packageId: string; quantity: number; riders: number }>;
  timeSlotId?: string;
  pickupZoneId?: string;
  departureTime?: string;
  pickupLocation?: string;
  isPrivateTransfer?: boolean;
  transferMode?: "STANDARD_PICKUP" | "PRIVATE_TRANSFER" | "NO_TRANSFER";
  includeLanguageGuide?: boolean;
  travelDate?: string;
  adults?: number;
  children?: number;
  infants?: number;
  riders?: number;
  passengers?: number;
  notes?: string;
  referralCode?: string;
}

export interface CreateCustomerBookingData {
  id: string;
  customerId: string;
  serviceId: string;
  availabilityId: string | null;
  currency: string;
  basePrice: number;
  finalPrice: number;
  paidAmount?: number;
  outstandingBalance?: number;
  status: string;
  paymentStatus?: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CreateCustomerBookingResponse = ApiResponse<CreateCustomerBookingData>;

export interface CreateGuestBookingInput {
  customer: {
    name: string;
    email: string;
    phone?: string | null;
  };
  serviceId: string;
  availabilityId?: string;
  packageId?: string;
  packageQuantity?: number;
  packageItems?: Array<{ packageId: string; quantity: number; riders: number }>;
  timeSlotId?: string;
  pickupZoneId?: string;
  departureTime?: string;
  pickupLocation?: string;
  isPrivateTransfer?: boolean;
  transferMode?: "STANDARD_PICKUP" | "PRIVATE_TRANSFER" | "NO_TRANSFER";
  includeLanguageGuide?: boolean;
  travelDate?: string;
  adults?: number;
  children?: number;
  infants?: number;
  riders?: number;
  passengers?: number;
  notes?: string;
  referralCode?: string;
}

export interface GuestBookingResultData {
  booking: CreateCustomerBookingData;
  guestSnapshot: {
    guestName: string;
    guestEmail: string;
    guestPhone: string | null;
  };
  accessToken: string;
  paymentLink: {
    token: string;
    paymentUrl: string;
  };
}

export type CreateGuestBookingResponse = ApiResponse<GuestBookingResultData>;

export interface CreateCustomerPaymentInput {
  bookingId: string;
  method: CustomerPaymentMethod;
  reference?: string;
  receiptNote?: string;
  receiptUrl?: string;
}

export type CreateCustomerPaymentResponse = ApiResponse<CustomerPaymentRecord>;

/* ── Customer payment shape ────────────────────────────────────────── */

export type CustomerPaymentMethod =
  | "BANK_TRANSFER"
  | "CASH"
  | "OTHER"
  | "STRIPE"
  | "OMISE"
  | "PAYPAL"
  | "CREDIT_CARD_LINK"
  | "WISE"
  | "REVOLUT"
  | "CRYPTO";

export type CustomerPaymentStatus =
  | "INITIATED"
  | "SUBMITTED"
  | "VERIFIED"
  | "REJECTED"
  | "PROCESSING"
  | "FAILED"
  | "CANCELLED"
  | "REQUIRES_ACTION"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "DISPUTED";

export interface OmiseChargeData {
  paymentId: string;
  bookingId: string;
  amount: number;
  currency: string;
  status: "VERIFIED" | "REQUIRES_ACTION" | "FAILED" | "PENDING";
  requiresAction: boolean;
  authorizeUri: string | null;
  omiseChargeId: string;
}

export type OmiseChargeResponse = ApiResponse<OmiseChargeData>;

export interface OmiseVerifyData {
  paymentId: string;
  bookingId: string;
  status: "VERIFIED" | "REQUIRES_ACTION" | "FAILED";
  verified: boolean;
  message?: string;
}

export type OmiseVerifyResponse = ApiResponse<OmiseVerifyData>;

export interface CustomerPaymentBookingInfo {
  id: string;
  serviceId: string;
  agentId: string | null;
  status: string;
  paymentStatus: string;
  currency?: string;
  finalPrice: number | null;
}

export interface CustomerPaymentRecord {
  id: string;
  bookingId: string;
  customerId: string;
  amount: number;
  currency?: string;
  method: CustomerPaymentMethod;
  status: CustomerPaymentStatus;
  reference: string | null;
  stripeSessionId?: string | null;
  stripePaymentIntentId?: string | null;
  failureReason?: string | null;
  receiptNote: string | null;
  submittedAt: string | null;
  receivedAt: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  createdAt: string;
  updatedAt: string;
  booking?: CustomerPaymentBookingInfo;
}

export interface StripeCheckoutSessionData {
  sessionId: string;
  sessionUrl: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: CustomerPaymentStatus;
}

export type StripeCheckoutSessionResponse = ApiResponse<StripeCheckoutSessionData>;

export interface PaymentReconciliationData {
  paymentId: string;
  bookingId: string;
  previousStatus: CustomerPaymentStatus;
  newStatus: CustomerPaymentStatus;
  reconciled: boolean;
  notes?: string;
  referralCode?: string;
}

export type PaymentReconciliationResponse = ApiResponse<PaymentReconciliationData>;

export interface GetCustomerPaymentsParams {
  page?: number;
  limit?: number;
  status?: CustomerPaymentStatus;
  method?: CustomerPaymentMethod;
  bookingId?: string;
}

/**
 * The backend returns a flat list shape (no nested `pagination` object),
 * matching the existing admin payment list contract.
 */
export interface CustomerPaymentsListResponse {
  success: boolean;
  message: string;
  data: {
    items: CustomerPaymentRecord[];
    page: number;
    limit: number;
    total: number;
  };
}

export type CustomerPaymentDetailResponse = ApiResponse<CustomerPaymentRecord>;

/* ── Public Guest Booking Itinerary ────────────────────────────────── */

export interface PublicGuestBookingDetails {
  bookingReference: string;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "CANCELLED"
    | "AWAITING_APPROVAL"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "FAILED";
  paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID";
  fulfillmentStatus: "NOT_STARTED" | "IN_PROGRESS" | "FULFILLED";
  currency: string;
  pricing: {
    basePrice: number;
    finalPrice: number;
    totalPaid: number;
    remainingBalance: number;
  };
  guest: {
    name: string;
    email: string;
    phone: string | null;
    party: {
      adults: number;
      children: number;
      infants: number;
    };
  };
  service: {
    id: string;
    name: string;
    type: string;
    description: string | null;
    providerName?: string | null;
    metadata?: any;
  };
  travelDate: string | null;
  createdAt: string;
  paymentAction: {
    isPayable: boolean;
    expiresAt?: string;
    paymentUrl?: string;
    remainingBalance?: number;
  };
  cancellationPolicy: {
    allowed: boolean;
    notice: string;
    supportEmail: string;
  };
}

export type PublicGuestBookingResponse = ApiResponse<PublicGuestBookingDetails>;
