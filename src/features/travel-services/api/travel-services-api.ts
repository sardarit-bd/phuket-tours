import { baseApi } from "@/lib/api/base-api";
import type {
  CreateTravelServiceInput,
  TravelServiceDeleteResponse,
  TravelServiceSingleResponse,
  TravelServicesListResponse,
  UpdateTravelServiceInput,
} from "../types/travel-service";

export const travelServicesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicTravelServices: builder.query<TravelServicesListResponse, void>({
      query: () => "/travel-services",
      providesTags: [{ type: "TravelService", id: "PUBLIC" }],
    }),

    getAdminTravelServices: builder.query<TravelServicesListResponse, void>({
      query: () => "/admin/travel-services",
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map((item) => ({
                type: "TravelService" as const,
                id: item.id,
              })),
              { type: "TravelService", id: "ADMIN_LIST" },
            ]
          : [{ type: "TravelService", id: "ADMIN_LIST" }],
    }),

    createTravelService: builder.mutation<
      TravelServiceSingleResponse,
      CreateTravelServiceInput
    >({
      query: (body) => ({
        url: "/admin/travel-services",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "TravelService", id: "ADMIN_LIST" },
        { type: "TravelService", id: "PUBLIC" },
      ],
    }),

    updateTravelService: builder.mutation<
      TravelServiceSingleResponse,
      UpdateTravelServiceInput
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/travel-services/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "TravelService", id },
        { type: "TravelService", id: "ADMIN_LIST" },
        { type: "TravelService", id: "PUBLIC" },
      ],
    }),

    deleteTravelService: builder.mutation<TravelServiceDeleteResponse, string>({
      query: (id) => ({
        url: `/admin/travel-services/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "TravelService", id },
        { type: "TravelService", id: "ADMIN_LIST" },
        { type: "TravelService", id: "PUBLIC" },
      ],
    }),
  }),
});

export const {
  useGetPublicTravelServicesQuery,
  useGetAdminTravelServicesQuery,
  useCreateTravelServiceMutation,
  useUpdateTravelServiceMutation,
  useDeleteTravelServiceMutation,
} = travelServicesApi;
