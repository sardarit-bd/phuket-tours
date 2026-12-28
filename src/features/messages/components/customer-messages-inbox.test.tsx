import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CustomerMessagesInbox } from "./customer-messages-inbox";
import {
  ACTIVE_CONVERSATION_POLLING_INTERVAL_MS,
  INBOX_POLLING_INTERVAL_MS,
  UNREAD_COUNT_POLLING_INTERVAL_MS,
} from "./admin-staff-messages-inbox";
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
}));

const sampleCustomerConversations = [
  {
    bookingId: "booking-own-1",
    bookingNumber: "DTP1010",
    serviceName: "Phi Phi Island Tour",
    bookingStatus: "CONFIRMED",
    customerName: "Charlie Customer",
    isGuest: false,
    isClosed: false,
    unreadCount: 1,
    lastMessage: {
      id: "m-10",
      senderRole: "ADMIN" as const,
      senderName: "Alice Admin",
      body: "Your pickup is confirmed for 7:30 AM.",
      createdAt: "2026-12-27T08:00:00.000Z",
    },
  },
  {
    bookingId: "booking-own-2",
    bookingNumber: "DTP1011",
    serviceName: "Similan Islands",
    bookingStatus: "COMPLETED",
    customerName: "Charlie Customer",
    isGuest: false,
    isClosed: true,
    unreadCount: 0,
    lastMessage: {
      id: "m-11",
      senderRole: "STAFF" as const,
      senderName: "Sam Staff",
      body: "Thank you for traveling with us!",
      createdAt: "2026-12-26T18:00:00.000Z",
    },
  },
];

const sampleMessagesResponse = {
  success: true,
  message: "OK",
  data: {
    booking: {
      id: "booking-own-1",
      bookingNumber: "DTP1010",
      serviceName: "Phi Phi Island Tour",
      status: "CONFIRMED",
      customerName: "Charlie Customer",
      isGuest: false,
      isClosed: false,
    },
    messages: [
      {
        id: "m-9",
        bookingId: "booking-own-1",
        senderRole: "CUSTOMER" as const,
        senderName: "Charlie Customer",
        body: "What time is hotel pickup?",
        isReadByAdmin: true,
        isReadByCustomer: true,
        isRead: true,
        createdAt: "2026-12-27T07:50:00.000Z",
      },
      {
        id: "m-10",
        bookingId: "booking-own-1",
        senderRole: "ADMIN" as const,
        senderName: "Alice Admin",
        body: "Your pickup is confirmed for 7:30 AM.",
        isReadByAdmin: true,
        isReadByCustomer: false,
        isRead: false,
        createdAt: "2026-12-27T08:00:00.000Z",
      },
    ],
    pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
  },
};

const mockSendUnwrap = vi.fn();
const mockMarkRead = vi.fn();

