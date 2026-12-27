import { baseApi } from "@/lib/api/base-api";
import type {
  BookingMessagesResponse,
  ConversationStatusResponse,
  ListConversationsParams,
  ListConversationsResponse,
  MarkReadResponse,
  SendMessageResponse,
  UnreadCountResponse,
} from "../types/message";

export const messagesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getConversations: builder.query<ListConversationsResponse, ListConversationsParams | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.page) searchParams.set("page", String(params.page));
        if (params?.limit) searchParams.set("limit", String(params.limit));
        if (params?.search?.trim()) searchParams.set("search", params.search.trim());
        if (params?.status) searchParams.set("status", params.status);
        if (params?.unreadOnly) searchParams.set("unreadOnly", "true");
        const qs = searchParams.toString();
        return `/messages${qs ? `?${qs}` : ""}`;
      },
      providesTags: (result) =>
        result?.data?.conversations
          ? [
              ...result.data.conversations.map((c) => ({
                type: "Message" as const,
                id: c.bookingId,
              })),
              { type: "Message", id: "LIST" },
            ]
          : [{ type: "Message", id: "LIST" }],
    }),

    getUnreadMessageCount: builder.query<UnreadCountResponse, void>({
      query: () => "/messages/unread-count",
      providesTags: [{ type: "MessageUnreadCount", id: "COUNT" }],
    }),

    getBookingMessages: builder.query<
      BookingMessagesResponse,
      { bookingId: string; page?: number; limit?: number }
    >({
      query: ({ bookingId, page = 1, limit = 100 }) =>
        `/bookings/${bookingId}/messages?page=${page}&limit=${limit}`,
      providesTags: (_result, _error, { bookingId }) => [
        { type: "Message", id: bookingId },
      ],
    }),

    sendBookingMessage: builder.mutation<
      SendMessageResponse,
      { bookingId: string; body: string }
    >({
      query: ({ bookingId, body }) => ({
        url: `/bookings/${bookingId}/messages`,
        method: "POST",
        body: { body },
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Message", id: bookingId },
        { type: "Message", id: "LIST" },
        { type: "MessageUnreadCount", id: "COUNT" },
      ],
    }),

    markBookingMessagesRead: builder.mutation<MarkReadResponse, { bookingId: string }>({
      query: ({ bookingId }) => ({
        url: `/bookings/${bookingId}/messages/read`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Message", id: bookingId },
        { type: "Message", id: "LIST" },
        { type: "MessageUnreadCount", id: "COUNT" },
      ],
    }),

    closeConversation: builder.mutation<ConversationStatusResponse, { bookingId: string }>({
      query: ({ bookingId }) => ({
        url: `/messages/${bookingId}/close`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Message", id: bookingId },
        { type: "Message", id: "LIST" },
      ],
    }),

    reopenConversation: builder.mutation<ConversationStatusResponse, { bookingId: string }>({
      query: ({ bookingId }) => ({
        url: `/messages/${bookingId}/reopen`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "Message", id: bookingId },
        { type: "Message", id: "LIST" },
      ],
    }),

    // Phase 4: Guest token-based messaging endpoints
    getGuestBookingMessages: builder.query<
      BookingMessagesResponse,
      { token: string; page?: number; limit?: number }
    >({
      query: ({ token, page = 1, limit = 100 }) =>
        `/bookings/guest/${encodeURIComponent(token)}/messages?page=${page}&limit=${limit}`,
      providesTags: (_result, _error, { token }) => [
        { type: "Message", id: `GUEST:${token}` },
      ],
    }),

    sendGuestBookingMessage: builder.mutation<
      SendMessageResponse,
      { token: string; body: string }
    >({
      query: ({ token, body }) => ({
        url: `/bookings/guest/${encodeURIComponent(token)}/messages`,
        method: "POST",
        body: { body },
      }),
      invalidatesTags: (_result, _error, { token }) => [
        { type: "Message", id: `GUEST:${token}` },
      ],
    }),

    markGuestBookingMessagesRead: builder.mutation<MarkReadResponse, { token: string }>({
      query: ({ token }) => ({
        url: `/bookings/guest/${encodeURIComponent(token)}/messages/read`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, { token }) => [
        { type: "Message", id: `GUEST:${token}` },
      ],
    }),
  }),
});

export const {
  useGetConversationsQuery,
  useGetUnreadMessageCountQuery,
  useGetBookingMessagesQuery,
  useSendBookingMessageMutation,
  useMarkBookingMessagesReadMutation,
  useCloseConversationMutation,
  useReopenConversationMutation,
  useGetGuestBookingMessagesQuery,
  useSendGuestBookingMessageMutation,
  useMarkGuestBookingMessagesReadMutation,
} = messagesApi;
