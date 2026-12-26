import { baseApi } from "@/lib/api/base-api";

export type BlogPostStatus = "DRAFT" | "PUBLISHED";

export interface BlogPostRecord {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  status: BlogPostStatus;
  seoTitle: string | null;
  metaDescription: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedBlogResponse {
  items: BlogPostRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const blogApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicBlogPosts: builder.query<
      PaginatedBlogResponse,
      { page?: number; limit?: number; search?: string } | void
    >({
      query: (params) => ({
        url: "/blog",
        params: params || undefined,
      }),
      transformResponse: (res: { data: PaginatedBlogResponse }) =>
        res?.data ?? {
          items: [],
          pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
        },
      providesTags: ["Blog"],
    }),
    getAdminBlogPosts: builder.query<
      PaginatedBlogResponse,
      { page?: number; limit?: number; search?: string; status?: BlogPostStatus } | void
    >({
      query: (params) => ({
        url: "/admin/blog",
        params: params || undefined,
      }),
      transformResponse: (res: { data: PaginatedBlogResponse }) =>
        res?.data ?? {
          items: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
        },
      providesTags: ["Blog"],
    }),
    createAdminBlogPost: builder.mutation<
      { success: boolean; data: BlogPostRecord },
      {
        title: string;
        slug?: string;
        excerpt?: string;
        content: string;
        featuredImage?: string;
        status?: BlogPostStatus;
        seoTitle?: string;
        metaDescription?: string;
      }
    >({
      query: (body) => ({
        url: "/admin/blog",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Blog"],
    }),
    updateAdminBlogPost: builder.mutation<
      { success: boolean; data: BlogPostRecord },
      {
        postId: string;
        body: {
          title?: string;
          slug?: string;
          excerpt?: string;
          content?: string;
          featuredImage?: string;
          status?: BlogPostStatus;
          seoTitle?: string;
          metaDescription?: string;
        };
      }
    >({
      query: ({ postId, body }) => ({
        url: `/admin/blog/${postId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Blog"],
    }),
    publishAdminBlogPost: builder.mutation<
      { success: boolean; data: BlogPostRecord },
      { postId: string; status: BlogPostStatus }
    >({
      query: ({ postId, status }) => ({
        url: `/admin/blog/${postId}/publish`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Blog"],
    }),
    deleteAdminBlogPost: builder.mutation<
      { success: boolean },
      { postId: string }
    >({
      query: ({ postId }) => ({
        url: `/admin/blog/${postId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Blog"],
    }),
  }),
});

export const {
  useGetPublicBlogPostsQuery,
  useGetAdminBlogPostsQuery,
  useCreateAdminBlogPostMutation,
  useUpdateAdminBlogPostMutation,
  usePublishAdminBlogPostMutation,
  useDeleteAdminBlogPostMutation,
} = blogApi;
