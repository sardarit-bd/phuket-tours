import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  ACTIVE_CONVERSATION_POLLING_INTERVAL_MS,
  AdminStaffMessagesInbox,
  INBOX_POLLING_INTERVAL_MS,
  UNREAD_COUNT_POLLING_INTERVAL_MS,
} from "./admin-staff-messages-inbox";
import { ModulePermissionsContext } from "@/features/admin/context/module-permissions";
import * as messagesApi from "../api/messages-api";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../hooks/use-message-socket", () => ({
  useMessageSocket: vi.fn(() => ({ isConnected: false })),
}));

vi.mock("../api/messages-api", () => ({
  useGetConversationsQuery: vi.fn(),
  useGetUnreadMessageCountQuery: vi.fn(),
  useGetBookingMessagesQuery: vi.fn(),
  useSendBookingMessageMutation: vi.fn(),
  useMarkBookingMessagesReadMutation: vi.fn(),
  useCloseConversationMutation: vi.fn(),
  useReopenConversationMutation: vi.fn(),
}));

const sampleConversations = [
  {
    bookingId: "booking-1",
    bookingNumber: "DTP1001",
    serviceName: "Phi Phi Island Tour",
    bookingStatus: "CONFIRMED",
    customerName: "Charlie Customer",
    isGuest: false,
    isClosed: false,
    unreadCount: 2,
    lastMessage: {
      id: "m-1",
      senderRole: "CUSTOMER" as const,
      senderName: "Charlie Customer",
      body: "What time is pickup?",
      createdAt: "2026-12-27T08:00:00.000Z",
    },
  },
  {
    bookingId: "booking-2",
    bookingNumber: "DTP1002",
    serviceName: "James Bond Island",
    bookingStatus: "CONFIRMED",
    customerName: "Grace Guest",
    isGuest: true,
    isClosed: true,
    unreadCount: 0,
    lastMessage: {
      id: "m-2",
      senderRole: "ADMIN" as const,
      senderName: "Alice Admin",
      body: "Confirmed!",
      createdAt: "2026-12-27T09:00:00.000Z",
    },
  },
];

const sampleMessagesResponse = {
  success: true,
  message: "OK",
  data: {
    booking: {
      id: "booking-1",
      bookingNumber: "DTP1001",
      serviceName: "Phi Phi Island Tour",
      status: "CONFIRMED",
      customerName: "Charlie Customer",
      isGuest: false,
      isClosed: false,
    },
    messages: [
      {
        id: "m-1",
        bookingId: "booking-1",
        senderRole: "CUSTOMER" as const,
        senderName: "Charlie Customer",
        body: "What time is pickup?",
        isReadByAdmin: false,
        isReadByCustomer: true,
        isRead: false,
        createdAt: "2026-12-27T08:00:00.000Z",
      },
      {
        id: "m-2",
        bookingId: "booking-1",
        senderRole: "STAFF" as const,
        senderName: "Sam Staff",
        body: "Pickup is at 7:30 AM.",
        isReadByAdmin: true,
        isReadByCustomer: true,
        isRead: true,
        createdAt: "2026-12-27T08:05:00.000Z",
      },
    ],
    pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
  },
};

const mockSendUnwrap = vi.fn();
const mockMarkRead = vi.fn();
const mockCloseUnwrap = vi.fn();
const mockReopenUnwrap = vi.fn();

function renderWithPermissions(
  perms: { isAdmin: boolean; isStaff: boolean; can: (p: string) => boolean },
) {
  return render(
    <ModulePermissionsContext.Provider
      value={{
        isAdmin: perms.isAdmin,
        isStaff: perms.isStaff,
        permissions: [],
        can: perms.can as any,
        hasAll: () => perms.isAdmin,
      }}
    >
      <AdminStaffMessagesInbox />
    </ModulePermissionsContext.Provider>,
  );
}

