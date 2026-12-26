import { baseApi } from "@/lib/api/base-api";
import type {
  PublicDestination,
  PublicDestinationsApiResponse,
} from "../types/destination";

export interface PublicHomepageCategory {
  id: string;
  slug: string;
  name: string;
  title: string;
  description: string;
  image: string;
  destinationId: string;
  destinationName: string;
  destinationSlug: string;
  href: string;
}

export interface PublicHomepageCategoriesApiResponse {
  success: boolean;
  message?: string;
  data: PublicHomepageCategory[];
}

export interface HomepageExperienceSectionContent {
  eyebrow: string;
  heading: string;
  description: string;
}

export interface PublicHomepageExperienceSection {
  section: HomepageExperienceSectionContent;
  categories: PublicHomepageCategory[];
}

export interface PublicHomepageExperienceSectionApiResponse {
  success: boolean;
  message?: string;
  data: PublicHomepageExperienceSection;
}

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
    getHomepageCategories: builder.query<PublicHomepageCategory[], void>({
      query: () => "/homepage-categories",
      transformResponse: (response: PublicHomepageCategoriesApiResponse) => {
        return Array.isArray(response?.data) ? response.data : [];
      },
      providesTags: ["HomepageCategory"],
    }),
    getHomepageExperienceSection: builder.query<
      PublicHomepageExperienceSection,
      void
    >({
      query: () => "/homepage-experience-section",
      transformResponse: (
        response: PublicHomepageExperienceSectionApiResponse
      ) => ({
        section: response?.data?.section ?? {
          eyebrow: "EXPLORE BY EXPERIENCE",
          heading: "Find Your Phuket Experience",
          description:
            "From island adventures to private boat trips, explore the experiences available in Phuket.",
        },
        categories: Array.isArray(response?.data?.categories)
          ? response.data.categories
          : [],
      }),
      providesTags: ["HomepageCategory"],
    }),
  }),
});

export const {
  useGetPublicDestinationsQuery,
  useGetHomepageCategoriesQuery,
  useGetHomepageExperienceSectionQuery,
} = destinationsApi;
