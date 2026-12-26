import { baseApi } from "@/lib/api/base-api";
import type {
  CreateStaffBookingInput,
  StaffBookingResult,
  GenerateStaffPaymentLinkInput,
  StaffPaymentLinkResult,
} from "@/features/staff/types/staff-booking";
import type {
  AdminApiResponse,
  AdminRevenueReportData,
  AdminBookingsReportData,
  AdminPaymentsReportData,
  AdminServicesReportData,
  AdminReportFiltersQuery,
  AdminServicesReportQuery,
  AdminServicesListResponse,
  AdminServiceRecord,
  AdminServiceDetail,
  AdminServicePricingRecord,
  AdminServiceAvailabilityRecord,
  GetAdminServicesParams,
  BulkUpdateServiceStatusInput,
  BulkUpdateServiceStatusResult,
  UpdateServiceStatusInput,
  UpdateServiceFeaturedInput,
  CreateAdminServiceInput,
  UpdateAdminServiceInput,
  AdminServicePackage,
  CreateAdminServicePackageInput,
  UpdateAdminServicePackageInput,
  AdminServiceTimeSlot,
  CreateAdminServiceTimeSlotInput,
  UpdateAdminServiceTimeSlotInput,
  AdminPickupZone,
  CreateAdminPickupZoneInput,
  UpdateAdminPickupZoneInput,
  UpdateAdminPricingInput,
  UpdateAdminAvailabilityInput,
  AdminBookingsListResponse,
  GetAdminBookingsParams,
  GetStaffBookingsParams,
  StaffBookingRecord,
  StaffBookingsListResponse,
  OperationalBookingRecord,
  AssignBookingStaffInput,
  UpdateBookingFulfillmentInput,
  ReviewBookingPriceApprovalInput,
  AdminStaffListResponse,
  PendingReservationRecord,
  AdminPendingReservationsResponse,
  ReviewPendingReservationInput,
  BookingHistoryRecord,
  BookingHistoryListResponse,
  AmendStaffBookingInput,
  CancelStaffBookingInput,
  GlobalActivityHistoryResponse,
  GetGlobalActivityHistoryParams,
  AdminUserRecord,
  AdminUserListResponse,
  GetAdminUsersParams,
  CreateAdminAgentInput,
  CreateAdminStaffInput,
  UpdateAdminUserInput,
  UpdateAdminAgentInput,
  PermissionCatalogData,
  StaffPermissionsData,
  UpdateStaffPermissionsInput,
  EffectivePermissionsData,
  AdminPaymentRecord,
  AdminPaymentListResponse,
  GetAdminPaymentsParams,
  VerifyPaymentInput,
  RecordPaymentInput,
  AdminCommissionDetail,
  GetAdminCommissionsParams,
  AdminCommissionsListResponse,
  AdjustCommissionInput,
  AdminCommissionRule,
  GetAdminCommissionRulesParams,
  AdminCommissionRulesResponse,
  ConfigureCommissionRuleInput,
  CreateCommissionPolicyInput,
  UpdateCommissionPolicyInput,
  AdminCommissionsReportData,
  CreateStaffDiscountRequestInput,
  ReviewStaffDiscountRequestInput,
  ListStaffDiscountRequestsQuery,
  StaffDiscountRequestRecord,
  StaffDiscountListResponse,
  StaffDiscountSummaryResponse,
} from "../types/admin";
import type {
  OperationsScheduleResponse,
  GetOperationsScheduleParams,
} from "@/features/operations/types/operations";
import type {
  SystemSettingsOverview,
  UpdateGeneralSettingsInput,
  UpdatePaymentSettingsInput,
  UpdateWebhookSettingsInput,
  UpdateCloudinarySettingsInput,
  UpdateSmtpSettingsInput,
  TestConnectionResult,
  SendTestEmailInput,
  SendTestEmailResult,
} from "../types/admin-settings";
import type {
  ServiceDraftRevision,
  SaveServiceRevisionInput,
  PublishServiceRevisionInput,
  DiscardServiceRevisionInput,
  GlobalPickupZone,
  SetServicePickupAssignmentsInput,
  ArchiveRestoreServiceResult,
  BuilderPickupAssignment,
} from "../types/product-builder";

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminRevenueReport: builder.query<
      AdminApiResponse<AdminRevenueReportData>,
      AdminReportFiltersQuery | void
    >({
      query: (filters) => ({
        url: "/admin/reports/revenue",
        method: "GET",
        params: filters || undefined,
      }),
      providesTags: ["AdminReport"],
      keepUnusedDataFor: 300,
    }),

    getAdminBookingsReport: builder.query<
      AdminApiResponse<AdminBookingsReportData>,
      AdminReportFiltersQuery | void
    >({
      query: (filters) => ({
        url: "/admin/reports/bookings",
        method: "GET",
        params: filters || undefined,
      }),
      providesTags: ["AdminReport"],
      keepUnusedDataFor: 300,
    }),

    getAdminPaymentsReport: builder.query<
      AdminApiResponse<AdminPaymentsReportData>,
      AdminReportFiltersQuery | void
    >({
      query: (filters) => ({
        url: "/admin/reports/payments",
        method: "GET",
        params: filters || undefined,
      }),
      providesTags: ["AdminReport"],
      keepUnusedDataFor: 300,
    }),

    getAdminServicesReport: builder.query<
      AdminApiResponse<AdminServicesReportData>,
      AdminServicesReportQuery | void
    >({
      query: (filters) => ({
        url: "/admin/reports/services",
        method: "GET",
        params: filters || undefined,
      }),
      providesTags: ["AdminReport"],
      keepUnusedDataFor: 300,
    }),

    getAdminServices: builder.query<
      AdminApiResponse<AdminServicesListResponse>,
      GetAdminServicesParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number | boolean> = {
          type: "TOUR",
        };
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.type !== undefined) queryParams.type = params.type;
        if (params?.status) queryParams.status = params.status;
        if (params?.isFeatured !== undefined) queryParams.isFeatured = params.isFeatured;
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
        if (params?.q && params.q.trim()) queryParams.q = params.q.trim();
        if (params?.sortBy) queryParams.sortBy = params.sortBy;
        if (params?.sortOrder) queryParams.sortOrder = params.sortOrder;

        return {
          url: "/admin/services",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((s) => ({
                type: "AdminService" as const,
                id: s.id,
              })),
              { type: "AdminService", id: "LIST" },
            ]
          : [{ type: "AdminService", id: "LIST" }],
    }),

    getAdminServiceById: builder.query<
      AdminApiResponse<AdminServiceDetail>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, serviceId) => [
        { type: "AdminService", id: serviceId },
      ],
    }),

    createAdminService: builder.mutation<
      AdminApiResponse<AdminServiceRecord>,
      CreateAdminServiceInput
    >({
      query: (body) => ({
        url: "/admin/services",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "AdminService", id: "LIST" }],
    }),

    updateAdminService: builder.mutation<
      AdminApiResponse<AdminServiceRecord>,
      UpdateAdminServiceInput
    >({
      query: ({ serviceId, ...body }) => ({
        url: `/admin/services/${serviceId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
        { type: "Tour", id: serviceId },
        { type: "Tour", id: "LIST" },
      ],
    }),

    updateAdminServiceStatus: builder.mutation<
      AdminApiResponse<AdminServiceRecord>,
      UpdateServiceStatusInput
    >({
      query: ({ serviceId, status }) => ({
        url: `/admin/services/${serviceId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
        { type: "Tour", id: serviceId },
        { type: "Tour", id: "LIST" },
      ],
    }),

    updateAdminServiceFeatured: builder.mutation<
      AdminApiResponse<AdminServiceRecord>,
      UpdateServiceFeaturedInput
    >({
      query: ({ serviceId, isFeatured }) => ({
        url: `/admin/services/${serviceId}/featured`,
        method: "PATCH",
        body: { isFeatured },
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
        { type: "Tour", id: serviceId },
        { type: "Tour", id: "LIST" },
      ],
    }),

    bulkUpdateAdminServiceStatus: builder.mutation<
      AdminApiResponse<BulkUpdateServiceStatusResult>,
      BulkUpdateServiceStatusInput
    >({
      query: (body) => ({
        url: "/admin/services/bulk-status",
        method: "PATCH",
        body,
      }),
      invalidatesTags: [{ type: "AdminService", id: "LIST" }],
    }),

    deleteAdminService: builder.mutation<
      AdminApiResponse<{ id: string; name: string }>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, serviceId) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
      ],
    }),

    getAdminServicePricing: builder.query<
      AdminApiResponse<AdminServicePricingRecord[]>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}/pricing`,
        method: "GET",
      }),
      providesTags: (_result, _error, serviceId) => [
        { type: "AdminServicePricing" as const, id: serviceId },
      ],
    }),

    updateAdminServicePricing: builder.mutation<
      AdminApiResponse<AdminServicePricingRecord>,
      UpdateAdminPricingInput
    >({
      query: ({ serviceId, ...body }) => ({
        url: `/admin/services/${serviceId}/pricing`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServicePricing" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
      ],
    }),

    getAdminServiceAvailability: builder.query<
      AdminApiResponse<AdminServiceAvailabilityRecord[]>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}/availability`,
        method: "GET",
      }),
      providesTags: (_result, _error, serviceId) => [
        { type: "AdminServiceAvailability" as const, id: serviceId },
      ],
    }),

    updateAdminServiceAvailability: builder.mutation<
      AdminApiResponse<AdminServiceAvailabilityRecord>,
      UpdateAdminAvailabilityInput
    >({
      query: ({ serviceId, ...body }) => ({
        url: `/admin/services/${serviceId}/availability`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServiceAvailability" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
      ],
    }),

    // Operator & Tour Packages Endpoints
    getAdminServicePackages: builder.query<
      AdminApiResponse<AdminServicePackage[]>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}/packages`,
        method: "GET",
      }),
      providesTags: (_result, _error, serviceId) => [
        { type: "AdminServicePackage" as const, id: serviceId },
      ],
    }),

    createAdminServicePackage: builder.mutation<
      AdminApiResponse<AdminServicePackage>,
      CreateAdminServicePackageInput
    >({
      query: ({ serviceId, ...body }) => ({
        url: `/admin/services/${serviceId}/packages`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServicePackage" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
      ],
    }),

    updateAdminServicePackage: builder.mutation<
      AdminApiResponse<AdminServicePackage>,
      UpdateAdminServicePackageInput
    >({
      query: ({ serviceId, packageId, ...body }) => ({
        url: `/admin/services/${serviceId}/packages/${packageId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServicePackage" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
      ],
    }),

    deleteAdminServicePackage: builder.mutation<
      AdminApiResponse<{ id: string; name: string }>,
      { serviceId: string; packageId: string }
    >({
      query: ({ serviceId, packageId }) => ({
        url: `/admin/services/${serviceId}/packages/${packageId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServicePackage" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
      ],
    }),

    // Tour Departure Time Slots Endpoints
    getAdminServiceTimeSlots: builder.query<
      AdminApiResponse<AdminServiceTimeSlot[]>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}/time-slots`,
        method: "GET",
      }),
      providesTags: (_result, _error, serviceId) => [
        { type: "AdminServiceTimeSlot" as const, id: serviceId },
      ],
    }),

    createAdminServiceTimeSlot: builder.mutation<
      AdminApiResponse<AdminServiceTimeSlot>,
      CreateAdminServiceTimeSlotInput
    >({
      query: ({ serviceId, ...body }) => ({
        url: `/admin/services/${serviceId}/time-slots`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServiceTimeSlot" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
      ],
    }),

    updateAdminServiceTimeSlot: builder.mutation<
      AdminApiResponse<AdminServiceTimeSlot>,
      UpdateAdminServiceTimeSlotInput
    >({
      query: ({ serviceId, slotId, ...body }) => ({
        url: `/admin/services/${serviceId}/time-slots/${slotId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServiceTimeSlot" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
      ],
    }),

    deleteAdminServiceTimeSlot: builder.mutation<
      AdminApiResponse<{ id: string; name: string }>,
      { serviceId: string; slotId: string }
    >({
      query: ({ serviceId, slotId }) => ({
        url: `/admin/services/${serviceId}/time-slots/${slotId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminServiceTimeSlot" as const, id: serviceId },
        { type: "AdminService", id: serviceId },
      ],
    }),

    // Pickup Zones Endpoints
    getAdminPickupZones: builder.query<
      AdminApiResponse<AdminPickupZone[]>,
      { serviceId?: string; operatorName?: string } | void
    >({
      query: (params) => {
        const queryParams: Record<string, string> = {};
        if (params?.serviceId) queryParams.serviceId = params.serviceId;
        if (params?.operatorName) queryParams.operatorName = params.operatorName;
        return {
          url: "/admin/pickup-zones",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: (_result, _error, params) => [
        { type: "AdminPickupZone" as const, id: params?.serviceId || "LIST" },
      ],
    }),

    createAdminPickupZone: builder.mutation<
      AdminApiResponse<AdminPickupZone>,
      CreateAdminPickupZoneInput
    >({
      query: (body) => ({
        url: "/admin/pickup-zones",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, body) => [
        { type: "AdminPickupZone" as const, id: body.serviceId || "LIST" },
        { type: "AdminPickupZone" as const, id: "LIST" },
      ],
    }),

    updateAdminPickupZone: builder.mutation<
      AdminApiResponse<AdminPickupZone>,
      UpdateAdminPickupZoneInput
    >({
      query: ({ zoneId, ...body }) => ({
        url: `/admin/pickup-zones/${zoneId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, body) => [
        { type: "AdminPickupZone" as const, id: body.serviceId || "LIST" },
        { type: "AdminPickupZone" as const, id: "LIST" },
      ],
    }),

    deleteAdminPickupZone: builder.mutation<
      AdminApiResponse<{ id: string; zoneName: string }>,
      { zoneId: string; serviceId?: string }
    >({
      query: ({ zoneId }) => ({
        url: `/admin/pickup-zones/${zoneId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminPickupZone" as const, id: serviceId || "LIST" },
        { type: "AdminPickupZone" as const, id: "LIST" },
      ],
    }),

    // Simple Product Builder — Draft Revisions, Archive/Restore, Global Pickup Library
    getOrCreateServiceRevision: builder.mutation<
      AdminApiResponse<ServiceDraftRevision>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}/revisions`,
        method: "POST",
      }),
    }),

    saveServiceRevision: builder.mutation<
      AdminApiResponse<ServiceDraftRevision>,
      SaveServiceRevisionInput
    >({
      query: ({ serviceId, revisionId, draftData, expectedVersion }) => ({
        url: `/admin/services/${serviceId}/revisions/${revisionId}`,
        method: "PATCH",
        body: { draftData, expectedVersion },
      }),
    }),

    publishServiceRevision: builder.mutation<
      AdminApiResponse<AdminServiceDetail>,
      PublishServiceRevisionInput
    >({
      query: ({ serviceId, revisionId, expectedVersion, expectedServiceVersion }) => ({
        url: `/admin/services/${serviceId}/revisions/${revisionId}/publish`,
        method: "POST",
        body: { expectedVersion, expectedServiceVersion },
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
        { type: "Tour", id: serviceId },
        { type: "Tour", id: "LIST" },
      ],
    }),

    discardServiceRevision: builder.mutation<
      AdminApiResponse<ServiceDraftRevision>,
      DiscardServiceRevisionInput
    >({
      query: ({ serviceId, revisionId }) => ({
        url: `/admin/services/${serviceId}/revisions/${revisionId}/discard`,
        method: "POST",
      }),
    }),

    archiveAdminService: builder.mutation<
      AdminApiResponse<ArchiveRestoreServiceResult>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}/archive`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, serviceId) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
      ],
    }),

    restoreAdminService: builder.mutation<
      AdminApiResponse<ArchiveRestoreServiceResult>,
      string
    >({
      query: (serviceId) => ({
        url: `/admin/services/${serviceId}/restore`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, serviceId) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminService", id: "LIST" },
      ],
    }),

    getGlobalPickupZones: builder.query<
      AdminApiResponse<GlobalPickupZone[]>,
      { includeInactive?: boolean } | void
    >({
      query: (params) => ({
        url: "/admin/pickup-zones/global",
        method: "GET",
        params: params?.includeInactive ? { includeInactive: "true" } : undefined,
      }),
      providesTags: [{ type: "AdminPickupZone" as const, id: "GLOBAL" }],
    }),

    createGlobalPickupZone: builder.mutation<
      AdminApiResponse<GlobalPickupZone>,
      {
        zoneName: string;
        morningPickupTime?: string | null;
        afternoonPickupTime?: string | null;
        surchargeAmount?: number;
        hasPrivateTransfer?: boolean;
        privateTransferCharge?: number | null;
        isActive?: boolean;
        sortOrder?: number;
      }
    >({
      query: (body) => ({
        url: "/admin/pickup-zones/global",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "AdminPickupZone" as const, id: "GLOBAL" }],
    }),

    updateGlobalPickupZone: builder.mutation<
      AdminApiResponse<GlobalPickupZone>,
      {
        zoneId: string;
        zoneName?: string;
        morningPickupTime?: string | null;
        afternoonPickupTime?: string | null;
        surchargeAmount?: number;
        hasPrivateTransfer?: boolean;
        privateTransferCharge?: number | null;
        isActive?: boolean;
        sortOrder?: number;
      }
    >({
      query: ({ zoneId, ...body }) => ({
        url: `/admin/pickup-zones/global/${zoneId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [{ type: "AdminPickupZone" as const, id: "GLOBAL" }],
    }),

    reorderGlobalPickupZones: builder.mutation<
      AdminApiResponse<GlobalPickupZone[]>,
      { orderedIds: string[] }
    >({
      query: (body) => ({
        url: "/admin/pickup-zones/global/reorder",
        method: "PUT",
        body,
      }),
      invalidatesTags: [{ type: "AdminPickupZone" as const, id: "GLOBAL" }],
    }),

    restoreDefaultGlobalPickupZones: builder.mutation<
      AdminApiResponse<GlobalPickupZone[]> & {
        summary?: { created: number; skipped: number; finalGlobalCount: number };
      },
      void
    >({
      query: () => ({
        url: "/admin/pickup-zones/global/restore-defaults",
        method: "POST",
      }),
      invalidatesTags: [{ type: "AdminPickupZone" as const, id: "GLOBAL" }],
    }),

    setServicePickupAssignments: builder.mutation<
      AdminApiResponse<BuilderPickupAssignment[]>,
      SetServicePickupAssignmentsInput
    >({
      query: ({ serviceId, assignments }) => ({
        url: `/admin/services/${serviceId}/pickup-assignments`,
        method: "PUT",
        body: { assignments },
      }),
      invalidatesTags: (_result, _error, { serviceId }) => [
        { type: "AdminService", id: serviceId },
        { type: "AdminPickupZone" as const, id: serviceId },
      ],
    }),

    getAdminOperationsBookings: builder.query<
      AdminApiResponse<AdminBookingsListResponse>,
      GetAdminBookingsParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.fulfillmentStatus) queryParams.fulfillmentStatus = params.fulfillmentStatus;
        if (params?.assignedStaffId) queryParams.assignedStaffId = params.assignedStaffId;
        if (params?.agentId) queryParams.agentId = params.agentId;
        if (params?.source) queryParams.source = params.source;

        return {
          url: "/admin/operations/bookings",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((b) => ({
                type: "Booking" as const,
                id: b.id,
              })),
              { type: "Booking", id: "LIST" },
            ]
          : [{ type: "Booking", id: "LIST" }],
    }),

    getAdminStaff: builder.query<
      AdminApiResponse<AdminStaffListResponse>,
      { page?: number; limit?: number; status?: string } | void
    >({
      query: (params) => ({
        url: "/admin/staff",
        method: "GET",
        params: params || undefined,
      }),
      providesTags: [{ type: "User", id: "STAFF_LIST" }],
    }),

    assignBookingStaff: builder.mutation<
      AdminApiResponse<OperationalBookingRecord>,
      AssignBookingStaffInput
    >({
      query: ({ bookingId, staffId, notes }) => ({
        url: `/admin/operations/bookings/${bookingId}/assignment`,
        method: "PATCH",
        body: { staffId, notes },
      }),
      async onQueryStarted({ bookingId, staffId }, { dispatch, queryFulfilled, getState }) {
        // Optimistic update on all getAdminOperationsBookings queries in cache
        const patchResult = dispatch(
          adminApi.util.updateQueryData(
            "getAdminOperationsBookings" as any,
            undefined as any,
            (draft: any) => {
              if (draft?.data?.items) {
                const booking = draft.data.items.find((b: any) => b.id === bookingId);
                if (booking) {
                  booking.assignedStaffId = staffId;
                  // If staffId is null, clear assignedStaff relation
                  if (!staffId) {
                    booking.assignedStaff = null;
                  }
                }
              }
            }
          )
        );

        try {
          const { data: response } = await queryFulfilled;
          // Apply verified server data directly to getAdminOperationsBookings cache
          if (response?.data) {
            dispatch(
              adminApi.util.updateQueryData(
                "getAdminOperationsBookings" as any,
                undefined as any,
                (draft: any) => {
                  if (draft?.data?.items) {
                    const idx = draft.data.items.findIndex((b: any) => b.id === bookingId);
                    if (idx !== -1) {
                      draft.data.items[idx] = {
                        ...draft.data.items[idx],
                        ...response.data,
                      };
                    }
                  }
                }
              )
            );
          }
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
        { type: "Booking", id: "STAFF_LIST" },
        "AdminReport",
      ],
    }),

    updateBookingFulfillmentStatus: builder.mutation<
      AdminApiResponse<OperationalBookingRecord>,
      UpdateBookingFulfillmentInput
    >({
      query: ({ bookingId, fulfillmentStatus, notes }) => ({
        url: `/admin/operations/bookings/${bookingId}/status`,
        method: "PATCH",
        body: { fulfillmentStatus, notes },
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
        "AdminReport",
      ],
    }),

    // Staff Portal Operations Endpoints
    getStaffCreatedBookings: builder.query<
      AdminApiResponse<StaffBookingsListResponse>,
      GetStaffBookingsParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.scope) queryParams.scope = params.scope;
        if (params?.status && params.status !== "ALL") {
          queryParams.status = params.status;
        }
        if (params?.paymentStatus && params.paymentStatus !== "ALL") {
          queryParams.paymentStatus = params.paymentStatus;
        }
        if (params?.fulfillmentStatus && params.fulfillmentStatus !== "ALL") {
          queryParams.fulfillmentStatus = params.fulfillmentStatus;
        }
        if (params?.search) {
          queryParams.search = params.search;
        }

        return {
          url: "/staff/created-bookings",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((b) => ({
                type: "Booking" as const,
                id: b.id,
              })),
              { type: "Booking", id: "STAFF_CREATED_LIST" },
            ]
          : [{ type: "Booking", id: "STAFF_CREATED_LIST" }],
    }),

    getStaffOperationsBookings: builder.query<
      AdminApiResponse<StaffBookingsListResponse>,
      GetStaffBookingsParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.fulfillmentStatus && params.fulfillmentStatus !== "ALL") {
          queryParams.fulfillmentStatus = params.fulfillmentStatus;
        }

        return {
          url: "/staff/operations/bookings",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((b) => ({
                type: "Booking" as const,
                id: b.id,
              })),
              { type: "Booking", id: "STAFF_LIST" },
            ]
          : [{ type: "Booking", id: "STAFF_LIST" }],
    }),

    getOperationsSchedule: builder.query<
      AdminApiResponse<OperationsScheduleResponse>,
      GetOperationsScheduleParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string> = {};
        if (params?.startDate) queryParams.startDate = params.startDate;
        if (params?.endDate) queryParams.endDate = params.endDate;
        if (params?.serviceId) queryParams.serviceId = params.serviceId;
        if (params?.bookingStatus) queryParams.bookingStatus = params.bookingStatus;
        if (params?.fulfillmentStatus) queryParams.fulfillmentStatus = params.fulfillmentStatus;
        if (params?.search) queryParams.search = params.search;

        return {
          url: "/operations/schedule",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: (result) =>
        result?.data?.groups
          ? [
              ...result.data.groups.flatMap((g) =>
                g.bookings.map((b) => ({
                  type: "Booking" as const,
                  id: b.id,
                }))
              ),
              { type: "Booking", id: "OPERATIONS_SCHEDULE" },
            ]
          : [{ type: "Booking", id: "OPERATIONS_SCHEDULE" }],
    }),

    getStaffOperationsBookingById: builder.query<
      AdminApiResponse<StaffBookingRecord>,
      string
    >({
      query: (bookingId) => ({
        url: `/staff/operations/bookings/${bookingId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, bookingId) => [
        { type: "Booking", id: bookingId },
      ],
    }),

    getAdminBookingById: builder.query<
      AdminApiResponse<OperationalBookingRecord>,
      string
    >({
      query: (bookingId) => ({
        url: `/admin/bookings/${bookingId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, bookingId) => [
        { type: "Booking", id: bookingId },
      ],
    }),

    getStaffBookingById: builder.query<
      AdminApiResponse<StaffBookingRecord>,
      string
    >({
      query: (bookingId) => ({
        url: `/staff/bookings/${bookingId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, bookingId) => [
        { type: "Booking", id: bookingId },
      ],
    }),

    updateStaffBookingFulfillmentStatus: builder.mutation<
      AdminApiResponse<StaffBookingRecord>,
      UpdateBookingFulfillmentInput
    >({
      query: ({ bookingId, fulfillmentStatus, notes }) => ({
        url: `/staff/operations/bookings/${bookingId}/status`,
        method: "PATCH",
        body: { fulfillmentStatus, notes },
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
        { type: "Booking", id: "STAFF_LIST" },
        "AdminReport",
      ],
    }),

    createStaffBooking: builder.mutation<
      AdminApiResponse<StaffBookingResult>,
      CreateStaffBookingInput
    >({
      query: (body) => ({
        url: "/staff/bookings",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "Booking", id: "LIST" },
        { type: "Booking", id: "STAFF_LIST" },
        { type: "Booking", id: "STAFF_CREATED_LIST" },
        "AdminReport",
      ],
    }),

    generateStaffPaymentLink: builder.mutation<
      AdminApiResponse<StaffPaymentLinkResult>,
      GenerateStaffPaymentLinkInput
    >({
      query: ({ bookingId, expiresInDays, sendEmail }) => ({
        url: `/staff/bookings/${bookingId}/payment-link`,
        method: "POST",
        body: {
          ...(expiresInDays ? { expiresInDays } : {}),
          ...(sendEmail !== undefined ? { sendEmail } : {}),
        },
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "STAFF_LIST" },
        { type: "Booking", id: "STAFF_CREATED_LIST" },
      ],
    }),

    reviewBookingPriceApproval: builder.mutation<
      AdminApiResponse<OperationalBookingRecord>,
      ReviewBookingPriceApprovalInput
    >({
      query: ({ bookingId, status, approvedPrice, notes }) => ({
        url: `/admin/bookings/${bookingId}/price-approvals`,
        method: "POST",
        body: {
          status,
          ...(approvedPrice !== undefined ? { approvedPrice } : {}),
          ...(notes ? { notes } : {}),
        },
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
        "AdminReport",
      ],
    }),

    getAdminPendingReservations: builder.query<
      AdminApiResponse<AdminPendingReservationsResponse>,
      { page?: number; limit?: number; search?: string; paymentStatus?: string } | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.search) queryParams.search = params.search;
        if (params?.paymentStatus) queryParams.paymentStatus = params.paymentStatus;

        return {
          url: "/admin/bookings/pending",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((b) => ({
                type: "Booking" as const,
                id: b.id,
              })),
              { type: "Booking", id: "LIST" },
            ]
          : [{ type: "Booking", id: "LIST" }],
    }),

    reviewAdminPendingReservation: builder.mutation<
      AdminApiResponse<PendingReservationRecord>,
      ReviewPendingReservationInput
    >({
      query: ({ bookingId, action, notes, approvedDiscountValue, rejectionReason }) => ({
        url: `/admin/bookings/pending/${bookingId}/review`,
        method: "POST",
        body: {
          action,
          notes,
          approvedDiscountValue,
          rejectionReason,
        },
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
        { type: "Booking", id: "STAFF_LIST" },
        { type: "Booking", id: "STAFF_CREATED_LIST" },
        "AdminReport",
        "AdminDiscount",
      ],
    }),

    getAdminBookingHistory: builder.query<
      AdminApiResponse<BookingHistoryListResponse>,
      { bookingId: string; page?: number; limit?: number }
    >({
      query: ({ bookingId, page, limit }) => {
        const params: Record<string, number> = {};
        if (page !== undefined) params.page = page;
        if (limit !== undefined) params.limit = limit;
        return {
          url: `/admin/bookings/${bookingId}/history`,
          method: "GET",
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      providesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
      ],
    }),

    getStaffBookingHistory: builder.query<
      AdminApiResponse<BookingHistoryListResponse>,
      { bookingId: string; page?: number; limit?: number }
    >({
      query: ({ bookingId, page, limit }) => {
        const params: Record<string, number> = {};
        if (page !== undefined) params.page = page;
        if (limit !== undefined) params.limit = limit;
        return {
          url: `/staff/operations/bookings/${bookingId}/history`,
          method: "GET",
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      providesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "STAFF_LIST" },
      ],
    }),

    amendStaffBooking: builder.mutation<
      AdminApiResponse<StaffBookingRecord>,
      AmendStaffBookingInput
    >({
      query: ({ bookingId, ...body }) => ({
        url: `/staff/bookings/${bookingId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
        { type: "Booking", id: "STAFF_LIST" },
        { type: "Booking", id: "STAFF_CREATED_LIST" },
        "AdminReport",
      ],
    }),

    cancelStaffBooking: builder.mutation<
      AdminApiResponse<StaffBookingRecord>,
      CancelStaffBookingInput
    >({
      query: ({ bookingId, reason }) => ({
        url: `/staff/bookings/${bookingId}/cancel`,
        method: "POST",
        body: reason ? { reason } : {},
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Booking", id: bookingId },
        { type: "Booking", id: "LIST" },
        { type: "Booking", id: "STAFF_LIST" },
        { type: "Booking", id: "STAFF_CREATED_LIST" },
        "AdminReport",
      ],
    }),

    getGlobalActivityHistory: builder.query<
      AdminApiResponse<GlobalActivityHistoryResponse>,
      GetGlobalActivityHistoryParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.bookingId) queryParams.bookingId = params.bookingId;
        if (params?.actorId) queryParams.actorId = params.actorId;
        if (params?.action) queryParams.action = params.action;
        if (params?.startDate) queryParams.startDate = params.startDate;
        if (params?.endDate) queryParams.endDate = params.endDate;
        if (params?.search) queryParams.search = params.search;

        return {
          url: "/admin/activity-history",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: [{ type: "Booking", id: "GLOBAL_ACTIVITY_HISTORY" }],
    }),

    // Users Management Endpoints
    getStaffCustomers: builder.query<
      AdminApiResponse<AdminUserListResponse>,
      { page?: number; limit?: number; search?: string } | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();

        return {
          url: "/staff/customers",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((user) => ({
                type: "User" as const,
                id: user.id,
              })),
              { type: "User" as const, id: "STAFF_CUSTOMERS_LIST" },
            ]
          : [{ type: "User" as const, id: "STAFF_CUSTOMERS_LIST" }],
    }),

    getAdminUsers: builder.query<
      AdminApiResponse<AdminUserListResponse>,
      GetAdminUsersParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
        if (params?.role) queryParams.role = params.role;
        if (params?.status) queryParams.status = params.status;

        return {
          url: "/admin/users",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((user) => ({
                type: "User" as const,
                id: user.id,
              })),
              { type: "User" as const, id: "LIST" },
            ]
          : [{ type: "User" as const, id: "LIST" }],
    }),

    getAdminUserById: builder.query<
      AdminApiResponse<AdminUserRecord>,
      string
    >({
      query: (userId) => ({
        url: `/admin/users/${userId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, userId) => [
        { type: "User", id: userId },
      ],
    }),

    getAdminAgents: builder.query<
      AdminApiResponse<{ items: AdminUserRecord[]; total: number }>,
      { page?: number; limit?: number; search?: string } | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        if (params?.search) queryParams.search = params.search;
        return {
          url: "/admin/agents",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: [{ type: "User", id: "AGENTS_LIST" }],
    }),

    getAdminAgentById: builder.query<
      AdminApiResponse<AdminUserRecord>,
      string
    >({
      query: (agentId) => ({
        url: `/admin/agents/${agentId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, agentId) => [
        { type: "User", id: agentId },
      ],
    }),

    createAdminAgent: builder.mutation<
      AdminApiResponse<AdminUserRecord>,
      CreateAdminAgentInput
    >({
      query: (input) => ({
        url: "/admin/agents",
        method: "POST",
        body: input,
      }),
      invalidatesTags: [{ type: "User", id: "LIST" }],
    }),

    createAdminStaff: builder.mutation<
      AdminApiResponse<AdminUserRecord>,
      CreateAdminStaffInput
    >({
      query: (input) => ({
        url: "/admin/staff",
        method: "POST",
        body: input,
      }),
      invalidatesTags: [
        { type: "User", id: "LIST" },
        { type: "User", id: "STAFF_LIST" },
      ],
    }),

    updateAdminUser: builder.mutation<
      AdminApiResponse<AdminUserRecord>,
      UpdateAdminUserInput
    >({
      query: ({ userId, ...body }) => ({
        url: `/admin/users/${userId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { userId }) => [
        { type: "User", id: userId },
        { type: "User", id: "LIST" },
        { type: "User", id: "STAFF_LIST" },
      ],
    }),

    updateAdminAgent: builder.mutation<
      AdminApiResponse<AdminUserRecord>,
      UpdateAdminAgentInput
    >({
      query: ({ agentId, ...body }) => ({
        url: `/admin/agents/${agentId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { agentId }) => [
        { type: "User", id: agentId },
        { type: "User", id: "LIST" },
      ],
    }),

    deleteAdminUser: builder.mutation<
      AdminApiResponse<AdminUserRecord>,
      string
    >({
      query: (userId) => ({
        url: `/admin/users/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, userId) => [
        { type: "User", id: userId },
        { type: "User", id: "LIST" },
        { type: "User", id: "STAFF_LIST" },
      ],
    }),

    resendStaffInvitation: builder.mutation<
      AdminApiResponse<void>,
      string
    >({
      query: (staffId) => ({
        url: `/admin/staff/${staffId}/resend-invitation`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, staffId) => [
        { type: "User", id: staffId },
        { type: "User", id: "LIST" },
        { type: "User", id: "STAFF_LIST" },
      ],
    }),

    resendUserInvitation: builder.mutation<
      AdminApiResponse<void>,
      string
    >({
      query: (userId) => ({
        url: `/admin/users/${userId}/resend-invitation`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, userId) => [
        { type: "User", id: userId },
        { type: "User", id: "LIST" },
        { type: "User", id: "STAFF_LIST" },
      ],
    }),

    // Permissions Management Endpoints
    getAdminPermissions: builder.query<
      AdminApiResponse<PermissionCatalogData>,
      void
    >({
      query: () => ({
        url: "/admin/permissions",
        method: "GET",
      }),
      providesTags: ["AdminPermission"],
      keepUnusedDataFor: 300,
    }),

    getStaffPermissions: builder.query<
      AdminApiResponse<StaffPermissionsData>,
      string
    >({
      query: (staffId) => ({
        url: `/admin/staff/${staffId}/permissions`,
        method: "GET",
      }),
      providesTags: (_result, _error, staffId) => [
        { type: "AdminPermission", id: staffId },
      ],
      keepUnusedDataFor: 60,
    }),

    updateStaffPermissions: builder.mutation<
      AdminApiResponse<StaffPermissionsData>,
      UpdateStaffPermissionsInput
    >({
      query: ({ staffId, permissions }) => ({
        url: `/admin/staff/${staffId}/permissions`,
        method: "PUT",
        body: { permissions },
      }),
      invalidatesTags: (_result, _error, { staffId }) => [
        "AdminPermission",
        { type: "AdminPermission", id: staffId },
        "User",
      ],
    }),

    getEffectivePermissions: builder.query<
      AdminApiResponse<EffectivePermissionsData>,
      void
    >({
      query: () => ({
        url: "/auth/me/permissions",
        method: "GET",
      }),
      providesTags: ["AdminPermission", "Auth"],
      keepUnusedDataFor: 60,
    }),

    // Payment Management Endpoints
    getAdminPayments: builder.query<
      AdminApiResponse<AdminPaymentListResponse>,
      GetAdminPaymentsParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page !== undefined) queryParams.page = params.page;
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.status) queryParams.status = params.status;
        if (params?.method) queryParams.method = params.method;
        if (params?.bookingId) queryParams.bookingId = params.bookingId;
        if (params?.customerId) queryParams.customerId = params.customerId;
        if (params?.agentId) queryParams.agentId = params.agentId;
        if (params?.source) queryParams.source = params.source;
        return {
          url: "/admin/payments",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map((p) => ({
                type: "AdminPayment" as const,
                id: p.id,
              })),
              { type: "AdminPayment", id: "LIST" },
            ]
          : [{ type: "AdminPayment", id: "LIST" }],
    }),

    getAdminPaymentById: builder.query<
      AdminApiResponse<AdminPaymentRecord>,
      string
    >({
      query: (paymentId) => ({
        url: `/admin/payments/${paymentId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, paymentId) => [
        { type: "AdminPayment", id: paymentId },
      ],
    }),

    verifyAdminPayment: builder.mutation<
      AdminApiResponse<AdminPaymentRecord>,
      { paymentId: string; input: VerifyPaymentInput }
    >({
      query: ({ paymentId, input }) => ({
        url: `/admin/payments/${paymentId}/verify`,
        method: "POST",
        body: input,
      }),
      invalidatesTags: (_result, _error, { paymentId }) => [
        { type: "AdminPayment", id: paymentId },
        { type: "AdminPayment", id: "LIST" },
        "AdminReport",
        "Booking",
        "AgentCommissions",
        "AdminCommissions",
      ],
    }),

    recordAdminPayment: builder.mutation<
      AdminApiResponse<AdminPaymentRecord>,
      { paymentId: string; input: RecordPaymentInput }
    >({
      query: ({ paymentId, input }) => ({
        url: `/admin/payments/${paymentId}/record`,
        method: "POST",
        body: input,
      }),
      invalidatesTags: (_result, _error, { paymentId }) => [
        { type: "AdminPayment", id: paymentId },
        { type: "AdminPayment", id: "LIST" },
        "AdminReport",
        "Booking",
        "AgentCommissions",
        "AdminCommissions",
      ],
    }),

    // Commission Management Endpoints
    getAdminCommissions: builder.query<
      AdminApiResponse<AdminCommissionsListResponse>,
      GetAdminCommissionsParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        if (params?.status && (params.status as string) !== "ALL") queryParams.status = params.status;
        if (params?.agentId) queryParams.agentId = params.agentId;
        if (params?.bookingId) queryParams.bookingId = params.bookingId;

        return {
          url: "/admin/commissions",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: (result) =>
        result?.data?.items
          ? [
              ...result.data.items.map(({ id }) => ({
                type: "AdminCommissions" as const,
                id,
              })),
              { type: "AdminCommissions", id: "LIST" },
            ]
          : [{ type: "AdminCommissions", id: "LIST" }],
    }),

    getAdminCommissionById: builder.query<
      AdminApiResponse<AdminCommissionDetail>,
      string
    >({
      query: (commissionId) => ({
        url: `/admin/commissions/${commissionId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, commissionId) => [
        { type: "AdminCommissions", id: commissionId },
      ],
    }),

    adjustAdminCommission: builder.mutation<
      AdminApiResponse<AdminCommissionDetail>,
      { commissionId: string; input: AdjustCommissionInput }
    >({
      query: ({ commissionId, input }) => ({
        url: `/admin/commissions/${commissionId}`,
        method: "PATCH",
        body: input,
      }),
      invalidatesTags: (_result, _error, { commissionId }) => [
        { type: "AdminCommissions", id: commissionId },
        { type: "AdminCommissions", id: "LIST" },
        "AdminReport",
        "AgentCommissions",
        "Booking",
      ],
    }),

    getAdminCommissionRules: builder.query<
      AdminApiResponse<AdminCommissionRulesResponse>,
      GetAdminCommissionRulesParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        if (params?.status) queryParams.status = params.status;

        return {
          url: "/admin/commission-rules",
          method: "GET",
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      providesTags: ["AdminCommissionRule", "AdminCommissions"],
    }),

    getAdminCommissionRuleById: builder.query<
      AdminApiResponse<AdminCommissionRule>,
      string
    >({
      query: (policyId) => ({
        url: `/admin/commission-rules/${policyId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "AdminCommissionRule", id }],
    }),

    createDraftCommissionPolicy: builder.mutation<
      AdminApiResponse<AdminCommissionRule>,
      CreateCommissionPolicyInput
    >({
      query: (input) => ({
        url: "/admin/commission-rules",
        method: "POST",
        body: input,
      }),
      invalidatesTags: ["AdminCommissionRule", "AdminCommissions"],
    }),

    updateCommissionPolicy: builder.mutation<
      AdminApiResponse<AdminCommissionRule>,
      { policyId: string; input: UpdateCommissionPolicyInput }
    >({
      query: ({ policyId, input }) => ({
        url: `/admin/commission-rules/${policyId}`,
        method: "PATCH",
        body: input,
      }),
      invalidatesTags: (_result, _error, { policyId }) => [
        { type: "AdminCommissionRule", id: policyId },
        "AdminCommissionRule",
        "AdminCommissions",
      ],
    }),

    publishCommissionPolicy: builder.mutation<
      AdminApiResponse<AdminCommissionRule>,
      string
    >({
      query: (policyId) => ({
        url: `/admin/commission-rules/${policyId}/publish`,
        method: "POST",
      }),
      invalidatesTags: [
        "AdminCommissionRule",
        "AdminCommissions",
        "AdminReport",
      ],
    }),

    deactivateCommissionPolicy: builder.mutation<
      AdminApiResponse<AdminCommissionRule>,
      string
    >({
      query: (policyId) => ({
        url: `/admin/commission-rules/${policyId}/deactivate`,
        method: "POST",
      }),
      invalidatesTags: [
        "AdminCommissionRule",
        "AdminCommissions",
        "AdminReport",
      ],
    }),

    archiveCommissionPolicy: builder.mutation<
      AdminApiResponse<AdminCommissionRule>,
      string
    >({
      query: (policyId) => ({
        url: `/admin/commission-rules/${policyId}/archive`,
        method: "POST",
      }),
      invalidatesTags: ["AdminCommissionRule", "AdminCommissions"],
    }),

    deleteCommissionPolicy: builder.mutation<
      AdminApiResponse<{ id: string; deleted: boolean }>,
      string
    >({
      query: (policyId) => ({
        url: `/admin/commission-rules/${policyId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminCommissionRule", "AdminCommissions"],
    }),

    createCommissionPolicyRevision: builder.mutation<
      AdminApiResponse<AdminCommissionRule>,
      { policyId: string; input?: { rateType?: string; rateValue?: number } }
    >({
      query: ({ policyId, input }) => ({
        url: `/admin/commission-rules/${policyId}/revision`,
        method: "POST",
        body: input || {},
      }),
      invalidatesTags: ["AdminCommissionRule", "AdminCommissions"],
    }),

    disablePlatformCommission: builder.mutation<
      AdminApiResponse<{ disabled: boolean; deactivatedCount: number }>,
      void
    >({
      query: () => ({
        url: "/admin/commission-rules/disable",
        method: "POST",
      }),
      invalidatesTags: [
        "AdminCommissionRule",
        "AdminCommissions",
        "AdminReport",
      ],
    }),

    configureAdminCommissionRule: builder.mutation<
      AdminApiResponse<AdminCommissionRule>,
      ConfigureCommissionRuleInput
    >({
      query: (input) => ({
        url: "/admin/commission-rules",
        method: "PUT",
        body: input,
      }),
      invalidatesTags: [
        "AdminCommissionRule",
        "AdminCommissions",
        "AdminReport",
      ],
    }),

    getAdminCommissionsReport: builder.query<
      AdminApiResponse<AdminCommissionsReportData>,
      AdminReportFiltersQuery | void
    >({
      query: (filters) => ({
        url: "/admin/reports/commissions",
        method: "GET",
        params: filters || undefined,
      }),
      providesTags: ["AdminReport", "AdminCommissions"],
      keepUnusedDataFor: 300,
    }),

    // System Settings Endpoints
    getAdminSettings: builder.query<
      AdminApiResponse<SystemSettingsOverview>,
      void
    >({
      query: () => ({
        url: "/admin/settings",
        method: "GET",
      }),
      providesTags: ["AdminSetting"],
    }),

    updateAdminGeneralSettings: builder.mutation<
      AdminApiResponse<SystemSettingsOverview>,
      UpdateGeneralSettingsInput
    >({
      query: (body) => ({
        url: "/admin/settings/general",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    updateAdminPaymentSettings: builder.mutation<
      AdminApiResponse<SystemSettingsOverview>,
      UpdatePaymentSettingsInput
    >({
      query: (body) => ({
        url: "/admin/settings/payment",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    updateAdminWebhookSettings: builder.mutation<
      AdminApiResponse<SystemSettingsOverview>,
      UpdateWebhookSettingsInput
    >({
      query: (body) => ({
        url: "/admin/settings/webhook",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    updateAdminCloudinarySettings: builder.mutation<
      AdminApiResponse<SystemSettingsOverview>,
      UpdateCloudinarySettingsInput
    >({
      query: (body) => ({
        url: "/admin/settings/cloudinary",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    testAdminCloudinaryConnection: builder.mutation<
      AdminApiResponse<TestConnectionResult>,
      void
    >({
      query: () => ({
        url: "/admin/settings/cloudinary/test",
        method: "POST",
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    updateAdminSmtpSettings: builder.mutation<
      AdminApiResponse<SystemSettingsOverview>,
      UpdateSmtpSettingsInput
    >({
      query: (body) => ({
        url: "/admin/settings/smtp",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    testAdminSmtpConnection: builder.mutation<
      AdminApiResponse<TestConnectionResult>,
      void
    >({
      query: () => ({
        url: "/admin/settings/smtp/test",
        method: "POST",
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    sendAdminTestEmail: builder.mutation<
      AdminApiResponse<SendTestEmailResult>,
      SendTestEmailInput
    >({
      query: (body) => ({
        url: "/admin/settings/smtp/send-test",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),

    // Staff Discount & Admin Approval Endpoints
    createStaffDiscountRequest: builder.mutation<
      AdminApiResponse<StaffDiscountRequestRecord>,
      CreateStaffDiscountRequestInput
    >({
      query: ({ bookingId, ...body }) => ({
        url: `/staff/bookings/${bookingId}/discount-requests`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminDiscount", "Booking"],
    }),

    getAdminDiscounts: builder.query<
      AdminApiResponse<StaffDiscountListResponse>,
      ListStaffDiscountRequestsQuery | void
    >({
      query: (params) => ({
        url: "/admin/discounts",
        method: "GET",
        params: params || undefined,
      }),
      providesTags: ["AdminDiscount"],
    }),

    getAdminDiscountsSummary: builder.query<
      AdminApiResponse<StaffDiscountSummaryResponse>,
      void
    >({
      query: () => ({
        url: "/admin/discounts/summary",
        method: "GET",
      }),
      providesTags: ["AdminDiscount"],
    }),

    reviewAdminDiscount: builder.mutation<
      AdminApiResponse<StaffDiscountRequestRecord>,
      ReviewStaffDiscountRequestInput
    >({
      query: ({ requestId, ...body }) => ({
        url: `/admin/discounts/${requestId}/review`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminDiscount", "Booking"],
    }),
    getCheckoutPaymentMethods: builder.query<{ success: boolean; data: Record<string, unknown> }, void>({
      query: () => "/admin/settings/checkout-payment-methods",
      providesTags: ["AdminSetting"],
    }),
    updateCheckoutPaymentMethods: builder.mutation<
      { success: boolean; data: Record<string, unknown> },
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/admin/settings/checkout-payment-methods",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSetting"],
    }),
    addAdminBookingPayment: builder.mutation<
      { success: boolean; data: Record<string, unknown> },
      { bookingId: string; body: Record<string, unknown> }
    >({
      query: ({ bookingId, body }) => ({
        url: `/admin/bookings/${bookingId}/payments`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Booking", "AdminPayment"],
    }),
    addStaffBookingPayment: builder.mutation<
      { success: boolean; data: Record<string, unknown> },
      { bookingId: string; body: Record<string, unknown> }
    >({
      query: ({ bookingId, body }) => ({
        url: `/staff/bookings/${bookingId}/payments`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Booking", "AdminPayment"],
    }),
    upsertManualPaymentLink: builder.mutation<
      { success: boolean; data: Record<string, unknown> },
      { bookingId: string; body: Record<string, unknown> }
    >({
      query: ({ bookingId, body }) => ({
        url: `/admin/bookings/${bookingId}/manual-payment-link`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Booking"],
    }),
    getAdminTourCategories: builder.query<
      {
        success: boolean;
        data: Array<{
          id: string;
          slug: string;
          name: string;
          usageCount?: number;
          createdAt: string;
          updatedAt: string;
          showOnHomepage?: boolean;
          homepageOrder?: number;
          homepageTitle?: string;
          homepageDescription?: string;
          homepageImage?: string;
          destinationId?: string | null;
          destination?: {
            id: string;
            name: string;
            slug: string;
            isPublished: boolean;
            heroImage?: string;
            description?: string;
          } | null;
        }>;
      },
      void
    >({
      query: () => ({
        url: "/admin/tour-categories",
        method: "GET",
      }),
      providesTags: ["Category"],
    }),
    createAdminTourCategory: builder.mutation<
      {
        success: boolean;
        created?: boolean;
        data: {
          id: string;
          slug: string;
          name: string;
          createdAt: string;
          updatedAt: string;
        };
      },
      { name: string }
    >({
      query: (body) => ({
        url: "/admin/tour-categories",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Category", "Tour"],
    }),
    renameAdminTourCategory: builder.mutation<
      {
        success: boolean;
        data: {
          id: string;
          slug: string;
          name: string;
          createdAt: string;
          updatedAt: string;
        };
      },
      { categoryId: string; name: string }
    >({
      query: ({ categoryId, name }) => ({
        url: `/admin/tour-categories/${categoryId}`,
        method: "PATCH",
        body: { name },
      }),
      invalidatesTags: ["Category", "Tour", "AdminService"],
    }),
    deleteAdminTourCategory: builder.mutation<
      {
        success: boolean;
        data: {
          deleted: { id: string; slug: string; name: string };
          affectedToursCount: number;
        };
      },
      { categoryId: string }
    >({
      query: ({ categoryId }) => ({
        url: `/admin/tour-categories/${categoryId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Category", "HomepageCategory", "Tour", "AdminService"],
    }),
    updateAdminCategoryHomepage: builder.mutation<
      {
        success: boolean;
        data: {
          id: string;
          slug: string;
          name: string;
          showOnHomepage?: boolean;
          homepageTitle?: string;
          homepageDescription?: string;
          homepageImage?: string;
          destinationId?: string | null;
          destination?: {
            id: string;
            name: string;
            slug: string;
            isPublished: boolean;
            heroImage?: string;
            description?: string;
          } | null;
          createdAt: string;
          updatedAt: string;
        };
      },
      {
        categoryId: string;
        body: {
          showOnHomepage?: boolean;
          homepageTitle?: string;
          homepageDescription?: string;
          homepageImage?: string;
          destinationId?: string | null;
        };
      }
    >({
      query: ({ categoryId, body }) => ({
        url: `/admin/tour-categories/${categoryId}/homepage`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Category", "HomepageCategory"],
    }),
    reorderAdminHomepageCategories: builder.mutation<
      { success: boolean; data: unknown[] },
      { categoryIds: string[] }
    >({
      query: (body) => ({
        url: "/admin/tour-categories/homepage-order",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Category", "HomepageCategory"],
    }),
    getAdminHomepageExperienceSection: builder.query<
      {
        success: boolean;
        data: { eyebrow: string; heading: string; description: string };
      },
      void
    >({
      query: () => ({
        url: "/admin/homepage-experience-section",
        method: "GET",
      }),
      providesTags: ["HomepageCategory"],
    }),
    updateAdminHomepageExperienceSection: builder.mutation<
      {
        success: boolean;
        data: { eyebrow: string; heading: string; description: string };
      },
      { eyebrow?: string; heading?: string; description?: string }
    >({
      query: (body) => ({
        url: "/admin/homepage-experience-section",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["HomepageCategory"],
    }),
    getAdminMinimalTours: builder.query<
      {
        success: boolean;
        data: {
          items: Array<{ id: string; name: string; status: string }>;
          pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
            nextCursor?: string | null;
            hasMore?: boolean;
          };
        };
      },
      {
        page?: number;
        limit?: number;
        cursor?: string;
        search?: string;
        status?: "PUBLISHED" | "DRAFT" | "UNPUBLISHED" | "ALL";
        ids?: string;
      } | void
    >({
      query: (params) => ({
        url: "/admin/tours/minimal",
        method: "GET",
        params: params || undefined,
      }),
      providesTags: ["AdminService"],
    }),
    getAdminTourDestinations: builder.query<
      {
        success: boolean;
        data: Array<{
          id: string;
          name: string;
          slug: string;
          description: string;
          seoTitle: string;
          metaDescription: string;
          heroImage: string;
          isPublished: boolean;
          tourIds: string[];
          tourCount: number;
          publishedTourCount: number;
          createdAt: string;
          updatedAt: string;
        }>;
      },
      { publishedOnly?: boolean; minimal?: boolean } | void
    >({
      query: (params) => ({
        url: "/admin/tour-destinations",
        method: "GET",
        params: params || undefined,
      }),
      providesTags: ["AdminService"],
    }),
    createAdminTourDestination: builder.mutation<
      {
        success: boolean;
        data: {
          id: string;
          name: string;
          slug: string;
          description: string;
          seoTitle: string;
          metaDescription: string;
          heroImage: string;
          isPublished: boolean;
          tourIds: string[];
          tourCount: number;
          publishedTourCount: number;
          createdAt: string;
          updatedAt: string;
        };
      },
      {
        name: string;
        slug?: string;
        description?: string;
        seoTitle?: string;
        metaDescription?: string;
        heroImage?: string;
        isPublished?: boolean;
        tourIds?: string[];
      }
    >({
      query: (body) => ({
        url: "/admin/tour-destinations",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminService"],
    }),
    updateAdminTourDestination: builder.mutation<
      {
        success: boolean;
        data: {
          id: string;
          name: string;
          slug: string;
          description: string;
          seoTitle: string;
          metaDescription: string;
          heroImage: string;
          isPublished: boolean;
          tourIds: string[];
          tourCount: number;
          publishedTourCount: number;
          createdAt: string;
          updatedAt: string;
        };
      },
      {
        destinationId: string;
        body: {
          name?: string;
          slug?: string;
          description?: string;
          seoTitle?: string;
          metaDescription?: string;
          heroImage?: string;
          isPublished?: boolean;
          tourIds?: string[];
        };
      }
    >({
      query: ({ destinationId, body }) => ({
        url: `/admin/tour-destinations/${destinationId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AdminService", "HomepageCategory", "Category"],
    }),
    deleteAdminTourDestination: builder.mutation<
      {
        success: boolean;
        data: { deleted: { id: string; slug: string; name: string } };
      },
      { destinationId: string }
    >({
      query: ({ destinationId }) => ({
        url: `/admin/tour-destinations/${destinationId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminService", "HomepageCategory", "Category"],
    }),
  }),
});

export const {
  useGetAdminRevenueReportQuery,
  useLazyGetAdminRevenueReportQuery,
  useGetAdminBookingsReportQuery,
  useLazyGetAdminBookingsReportQuery,
  useGetAdminPaymentsReportQuery,
  useLazyGetAdminPaymentsReportQuery,
  useGetAdminServicesReportQuery,
  useLazyGetAdminServicesReportQuery,
  useGetAdminServicesQuery,
  useLazyGetAdminServicesQuery,
  useGetAdminServiceByIdQuery,
  useLazyGetAdminServiceByIdQuery,
  useCreateAdminServiceMutation,
  useUpdateAdminServiceMutation,
  useUpdateAdminServiceStatusMutation,
  useUpdateAdminServiceFeaturedMutation,
  useBulkUpdateAdminServiceStatusMutation,
  useDeleteAdminServiceMutation,
  useGetAdminServicePricingQuery,
  useLazyGetAdminServicePricingQuery,
  useUpdateAdminServicePricingMutation,
  useGetAdminServiceAvailabilityQuery,
  useLazyGetAdminServiceAvailabilityQuery,
  useUpdateAdminServiceAvailabilityMutation,
  // Package Management Hooks
  useGetAdminServicePackagesQuery,
  useLazyGetAdminServicePackagesQuery,
  useCreateAdminServicePackageMutation,
  useUpdateAdminServicePackageMutation,
  useDeleteAdminServicePackageMutation,
  // Time Slot Management Hooks
  useGetAdminServiceTimeSlotsQuery,
  useLazyGetAdminServiceTimeSlotsQuery,
  useCreateAdminServiceTimeSlotMutation,
  useUpdateAdminServiceTimeSlotMutation,
  useDeleteAdminServiceTimeSlotMutation,
  // Pickup Zone Management Hooks
  useGetAdminPickupZonesQuery,
  useLazyGetAdminPickupZonesQuery,
  useCreateAdminPickupZoneMutation,
  useUpdateAdminPickupZoneMutation,
  useDeleteAdminPickupZoneMutation,
  useGetAdminOperationsBookingsQuery,
  useLazyGetAdminOperationsBookingsQuery,
  useGetAdminStaffQuery,
  useLazyGetAdminStaffQuery,
  useAssignBookingStaffMutation,
  useUpdateBookingFulfillmentStatusMutation,
  useReviewBookingPriceApprovalMutation,
  useGetAdminPendingReservationsQuery,
  useLazyGetAdminPendingReservationsQuery,
  useReviewAdminPendingReservationMutation,
  useGetAdminBookingHistoryQuery,
  useLazyGetAdminBookingHistoryQuery,
  // Operations Schedule Hooks
  useGetOperationsScheduleQuery,
  useLazyGetOperationsScheduleQuery,
  // Staff Portal Hooks
  useGetStaffCreatedBookingsQuery,
  useLazyGetStaffCreatedBookingsQuery,
  useGetStaffOperationsBookingsQuery,
  useLazyGetStaffOperationsBookingsQuery,
  useGetStaffOperationsBookingByIdQuery,
  useLazyGetStaffOperationsBookingByIdQuery,
  useUpdateStaffBookingFulfillmentStatusMutation,
  useCreateStaffBookingMutation,
  useGenerateStaffPaymentLinkMutation,
  useGetStaffBookingHistoryQuery,
  useLazyGetStaffBookingHistoryQuery,
  useAmendStaffBookingMutation,
  useCancelStaffBookingMutation,
  useGetGlobalActivityHistoryQuery,
  useLazyGetGlobalActivityHistoryQuery,
  // User Management Hooks
  useGetAdminUsersQuery,
  useLazyGetAdminUsersQuery,
  useGetAdminUserByIdQuery,
  useLazyGetAdminUserByIdQuery,
  useGetAdminAgentsQuery,
  useLazyGetAdminAgentsQuery,
  useGetAdminAgentByIdQuery,
  useLazyGetAdminAgentByIdQuery,
  useCreateAdminAgentMutation,
  useCreateAdminStaffMutation,
  useUpdateAdminUserMutation,
  useUpdateAdminAgentMutation,
  useDeleteAdminUserMutation,
  useResendStaffInvitationMutation,
  useResendUserInvitationMutation,
  // Staff Permission Hooks
  useGetAdminPermissionsQuery,
  useLazyGetAdminPermissionsQuery,
  useGetStaffPermissionsQuery,
  useLazyGetStaffPermissionsQuery,
  useUpdateStaffPermissionsMutation,
  useGetEffectivePermissionsQuery,
  useLazyGetEffectivePermissionsQuery,
  // Payment Management Hooks
  useGetAdminPaymentsQuery,
  useLazyGetAdminPaymentsQuery,
  useGetAdminPaymentByIdQuery,
  useLazyGetAdminPaymentByIdQuery,
  useVerifyAdminPaymentMutation,
  useRecordAdminPaymentMutation,
  // Commission Management Hooks
  useGetAdminCommissionsQuery,
  useLazyGetAdminCommissionsQuery,
  useGetAdminCommissionByIdQuery,
  useLazyGetAdminCommissionByIdQuery,
  useAdjustAdminCommissionMutation,
  useGetAdminCommissionRulesQuery,
  useLazyGetAdminCommissionRulesQuery,
  useGetAdminCommissionRuleByIdQuery,
  useLazyGetAdminCommissionRuleByIdQuery,
  useCreateDraftCommissionPolicyMutation,
  useUpdateCommissionPolicyMutation,
  usePublishCommissionPolicyMutation,
  useDeactivateCommissionPolicyMutation,
  useArchiveCommissionPolicyMutation,
  useDeleteCommissionPolicyMutation,
  useCreateCommissionPolicyRevisionMutation,
  useDisablePlatformCommissionMutation,
  useConfigureAdminCommissionRuleMutation,
  useGetAdminCommissionsReportQuery,
  useLazyGetAdminCommissionsReportQuery,
  // System Settings Hooks
  useGetAdminSettingsQuery,
  useLazyGetAdminSettingsQuery,
  useUpdateAdminGeneralSettingsMutation,
  useUpdateAdminPaymentSettingsMutation,
  useUpdateAdminWebhookSettingsMutation,
  useUpdateAdminCloudinarySettingsMutation,
  useTestAdminCloudinaryConnectionMutation,
  useUpdateAdminSmtpSettingsMutation,
  useTestAdminSmtpConnectionMutation,
  useSendAdminTestEmailMutation,
  // Staff Customers Hooks
  useGetStaffCustomersQuery,
  useLazyGetStaffCustomersQuery,
  // Discount Management Hooks
  useCreateStaffDiscountRequestMutation,
  useGetAdminDiscountsQuery,
  useLazyGetAdminDiscountsQuery,
  useGetAdminDiscountsSummaryQuery,
  useLazyGetAdminDiscountsSummaryQuery,
  useReviewAdminDiscountMutation,
  // Simple Product Builder Hooks
  useGetOrCreateServiceRevisionMutation,
  useSaveServiceRevisionMutation,
  usePublishServiceRevisionMutation,
  useDiscardServiceRevisionMutation,
  useArchiveAdminServiceMutation,
  useRestoreAdminServiceMutation,
  useGetGlobalPickupZonesQuery,
  useCreateGlobalPickupZoneMutation,
  useUpdateGlobalPickupZoneMutation,
  useReorderGlobalPickupZonesMutation,
  useRestoreDefaultGlobalPickupZonesMutation,
  useSetServicePickupAssignmentsMutation,
  useGetCheckoutPaymentMethodsQuery,
  useUpdateCheckoutPaymentMethodsMutation,
  useAddAdminBookingPaymentMutation,
  useAddStaffBookingPaymentMutation,
  useUpsertManualPaymentLinkMutation,
  useGetAdminBookingByIdQuery,
  useGetStaffBookingByIdQuery,
  useGetAdminTourCategoriesQuery,
  useCreateAdminTourCategoryMutation,
  useRenameAdminTourCategoryMutation,
  useDeleteAdminTourCategoryMutation,
  useUpdateAdminCategoryHomepageMutation,
  useReorderAdminHomepageCategoriesMutation,
  useGetAdminHomepageExperienceSectionQuery,
  useUpdateAdminHomepageExperienceSectionMutation,
  useGetAdminMinimalToursQuery,
  useLazyGetAdminMinimalToursQuery,
  useGetAdminTourDestinationsQuery,
  useCreateAdminTourDestinationMutation,
  useUpdateAdminTourDestinationMutation,
  useDeleteAdminTourDestinationMutation,
} = adminApi;

export * from "../types/admin";
export * from "../types/admin-settings";
export * from "../types/product-builder";
export * from "@/features/operations/types/operations";


