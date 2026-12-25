import { baseApi } from "@/lib/api/base-api";
import type {
  AccountingQueryParams,
  AccountingSummaryResponse,
  DailyAccountingResponse,
  OperatorPayablesResponse,
  AccountingReconciliationResponse,
  ListOperatorPaymentsResponse,
  OperatorPaymentRecord,
  CreateOperatorPaymentPayload,
} from "../types/accounting";

const buildQueryString = (params: Record<string, string | number | undefined>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
};

export const accountingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAccountingSummary: builder.query<
      { success: boolean; data: AccountingSummaryResponse },
      AccountingQueryParams
    >({
      query: (params) => `/admin/accounting/summary${buildQueryString(params as Record<string, string | number | undefined>)}`,
      providesTags: ["AdminPayment", "Booking"],
    }),
    getDailyAccounting: builder.query<
      { success: boolean; data: DailyAccountingResponse },
      AccountingQueryParams
    >({
      query: (params) => `/admin/accounting/daily${buildQueryString(params as Record<string, string | number | undefined>)}`,
      providesTags: ["AdminPayment", "Booking"],
    }),
    getOperatorPayables: builder.query<
      { success: boolean; data: OperatorPayablesResponse },
      AccountingQueryParams
    >({
      query: (params) => `/admin/accounting/operator-payables${buildQueryString(params as Record<string, string | number | undefined>)}`,
      providesTags: ["AdminPayment", "Booking"],
    }),
    getAccountingReconciliation: builder.query<
      { success: boolean; data: AccountingReconciliationResponse },
      AccountingQueryParams
    >({
      query: (params) => `/admin/accounting/reconciliation${buildQueryString(params as Record<string, string | number | undefined>)}`,
      providesTags: ["AdminPayment", "Booking"],
    }),
    getOperatorPayments: builder.query<
      { success: boolean; data: ListOperatorPaymentsResponse },
      { operatorId?: string; status?: "COMPLETED" | "VOIDED"; from?: string; to?: string; page?: number; limit?: number }
    >({
      query: (params) => `/admin/operator-payments${buildQueryString(params as Record<string, string | number | undefined>)}`,
      providesTags: ["AdminPayment"],
    }),
    recordOperatorPayment: builder.mutation<
      { success: boolean; data: OperatorPaymentRecord; message?: string },
      CreateOperatorPaymentPayload
    >({
      query: (body) => ({
        url: "/admin/operator-payments",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminPayment", "Booking"],
    }),
    voidOperatorPayment: builder.mutation<
      { success: boolean; data: OperatorPaymentRecord; message?: string },
      { id: string; reason: string }
    >({
      query: ({ id, reason }) => ({
        url: `/admin/operator-payments/${id}/void`,
        method: "POST",
        body: { reason },
      }),
      invalidatesTags: ["AdminPayment", "Booking"],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAccountingSummaryQuery,
  useGetDailyAccountingQuery,
  useGetOperatorPayablesQuery,
  useGetAccountingReconciliationQuery,
  useGetOperatorPaymentsQuery,
  useRecordOperatorPaymentMutation,
  useVoidOperatorPaymentMutation,
} = accountingApi;