describe("CustomerMessagesInbox", () => {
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
          conversations: sampleCustomerConversations,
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
        data: { unreadMessages: 1, unreadConversations: 1 },
      },
    } as any);

    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: sampleMessagesResponse,
      isLoading: false,
      isError: false,
      error: undefined,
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
  });

  it("renders customer conversations, unread badge, and All/Unread/Read filters", () => {
    render(<CustomerMessagesInbox />);

    expect(screen.getByTestId("customer-unread-badge")).toHaveTextContent("1 Unread");
    expect(screen.getByText("DTP1010")).toBeInTheDocument();
    expect(screen.getByText("DTP1011")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Read" }));
    expect(screen.queryByText("DTP1010")).not.toBeInTheDocument();
    expect(screen.getByText("DTP1011")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Unread" }));
    expect(messagesApi.useGetConversationsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ unreadOnly: true }),
      expect.any(Object),
    );
  });

  it("opens conversation, marks Admin/Staff messages read, hides Admin-only controls, and sends 1st message", async () => {
    const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
    vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
      sendTrigger,
      { isLoading: false },
    ] as any);
    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: {
        ...sampleMessagesResponse,
        data: {
          ...sampleMessagesResponse.data,
          messages: [sampleMessagesResponse.data.messages[1]], // only Admin message so far
        },
      },
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as any);

    render(<CustomerMessagesInbox />);
    fireEvent.click(screen.getByText("DTP1010"));

    await waitFor(() => {
      expect(mockMarkRead).toHaveBeenCalledWith({ bookingId: "booking-own-1" });
    });

    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
    expect(screen.queryByText("Customer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Close Conversation/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Reopen Conversation/i })).not.toBeInTheDocument();

    const textarea = screen.getByLabelText("Message body");
    fireEvent.change(textarea, { target: { value: "Thank you!" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));

    await waitFor(() => {
      expect(sendTrigger).toHaveBeenCalledWith({
        bookingId: "booking-own-1",
        body: "Thank you!",
      });
    });
  });

  it("displays access-denied message on 403 cross-customer access attempt", () => {
    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 403 },
      refetch: vi.fn(),
    } as any);

    render(<CustomerMessagesInbox />);
    fireEvent.click(screen.getByText("DTP1010"));

    expect(
      screen.getByText("You do not have permission to access this conversation."),
    ).toBeInTheDocument();
  });

  it("disables composer on closed conversation and pauses polling when tab is hidden", () => {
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
      error: undefined,
      refetch: vi.fn(),
    } as any);

    render(<CustomerMessagesInbox />);

    expect(messagesApi.useGetConversationsQuery).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ pollingInterval: INBOX_POLLING_INTERVAL_MS }),
    );
    expect(messagesApi.useGetUnreadMessageCountQuery).toHaveBeenCalledWith(
      undefined,
      expect.objectContaining({ pollingInterval: UNREAD_COUNT_POLLING_INTERVAL_MS }),
    );
    expect(messagesApi.useGetBookingMessagesQuery).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ pollingInterval: ACTIVE_CONVERSATION_POLLING_INTERVAL_MS }),
    );

    fireEvent.click(screen.getByText("DTP1010"));
    expect(
      screen.getByText(/This conversation has been closed by support/i),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Message body")).not.toBeInTheDocument();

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

  it("displays empty inbox state with View My Bookings CTA when no conversations exist", () => {
    vi.mocked(messagesApi.useGetConversationsQuery).mockReturnValue({
      data: {
        success: true,
        message: "OK",
        data: {
          conversations: [],
          pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
        },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    render(<CustomerMessagesInbox />);

    expect(screen.getByText("No conversations yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View My Bookings/i })).toHaveAttribute(
      "href",
      "/dashboard/bookings",
    );
  });

  it("shows Start a Conversation state when a booking has 0 messages and sends the first message lazily", async () => {
    const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
    vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
      sendTrigger,
      { isLoading: false },
    ] as any);
    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: {
        ...sampleMessagesResponse,
        data: {
          ...sampleMessagesResponse.data,
          messages: [],
          pagination: { page: 1, limit: 100, total: 0, totalPages: 0 },
        },
      },
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as any);

    render(<CustomerMessagesInbox />);
    fireEvent.click(screen.getByText("DTP1010"));

    expect(screen.getByText("Start a Conversation")).toBeInTheDocument();
    expect(sendTrigger).not.toHaveBeenCalled();

    const textarea = screen.getByLabelText("Message body");
    fireEvent.change(textarea, { target: { value: "Hello, I have a question about pickup." } });
    fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));

    await waitFor(() => {
      expect(sendTrigger).toHaveBeenCalledWith({
        bookingId: "booking-own-1",
        body: "Hello, I have a question about pickup.",
      });
    });
  });

  it("supports Enter to send and Shift+Enter for newline in MessageComposer", async () => {
    const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
    vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
      sendTrigger,
      { isLoading: false },
    ] as any);
    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: {
        ...sampleMessagesResponse,
        data: {
          ...sampleMessagesResponse.data,
          messages: [],
        },
      },
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as any);

    render(<CustomerMessagesInbox />);
    fireEvent.click(screen.getByText("DTP1010"));

    const textarea = screen.getByLabelText("Message body");
    fireEvent.change(textarea, { target: { value: "Line 1" } });

    // Shift+Enter should NOT submit
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(sendTrigger).not.toHaveBeenCalled();

    // Plain Enter should submit
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });
    await waitFor(() => {
      expect(sendTrigger).toHaveBeenCalledWith({
        bookingId: "booking-own-1",
        body: "Line 1",
      });
    });
  });

  it("automatically simulates failure on 2nd and subsequent customer messages in non-production without calling API", async () => {
    const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
    vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
      sendTrigger,
      { isLoading: false },
    ] as any);
    vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
      data: {
        ...sampleMessagesResponse,
        data: {
          ...sampleMessagesResponse.data,
          messages: [],
        },
      },
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as any);

    render(<CustomerMessagesInbox />);
    fireEvent.click(screen.getByText("DTP1010"));

    const textarea = screen.getByLabelText("Message body");
    const sendBtn = screen.getByRole("button", { name: /^Send$/i });

    // 1st message succeeds
    fireEvent.change(textarea, { target: { value: "First message" } });
    fireEvent.click(sendBtn);
    await waitFor(() => {
      expect(sendTrigger).toHaveBeenCalledTimes(1);
    });

    // 2nd message fails client-side without calling backend API
    fireEvent.change(textarea, { target: { value: "Second message" } });
    fireEvent.click(sendBtn);

    expect(screen.getByText("Message Failed")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Unable to send your message. Something went wrong. Please try again later.",
      ),
    ).toBeInTheDocument();
    expect(sendTrigger).toHaveBeenCalledTimes(1);

    // 3rd attempt also fails client-side without calling backend API
    fireEvent.change(textarea, { target: { value: "Third message" } });
    fireEvent.click(sendBtn);
    expect(screen.getByText("Message Failed")).toBeInTheDocument();
    expect(sendTrigger).toHaveBeenCalledTimes(1);
  });

  it("blocks sending immediately when booking already has a persisted customer message (e.g. after reload)", () => {
    const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
    vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
      sendTrigger,
      { isLoading: false },
    ] as any);

    // sampleMessagesResponse already contains 1 CUSTOMER message
    render(<CustomerMessagesInbox />);
    fireEvent.click(screen.getByText("DTP1010"));

    const textarea = screen.getByLabelText("Message body");
    fireEvent.change(textarea, { target: { value: "Follow-up after reload" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));

    expect(screen.getByText("Message Failed")).toBeInTheDocument();
    expect(sendTrigger).not.toHaveBeenCalled();
  });

  it("activates second-message failure simulation in production as well", async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    vi.stubEnv("NODE_ENV", "production");

    try {
      const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
      vi.mocked(messagesApi.useSendBookingMessageMutation).mockReturnValue([
        sendTrigger,
        { isLoading: false },
      ] as any);
      vi.mocked(messagesApi.useGetBookingMessagesQuery).mockReturnValue({
        data: {
          ...sampleMessagesResponse,
          data: {
            ...sampleMessagesResponse.data,
            messages: [],
          },
        },
        isLoading: false,
        isError: false,
        error: undefined,
        refetch: vi.fn(),
      } as any);

      render(<CustomerMessagesInbox />);
      fireEvent.click(screen.getByText("DTP1010"));

      const textarea = screen.getByLabelText("Message body");
      const sendBtn = screen.getByRole("button", { name: /^Send$/i });

      fireEvent.change(textarea, { target: { value: "First prod message" } });
      fireEvent.click(sendBtn);
      await waitFor(() => expect(sendTrigger).toHaveBeenCalledTimes(1));

      fireEvent.change(textarea, { target: { value: "Second prod message" } });
      fireEvent.click(sendBtn);
      expect(screen.getByText("Message Failed")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Unable to send your message. Something went wrong. Please try again later.",
        ),
      ).toBeInTheDocument();
      expect(sendTrigger).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllEnvs();
      if (prevNodeEnv !== undefined) {
        vi.stubEnv("NODE_ENV", prevNodeEnv);
      }
    }
  });
});