describe("AdminStaffMessagesInbox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });

    vi.mocked(messagesApi.useGetConversationsQuery).mockReturnValue({
      data: {
        success: true,
        message: "OK",
        data: {
          conversations: sampleConversations,
          pagination: { page: 1, limit: 50, total: 2, totalPages: 1 },
        },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    vi.mocked(messagesApi.useGetUnreadMessageCountQuery).mockReturnValue({
      data: {
        success: true,
        message: "OK",
        data: { unreadMessages: 2, unreadConversations: 1 },
      },
    } as any);

    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: sampleMessagesResponse,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    mockSendUnwrap.mockResolvedValue({ success: true });
    vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: mockSendUnwrap }),
      { isLoading: false },
    ] as any);

    mockMarkRead.mockResolvedValue({ data: { updatedCount: 1 } });
    vi.mocked(messagesApi.useMarkBookingMessagesReadMutation).mockReturnValue([
      mockMarkRead,
      { isLoading: false },
    ] as any);

    mockCloseUnwrap.mockResolvedValue({ success: true });
    vi.mocked(messagesApi.useCloseConversationMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: mockCloseUnwrap }),
      { isLoading: false },
    ] as any);

    mockReopenUnwrap.mockResolvedValue({ success: true });
    vi.mocked(messagesApi.useReopenConversationMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: mockReopenUnwrap }),
      { isLoading: false },
    ] as any);
  });

  it("blocks Staff without bookings.view permission", () => {
    renderWithPermissions({ isAdmin: false, isStaff: true, can: () => false });
    expect(screen.getByText("Access Restricted")).toBeInTheDocument();
  });

  it("configures 30s inbox/unread polling and 10s active conversation polling, pausing when tab is hidden", () => {
    renderWithPermissions({ isAdmin: true, isStaff: false, can: () => true });

    expect(messagesApi.useGetConversationsQuery).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        pollingInterval: INBOX_POLLING_INTERVAL_MS,
        skipPollingIfUnfocused: true,
      }),
    );
    expect(messagesApi.useGetUnreadMessageCountQuery).toHaveBeenCalledWith(
      undefined,
      expect.objectContaining({
        pollingInterval: UNREAD_COUNT_POLLING_INTERVAL_MS,
        skipPollingIfUnfocused: true,
      }),
    );
    expect(messagesApi.useGetBookingMessagesQuery).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        pollingInterval: ACTIVE_CONVERSATION_POLLING_INTERVAL_MS,
        skipPollingIfUnfocused: true,
      }),
    );

    // Pause polling when tab becomes hidden
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    fireEvent(document, new Event("visibilitychange"));

    expect(messagesApi.useGetConversationsQuery).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.objectContaining({ pollingInterval: 0 }),
    );
  });

  it("renders conversation list, unread count, and supports All/Unread/Read filtering", () => {
    renderWithPermissions({ isAdmin: true, isStaff: false, can: () => true });

    expect(screen.getByTestId("unread-badge-summary")).toHaveTextContent("2 Unread");
    expect(screen.getByText("DTP1001")).toBeInTheDocument();
    expect(screen.getByText("DTP1002")).toBeInTheDocument();

    // Filter to Read only (booking-2 has unreadCount: 0)
    fireEvent.click(screen.getByRole("tab", { name: "Read" }));
    expect(screen.queryByText("DTP1001")).not.toBeInTheDocument();
    expect(screen.getByText("DTP1002")).toBeInTheDocument();

    // Filter to Unread triggers query with unreadOnly: true
    fireEvent.click(screen.getByRole("tab", { name: "Unread" }));
    expect(messagesApi.useGetConversationsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ unreadOnly: true }),
      expect.any(Object),
    );
  });

  it("opens conversation, marks unread messages read, displays sender roles, and sends replies", async () => {
    const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
    vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
      sendTrigger,
      { isLoading: false },
    ] as any);

    renderWithPermissions({ isAdmin: true, isStaff: false, can: () => true });

    fireEvent.click(screen.getByText("DTP1001"));

    await waitFor(() => {
      expect(mockMarkRead).toHaveBeenCalledWith({ bookingId: "booking-1" });
    });

    expect(screen.getByText("Pickup is at 7:30 AM.")).toBeInTheDocument();
    // No redundant role badges above message bubbles
    expect(screen.queryByText("Staff")).not.toBeInTheDocument();
    expect(screen.queryByText("Customer")).not.toBeInTheDocument();
    // Admin sees Close Conversation button
    expect(screen.getByRole("button", { name: /Close Conversation/i })).toBeInTheDocument();

    const textarea = screen.getByLabelText("Message body");
    fireEvent.change(textarea, { target: { value: "See you at the lobby!" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));

    await waitFor(() => {
      expect(sendTrigger).toHaveBeenCalledWith({
        bookingId: "booking-1",
        body: "See you at the lobby!",
      });
    });
  });

  it("hides Close/Reopen button for Staff and disables composer when conversation is closed", () => {
    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: {
        ...sampleMessagesResponse,
        data: {
          ...sampleMessagesResponse.data,
          booking: { ...sampleMessagesResponse.data.booking, isClosed: true },
        },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderWithPermissions({ isAdmin: false, isStaff: true, can: (p) => p === "bookings.view" });

    fireEvent.click(screen.getByText("DTP1001"));

    expect(screen.queryByRole("button", { name: /Close Conversation/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Reopen Conversation/i })).not.toBeInTheDocument();
    expect(
      screen.getByText(/This conversation is closed and cannot receive new messages/i),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Message body")).not.toBeInTheDocument();
  });
});
