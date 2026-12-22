import { baseApi } from "@/lib/api/base-api";

export interface AdminOperator {
  id: string;
  name: string;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOperatorPayload {
  name: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export interface UpdateOperatorPayload {
  id: string;
  name?: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export const operatorsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminOperators: builder.query<
      { success: boolean; data: AdminOperator[] },
      { includeInactive?: boolean } | void
    >({
      query: (params) => ({
        url: "/admin/operators",
        params: params?.includeInactive === false ? { includeInactive: "false" } : undefined,
      }),
      providesTags: ["Tour"],
    }),
    createAdminOperator: builder.mutation<
      { success: boolean; data: AdminOperator },
      CreateOperatorPayload
    >({
      query: (body) => ({
        url: "/admin/operators",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tour"],
    }),
    updateAdminOperator: builder.mutation<
      { success: boolean; data: AdminOperator },
      UpdateOperatorPayload
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/operators/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Tour"],
    }),
    deleteAdminOperator: builder.mutation<
      { success: boolean; data: { id: string; deleted: boolean } },
      string
    >({
      query: (id) => ({
        url: `/admin/operators/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Tour"],
    }),
  }),
});

export const {
  useGetAdminOperatorsQuery,
  useCreateAdminOperatorMutation,
  useUpdateAdminOperatorMutation,
  useDeleteAdminOperatorMutation,
} = operatorsApi;
