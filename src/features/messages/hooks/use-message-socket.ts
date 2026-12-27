"use client";

import * as React from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { messagesApi } from "../api/messages-api";
import {
  createMessageSocket,
  type ConversationStatusEventPayload,
  type MessageNewEventPayload,
  type MessageReadEventPayload,
  type MessageSocketClient,
  type MessageUnreadCountEventPayload,
} from "../lib/message-socket";

export interface UseMessageSocketOptions {
  enabled?: boolean;
  mode: "user" | "guest";
  activeBookingId?: string | null;
  guestToken?: string | null;
}

export interface UseMessageSocketResult {
  isConnected: boolean;
}

/**
 * Manages a real-time Socket.IO connection for messaging, subscribes to the
 * active booking room, synchronizes RTK Query caches on incoming events, and
 * reconciles missed messages on reconnect.
 */
export function useMessageSocket({
  enabled = true,
  mode,
  activeBookingId = null,
  guestToken = null,
}: UseMessageSocketOptions): UseMessageSocketResult {
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector(
    (state) => (state as { auth?: { accessToken?: string | null } })?.auth?.accessToken ?? null,
  );
  const isAuthenticated = useAppSelector(
    (state) => Boolean((state as { auth?: { isAuthenticated?: boolean } })?.auth?.isAuthenticated),
  );

  const [isConnected, setIsConnected] = React.useState(false);
  const socketRef = React.useRef<MessageSocketClient | null>(null);
  const activeBookingIdRef = React.useRef<string | null>(activeBookingId);
  const hadConnectedOnceRef = React.useRef(false);

  activeBookingIdRef.current = activeBookingId;

  const shouldConnect =
    enabled && (mode === "guest" ? Boolean(guestToken) : isAuthenticated || Boolean(accessToken));

  // 1. Manage socket lifecycle (connect, reconnect, logout/unmount cleanup)
  React.useEffect(() => {
    if (!shouldConnect) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
      hadConnectedOnceRef.current = false;
      return;
    }

    const socket = createMessageSocket({
      token: mode === "user" ? accessToken : null,
      guestToken: mode === "guest" ? guestToken : null,
    });
    socketRef.current = socket;

    const handleConnect = () => {
      setIsConnected(true);
      const currentBookingId = activeBookingIdRef.current;
      if (mode === "user" && currentBookingId) {
        socket.emit("conversation:join", { bookingId: currentBookingId });
      }

      // On reconnect (after a prior connection dropped), sync missed messages via REST
      if (hadConnectedOnceRef.current) {
        if (mode === "guest" && guestToken) {
          dispatch(
            messagesApi.util.invalidateTags([{ type: "Message", id: `GUEST:${guestToken}` }]),
          );
        } else {
          dispatch(
            messagesApi.util.invalidateTags([
              { type: "Message", id: "LIST" },
              { type: "MessageUnreadCount", id: "COUNT" },
              ...(currentBookingId
                ? [{ type: "Message" as const, id: currentBookingId }]
                : []),
            ]),
          );
        }
      }
      hadConnectedOnceRef.current = true;
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleMessageNew = (payload: MessageNewEventPayload) => {
      if (mode === "guest" && guestToken) {
        dispatch(
          messagesApi.util.updateQueryData(
            "getGuestBookingMessages",
            { token: guestToken, page: 1, limit: 100 },
            (draft) => {
              if (!draft?.data?.messages) return;
              const exists = draft.data.messages.some((m) => m.id === payload.message.id);
              if (!exists) {
                draft.data.messages.push(payload.message);
                draft.data.pagination.total += 1;
              }
            },
          ),
        );
        return;
      }

      dispatch(
        messagesApi.util.updateQueryData(
          "getBookingMessages",
          { bookingId: payload.bookingId, page: 1, limit: 100 },
          (draft) => {
            if (!draft?.data?.messages) return;
            const exists = draft.data.messages.some((m) => m.id === payload.message.id);
            if (!exists) {
              draft.data.messages.push(payload.message);
              draft.data.pagination.total += 1;
            }
          },
        ),
      );
      dispatch(messagesApi.util.invalidateTags([{ type: "Message", id: "LIST" }]));
    };

    const handleMessageRead = (payload: MessageReadEventPayload) => {
      if (mode === "guest" && guestToken) {
        dispatch(
          messagesApi.util.updateQueryData(
            "getGuestBookingMessages",
            { token: guestToken, page: 1, limit: 100 },
            (draft) => {
              if (!draft?.data?.messages) return;
              for (const msg of draft.data.messages) {
                if (payload.readerSide === "ADMIN") msg.isReadByAdmin = true;
                if (payload.readerSide === "CUSTOMER") msg.isReadByCustomer = true;
              }
            },
          ),
        );
        return;
      }

      dispatch(
        messagesApi.util.updateQueryData(
          "getBookingMessages",
          { bookingId: payload.bookingId, page: 1, limit: 100 },
          (draft) => {
            if (!draft?.data?.messages) return;
            for (const msg of draft.data.messages) {
              if (payload.readerSide === "ADMIN") msg.isReadByAdmin = true;
              if (payload.readerSide === "CUSTOMER") msg.isReadByCustomer = true;
            }
          },
        ),
      );
      dispatch(messagesApi.util.invalidateTags([{ type: "Message", id: "LIST" }]));
    };

    const handleUnreadCount = (payload: MessageUnreadCountEventPayload) => {
      if (mode === "guest") return;
      dispatch(
        messagesApi.util.updateQueryData("getUnreadMessageCount", undefined, (draft) => {
          if (!draft?.data) return;
          draft.data.unreadMessages = payload.unreadMessages;
          draft.data.unreadConversations = payload.unreadConversations;
        }),
      );
    };

    const handleConversationStatus = (payload: ConversationStatusEventPayload) => {
      if (mode === "guest" && guestToken) {
        dispatch(
          messagesApi.util.updateQueryData(
            "getGuestBookingMessages",
            { token: guestToken, page: 1, limit: 100 },
            (draft) => {
              if (draft?.data?.booking) {
                draft.data.booking.isClosed = payload.isClosed;
              }
            },
          ),
        );
        return;
      }

      dispatch(
        messagesApi.util.updateQueryData(
          "getBookingMessages",
          { bookingId: payload.bookingId, page: 1, limit: 100 },
          (draft) => {
            if (draft?.data?.booking) {
              draft.data.booking.isClosed = payload.isClosed;
            }
          },
        ),
      );
      dispatch(messagesApi.util.invalidateTags([{ type: "Message", id: "LIST" }]));
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("message:new", handleMessageNew);
    socket.on("message:read", handleMessageRead);
    socket.on("message:unread-count", handleUnreadCount);
    socket.on("conversation:closed", handleConversationStatus);
    socket.on("conversation:reopened", handleConversationStatus);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("message:new", handleMessageNew);
      socket.off("message:read", handleMessageRead);
      socket.off("message:unread-count", handleUnreadCount);
      socket.off("conversation:closed", handleConversationStatus);
      socket.off("conversation:reopened", handleConversationStatus);
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [shouldConnect, mode, accessToken, guestToken, dispatch]);

  // 2. Join/leave booking room when activeBookingId changes
  React.useEffect(() => {
    const socket = socketRef.current;
    if (!socket || mode !== "user" || !activeBookingId) return;

    if (socket.connected) {
      socket.emit("conversation:join", { bookingId: activeBookingId });
    }

    return () => {
      if (socket.connected) {
        socket.emit("conversation:leave", { bookingId: activeBookingId });
      }
    };
  }, [mode, activeBookingId]);

  return { isConnected };
}
