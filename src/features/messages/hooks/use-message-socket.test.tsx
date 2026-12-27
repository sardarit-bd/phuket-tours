import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useMessageSocket } from "./use-message-socket";
import * as socketLib from "../lib/message-socket";
import * as storeHooks from "@/store/hooks";

vi.mock("../lib/message-socket", () => ({
  createMessageSocket: vi.fn(),
}));

vi.mock("@/store/hooks", () => ({
  useAppDispatch: vi.fn(),
  useAppSelector: vi.fn(),
}));

describe("useMessageSocket", () => {
  const listeners = new Map<string, (...args: any[]) => void>();
  const mockEmit = vi.fn();
  const mockDisconnect = vi.fn();
  const mockDispatch = vi.fn();

  const mockSocket = {
    connected: false,
    on: vi.fn((event: string, cb: (...args: any[]) => void) => {
      listeners.set(event, cb);
    }),
    off: vi.fn((event: string) => {
      listeners.delete(event);
    }),
    emit: mockEmit,
    disconnect: mockDisconnect,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    listeners.clear();
    mockSocket.connected = false;
    vi.mocked(socketLib.createMessageSocket).mockReturnValue(mockSocket as any);
    vi.mocked(storeHooks.useAppDispatch).mockReturnValue(mockDispatch);
    vi.mocked(storeHooks.useAppSelector).mockImplementation((selector: any) =>
      selector({ auth: { accessToken: "jwt-123", isAuthenticated: true } }),
    );
  });

  it("connects, joins booking room on connect, handles real-time events, and cleans up on unmount", () => {
    const { result, unmount } = renderHook(() =>
      useMessageSocket({
        enabled: true,
        mode: "user",
        activeBookingId: "booking-1",
      }),
    );

    expect(socketLib.createMessageSocket).toHaveBeenCalledWith({
      token: "jwt-123",
      guestToken: null,
    });

    // Simulate connect
    act(() => {
      mockSocket.connected = true;
      listeners.get("connect")?.();
    });
    expect(result.current.isConnected).toBe(true);
    expect(mockEmit).toHaveBeenCalledWith("conversation:join", { bookingId: "booking-1" });

    // Simulate incoming message:new, message:read, message:unread-count, conversation:closed
    act(() => {
      listeners.get("message:new")?.({
        bookingId: "booking-1",
        message: { id: "m-1", body: "Real-time hello" },
      });
      listeners.get("message:read")?.({
        bookingId: "booking-1",
        readerSide: "ADMIN",
        updatedCount: 1,
      });
      listeners.get("message:unread-count")?.({
        bookingId: "booking-1",
        unreadMessages: 2,
        unreadConversations: 1,
      });
      listeners.get("conversation:closed")?.({
        bookingId: "booking-1",
        bookingNumber: "DTP1001",
        isClosed: true,
      });
    });

    expect(mockDispatch).toHaveBeenCalled();

    // Simulate reconnect -> invalidates tags for missed-message sync
    const callsBeforeReconnect = mockDispatch.mock.calls.length;
    act(() => {
      listeners.get("disconnect")?.();
      listeners.get("connect")?.();
    });
    expect(mockDispatch.mock.calls.length).toBeGreaterThan(callsBeforeReconnect);

    // Cleanup on unmount
    unmount();
    expect(mockDisconnect).toHaveBeenCalled();
  });

  it("does not connect when user is logged out", () => {
    vi.mocked(storeHooks.useAppSelector).mockImplementation((selector: any) =>
      selector({ auth: { accessToken: null, isAuthenticated: false } }),
    );

    const { result } = renderHook(() =>
      useMessageSocket({ enabled: true, mode: "user", activeBookingId: "booking-1" }),
    );

    expect(socketLib.createMessageSocket).not.toHaveBeenCalled();
    expect(result.current.isConnected).toBe(false);
  });
});
