import { baseApi } from "@/lib/api/base-api";

export interface FaqRecord {
  id: string;
  question: string;
  answer: string;
  category?: string;
  isPublished: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface FaqListResponse {
  success: boolean;
  message?: string;
  data: FaqRecord[];
}

interface FaqItemResponse {
  success: boolean;
  message?: string;
  data: FaqRecord;
}

export const faqApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicFaqs: builder.query<FaqRecord[], void>({
      query: () => "/faqs",
      transformResponse: (res: FaqListResponse) =>
        Array.isArray(res?.data) ? res.data : [],
      providesTags: ["Faq"],
    }),
    getAdminFaqs: builder.query<FaqRecord[], void>({
      query: () => "/admin/faqs",
      transformResponse: (res: FaqListResponse) =>
        Array.isArray(res?.data) ? res.data : [],
      providesTags: ["Faq"],
    }),
    createAdminFaq: builder.mutation<
      FaqItemResponse,
      { question: string; answer: string; category?: string; isPublished?: boolean }
    >({
      query: (body) => ({
        url: "/admin/faqs",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Faq"],
    }),
    updateAdminFaq: builder.mutation<
      FaqItemResponse,
      {
        faqId: string;
        body: {
          question?: string;
          answer?: string;
          category?: string;
          isPublished?: boolean;
        };
      }
    >({
      query: ({ faqId, body }) => ({
        url: `/admin/faqs/${faqId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Faq"],
    }),
    toggleAdminFaqPublish: builder.mutation<
      FaqItemResponse,
      { faqId: string; isPublished: boolean }
    >({
      query: ({ faqId, isPublished }) => ({
        url: `/admin/faqs/${faqId}/publish`,
        method: "PATCH",
        body: { isPublished },
      }),
      invalidatesTags: ["Faq"],
    }),
    deleteAdminFaq: builder.mutation<
      { success: boolean },
      { faqId: string }
    >({
      query: ({ faqId }) => ({
        url: `/admin/faqs/${faqId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Faq"],
    }),
    reorderAdminFaqs: builder.mutation<
      FaqListResponse,
      { faqIds: string[] }
    >({
      query: (body) => ({
        url: "/admin/faqs/reorder",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Faq"],
    }),
  }),
});

export const {
  useGetPublicFaqsQuery,
  useGetAdminFaqsQuery,
  useCreateAdminFaqMutation,
  useUpdateAdminFaqMutation,
  useToggleAdminFaqPublishMutation,
  useDeleteAdminFaqMutation,
  useReorderAdminFaqsMutation,
} = faqApi;
