import { baseApi } from "@/lib/api/base-api";
import { useUpdateProfileMutation } from "@/features/auth/api/auth-api";
import type {
  CustomerBookingsListResponse,
  CustomerBookingDetailResponse,
  CreateCustomerBookingInput,
  CreateCustomerBookingResponse,
  CreateGuestBookingInput,
  CreateGuestBookingResponse,
  PublicGuestBookingResponse,
  CreateCustomerPaymentInput,
  CreateCustomerPaymentResponse,
  CustomerPaymentsListResponse,
  CustomerPaymentDetailResponse,
  GetCustomerBookingsParams,
  GetCustomerPaymentsParams,
  StripeCheckoutSessionResponse,
  PaymentReconciliationResponse,
  OmiseChargeResponse,
  OmiseVerifyResponse,
} from "../types/customer";
import type { UserProfileResponse } from "@/features/auth/types/auth";

export const customerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /* ── Bookings ─────────────────────────────────────────────── */

    createCustomerBooking: builder.mutation<
      CreateCustomerBookingResponse,
      CreateCustomerBookingInput
    >({
      query: (body) => ({
        url: "/bookings",
        method: "POST",
        body,
      }),
      invalidatesTags: ["CustomerBookings"],
    }),

    createGuestBooking: builder.mutation<
      CreateGuestBookingResponse,
      CreateGuestBookingInput
    >({
      query: (body) => ({
        url: "/bookings/guest",
        method: "POST",
        body,
      }),
    }),

    getPublicGuestBooking: builder.query<
      PublicGuestBookingResponse,
      string
    >({
      query: (token) => ({
        url: `/public/bookings/access/${token}`,
      }),
    }),

    getCustomerBookings: builder.query<
      CustomerBookingsListResponse,
      GetCustomerBookingsParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        if (params?.status && params.status !== "ALL")
          queryParams.status = params.status;
        if (params?.search?.trim()) queryParams.search = params.search.trim();
        return {
          url: "/customer/bookings",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: ["CustomerBookings"],
      keepUnusedDataFor: 60,
    }),

    getCustomerBookingById: builder.query<
      CustomerBookingDetailResponse,
      string
    >({
      query: (bookingId) => ({
        url: `/customer/bookings/${bookingId}`,
        method: "GET",
      }),
      providesTags: ["CustomerBookings"],
      keepUnusedDataFor: 60,
    }),

    /* ── Payments ─────────────────────────────────────────────── */

    getCustomerPayments: builder.query<
      CustomerPaymentsListResponse,
      GetCustomerPaymentsParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        if (params?.status) queryParams.status = params.status;
        if (params?.method) queryParams.method = params.method;
        if (params?.bookingId) queryParams.bookingId = params.bookingId;
        return {
          url: "/customer/payments",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: ["CustomerPayments"],
      keepUnusedDataFor: 60,
    }),

    getCustomerPaymentById: builder.query<
      CustomerPaymentDetailResponse,
      string
    >({
      query: (paymentId) => ({
        url: `/customer/payments/${paymentId}`,
        method: "GET",
      }),
      providesTags: ["CustomerPayments"],
      keepUnusedDataFor: 60,
    }),

    createCustomerPayment: builder.mutation<
      CreateCustomerPaymentResponse,
      CreateCustomerPaymentInput
    >({
      query: ({ bookingId, method, reference, receiptNote }) => ({
        url: `/bookings/${bookingId}/payments`,
        method: "POST",
        body: { method, reference, receiptNote },
      }),
      invalidatesTags: ["CustomerBookings", "CustomerPayments"],
    }),

    createStripeSession: builder.mutation<
      StripeCheckoutSessionResponse,
      { bookingId: string; successUrl?: string; cancelUrl?: string }
    >({
      query: ({ bookingId, successUrl, cancelUrl }) => ({
        url: `/bookings/${bookingId}/stripe-session`,
        method: "POST",
        body: { successUrl, cancelUrl },
      }),
      invalidatesTags: ["CustomerBookings", "CustomerPayments"],
    }),

    reconcileCustomerPayment: builder.mutation<
      PaymentReconciliationResponse,
      string
    >({
      query: (paymentId) => ({
        url: `/customer/payments/${paymentId}/reconcile`,
        method: "POST",
      }),
      invalidatesTags: ["CustomerBookings", "CustomerPayments"],
    }),

    createCustomerOmiseCharge: builder.mutation<
      OmiseChargeResponse,
      { bookingId: string; token: string; returnUrl?: string }
    >({
      query: ({ bookingId, token, returnUrl }) => ({
        url: `/bookings/${bookingId}/omise-charge`,
        method: "POST",
        body: { token, returnUrl },
      }),
      invalidatesTags: ["CustomerBookings", "CustomerPayments"],
    }),

    verifyOmisePayment: builder.mutation<
      OmiseVerifyResponse,
      { paymentId: string }
    >({
      query: ({ paymentId }) => ({
        url: `/payments/${paymentId}/omise-verify`,
        method: "POST",
      }),
      invalidatesTags: ["CustomerBookings", "CustomerPayments"],
    }),
  }),
});

export { useUpdateProfileMutation };

export const {
  useCreateCustomerBookingMutation,
  useCreateGuestBookingMutation,
  useGetPublicGuestBookingQuery,
  useGetCustomerBookingsQuery,
  useGetCustomerBookingByIdQuery,
  useGetCustomerPaymentsQuery,
  useGetCustomerPaymentByIdQuery,
  useCreateCustomerPaymentMutation,
  useCreateStripeSessionMutation,
  useReconcileCustomerPaymentMutation,
  useCreateCustomerOmiseChargeMutation,
  useVerifyOmisePaymentMutation,
} = customerApi;

export const {
  useClaimGuestBookingMutation,
  useGetUnclaimedGuestBookingsQuery,
  useClaimAllGuestBookingsMutation,
} = customerApi.injectEndpoints({
  endpoints: (builder) => ({
    claimGuestBooking: builder.mutation<
      { success: boolean; message: string; data: { bookingId: string } },
      { token: string }
    >({
      query: (body) => ({
        url: "/customer/bookings/claim",
        method: "POST",
        body,
      }),
      invalidatesTags: ["CustomerBookings"],
    }),
    getUnclaimedGuestBookings: builder.query<
      { success: boolean; message: string; data: any[] },
      void
    >({
      query: () => ({
        url: "/customer/bookings/unclaimed",
        method: "GET",
      }),
      providesTags: ["CustomerBookings"],
    }),
    claimAllGuestBookings: builder.mutation<
      { success: boolean; message: string; data: { claimedCount: number; bookingIds: string[] } },
      void
    >({
      query: () => ({
        url: "/customer/bookings/claim-all",
        method: "POST",
      }),
      invalidatesTags: ["CustomerBookings"],
    }),
  }),
  overrideExisting: false,
});
