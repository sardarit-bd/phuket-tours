import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GuestBookingMessages } from "./guest-booking-messages";
import { ACTIVE_CONVERSATION_POLLING_INTERVAL_MS } from "./admin-staff-messages-inbox";
import * as messagesApi from "../api/messages-api";

vi.mock("../hooks/use-message-socket", () => ({
  useMessageSocket: vi.fn(() => ({ isConnected: false })),
}));

vi.mock("../api/messages-api", () => ({
  useGetGuestBookingMessagesQuery: vi.fn(),
  useSendGuestBookingMessageMutation: vi.fn(),
  useMarkGuestBookingMessagesReadMutation: vi.fn(),
}));

const VALID_TOKEN = "a".repeat(64);

const sampleGuestMessagesResponse = {
  success: true,
  message: "OK",
  data: {
    booking: {
      id: "booking-guest-1",
      bookingNumber: "DTP1020",
      serviceName: "Phi Phi Island Tour",
      status: "CONFIRMED",
      customerName: "Grace Guest",
      isGuest: true,
      isClosed: false,
    },
    messages: [
      {
        id: "gm-1",
        bookingId: "booking-guest-1",
        senderRole: "GUEST" as const,
        senderName: "Grace Guest",
        body: "Hello, can we confirm hotel pickup?",
        isReadByAdmin: true,
        isReadByCustomer: true,
        isRead: true,
        createdAt: "2026-12-27T08:00:00.000Z",
      },
      {
        id: "gm-2",
        bookingId: "booking-guest-1",
        senderRole: "STAFF" as const,
        senderName: "Sam Staff",
        body: "Yes, pickup is at 7:45 AM from the lobby.",
        isReadByAdmin: true,
        isReadByCustomer: false,
        isRead: false,
        createdAt: "2026-12-27T08:10:00.000Z",
      },
    ],
    pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
  },
};

const mockSendUnwrap = vi.fn();
const mockMarkRead = vi.fn();

describe("GuestBookingMessages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });

    vi.mocked(messagesApi.useGetGuestBookingMessagesQuery).mockReturnValue({
      data: sampleGuestMessagesResponse,
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as any);

    mockSendUnwrap.mockResolvedValue({ success: true });
    vi.mocked(messagesApi.useSendGuestBookingMessageMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: mockSendUnwrap }),
      { isLoading: false },
    ] as any);

    mockMarkRead.mockResolvedValue({ data: { updatedCount: 1 } });
    vi.mocked(messagesApi.useMarkGuestBookingMessagesReadMutation).mockReturnValue([
      mockMarkRead,
      { isLoading: false },
    ] as any);
  });

  it("renders guest messages, marks unread staff messages read, and sends a reply", async () => {
    const sendTrigger = vi.fn().mockReturnValue({ unwrap: mockSendUnwrap });
    vi.mocked(messagesApi.useSendGuestBookingMessageMutation).mockReturnValue([
      sendTrigger,
      { isLoading: false },
    ] as any);

    render(<GuestBookingMessages token={VALID_TOKEN} />);

    await waitFor(() => {
      expect(mockMarkRead).toHaveBeenCalledWith({ token: VALID_TOKEN });
    });

    expect(screen.getByText("Hello, can we confirm hotel pickup?")).toBeInTheDocument();
    expect(screen.getByText("Yes, pickup is at 7:45 AM from the lobby.")).toBeInTheDocument();
    expect(screen.queryByText("Guest")).not.toBeInTheDocument();
    expect(screen.queryByText("Staff")).not.toBeInTheDocument();

    const textarea = screen.getByLabelText("Guest message body");
    fireEvent.change(textarea, { target: { value: "Great, thank you!" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send$/i }));

    await waitFor(() => {
      expect(sendTrigger).toHaveBeenCalledWith({
        token: VALID_TOKEN,
        body: "Great, thank you!",
      });
    });
  });

  it("polls every 10 seconds and pauses when browser tab is hidden", () => {
    render(<GuestBookingMessages token={VALID_TOKEN} />);

    expect(messagesApi.useGetGuestBookingMessagesQuery).toHaveBeenCalledWith(
      { token: VALID_TOKEN, page: 1, limit: 100 },
      expect.objectContaining({
        pollingInterval: ACTIVE_CONVERSATION_POLLING_INTERVAL_MS,
        skipPollingIfUnfocused: true,
      }),
    );

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    fireEvent(document, new Event("visibilitychange"));

    expect(messagesApi.useGetGuestBookingMessagesQuery).toHaveBeenLastCalledWith(
      { token: VALID_TOKEN, page: 1, limit: 100 },
      expect.objectContaining({ pollingInterval: 0 }),
    );
  });

  it("disables composer when conversation is closed", () => {
    vi.mocked(messagesApi.useGetGuestBookingMessagesQuery).mockReturnValue({
      data: {
        ...sampleGuestMessagesResponse,
        data: {
          ...sampleGuestMessagesResponse.data,
          booking: { ...sampleGuestMessagesResponse.data.booking, isClosed: true },
        },
      },
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as any);

    render(<GuestBookingMessages token={VALID_TOKEN} />);

    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(
      screen.getByText(/This conversation has been closed by support/i),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Guest message body")).not.toBeInTheDocument();
  });

  it("handles invalid (404), revoked (403), and expired (410) guest tokens safely", () => {
    vi.mocked(messagesApi.useGetGuestBookingMessagesQuery).mockReturnValueOnce({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 404 },
      refetch: vi.fn(),
    } as any);
    const { unmount } = render(<GuestBookingMessages token="invalid-token" />);
    expect(screen.getByText("Invalid booking access link.")).toBeInTheDocument();
    unmount();

    vi.mocked(messagesApi.useGetGuestBookingMessagesQuery).mockReturnValueOnce({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 403 },
      refetch: vi.fn(),
    } as any);
    const r2 = render(<GuestBookingMessages token="revoked-token" />);
    expect(screen.getByText("This booking access link has been revoked.")).toBeInTheDocument();
    r2.unmount();

    vi.mocked(messagesApi.useGetGuestBookingMessagesQuery).mockReturnValueOnce({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 410 },
      refetch: vi.fn(),
    } as any);
    render(<GuestBookingMessages token="expired-token" />);
    expect(
      screen.getByText(/This booking access link has expired/i),
    ).toBeInTheDocument();
  });
});
