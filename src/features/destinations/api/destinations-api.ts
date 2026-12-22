import { baseApi } from "@/lib/api/base-api";
import type {
  PublicDestination,
  PublicDestinationsApiResponse,
} from "../types/destination";

export const destinationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicDestinations: builder.query<PublicDestination[], void>({
      query: () => "/tour-destinations",
      transformResponse: (response: PublicDestinationsApiResponse) => {
        const items = Array.isArray(response?.data) ? response.data : [];
        return items.filter((item) => item && item.isPublished === true);
      },
      providesTags: ["Tour"],
    }),
  }),
});

export const { useGetPublicDestinationsQuery } = destinationsApi;
