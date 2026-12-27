export type MessageSenderRole = "ADMIN" | "STAFF" | "CUSTOMER" | "GUEST";

export interface BookingMessageItem {
  id: string;
  bookingId: string;
  senderRole: MessageSenderRole;
  senderName: string;
  senderAvatarUrl?: string | null;
  body: string;
  isReadByAdmin: boolean;
  isReadByCustomer: boolean;
  isRead: boolean;
  createdAt: string;
}

export interface ConversationLastMessage {
  id: string;
  senderRole: MessageSenderRole;
  senderName: string;
  senderAvatarUrl?: string | null;
  body: string;
  createdAt: string;
}

export interface ConversationSummary {
  bookingId: string;
  bookingNumber: string | null;
  serviceName: string;
  bookingStatus: string;
  customerName: string;
  customerAvatarUrl?: string | null;
  isGuest: boolean;
  isClosed: boolean;
  unreadCount: number;
  lastMessage: ConversationLastMessage | null;
}

export interface ConversationBookingInfo {
  id: string;
  bookingNumber: string | null;
  serviceName: string;
  status: string;
  customerName: string;
  customerAvatarUrl?: string | null;
  isGuest: boolean;
  isClosed: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListConversationsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "OPEN" | "CLOSED" | "ALL";
  unreadOnly?: boolean;
}

export interface ListConversationsResponse {
  success: boolean;
  message: string;
  data: {
    conversations: ConversationSummary[];
    pagination: PaginationMeta;
  };
}

export interface UnreadCountResponse {
  success: boolean;
  message: string;
  data: {
    unreadMessages: number;
    unreadConversations: number;
  };
}

export interface BookingMessagesResponse {
  success: boolean;
  message: string;
  data: {
    booking: ConversationBookingInfo;
    messages: BookingMessageItem[];
    pagination: PaginationMeta;
  };
}

export interface SendMessageResponse {
  success: boolean;
  message: string;
  data: BookingMessageItem;
}

export interface MarkReadResponse {
  success: boolean;
  message: string;
  data: {
    updatedCount: number;
  };
}

export interface ConversationStatusResponse {
  success: boolean;
  message: string;
  data: {
    bookingId: string;
    bookingNumber: string | null;
    isClosed: boolean;
  };
}
