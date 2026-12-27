import { io, type Socket } from "socket.io-client";
import { env } from "@/config/env";
import type { BookingMessageItem } from "../types/message";

export interface MessageNewEventPayload {
  bookingId: string;
  message: BookingMessageItem;
}

export interface MessageReadEventPayload {
  bookingId: string;
  readerSide: "ADMIN" | "CUSTOMER";
  updatedCount: number;
}

export interface MessageUnreadCountEventPayload {
  bookingId: string;
  unreadMessages: number;
  unreadConversations: number;
}

export interface ConversationStatusEventPayload {
  bookingId: string;
  bookingNumber: string | null;
  isClosed: boolean;
}

export interface ServerToClientEvents {
  "message:new": (payload: MessageNewEventPayload) => void;
  "message:read": (payload: MessageReadEventPayload) => void;
  "message:unread-count": (payload: MessageUnreadCountEventPayload) => void;
  "conversation:closed": (payload: ConversationStatusEventPayload) => void;
  "conversation:reopened": (payload: ConversationStatusEventPayload) => void;
}

export interface ClientToServerEvents {
  "conversation:join": (
    payload: { bookingId: string },
    ack?: (res: { ok: boolean; error?: string }) => void,
  ) => void;
  "conversation:leave": (payload: { bookingId: string }) => void;
}

export type MessageSocketClient = Socket<ServerToClientEvents, ClientToServerEvents>;

export function resolveSocketServerUrl(): string {
  try {
    const parsed = new URL(env.NEXT_PUBLIC_API_URL);
    return parsed.origin;
  } catch {
    return env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1\/?$/, "");
  }
}

export function createMessageSocket(options: {
  token?: string | null;
  guestToken?: string | null;
}): MessageSocketClient {
  const url = resolveSocketServerUrl();
  const auth: Record<string, string> = {};
  if (options.guestToken) {
    auth.guestToken = options.guestToken;
  } else if (options.token) {
    auth.token = options.token;
  }

  return io(url, {
    path: "/socket.io",
    withCredentials: true,
    // Start with HTTP long-polling (works through any HTTPS reverse proxy)
    // and upgrade to WebSocket automatically when the proxy supports upgrades.
    transports: ["polling", "websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    auth,
  });
}
