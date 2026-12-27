"use client";

import * as React from "react";
import { AlertCircle, AlertTriangle, Clock, RefreshCw } from "lucide-react";
import {
  useGetGuestBookingMessagesQuery,
  useMarkGuestBookingMessagesReadMutation,
  useSendGuestBookingMessageMutation,
} from "../api/messages-api";
import { usePageVisibility } from "../hooks/use-page-visibility";
import { useMessageSocket } from "../hooks/use-message-socket";
import { ACTIVE_CONVERSATION_POLLING_INTERVAL_MS } from "./admin-staff-messages-inbox";
import {
  ConversationHeader,
  MAX_MESSAGE_LENGTH,
  MessageComposer,
  MessageTimeline,
} from "./message-primitives";

export interface GuestBookingMessagesProps {
  token: string;
}

export function GuestBookingMessages({ token }: GuestBookingMessagesProps) {
  const isTabVisible = usePageVisibility();
  const [draftBody, setDraftBody] = React.useState("");
  const [sendError, setSendError] = React.useState<string | null>(null);
  const lastMarkedRef = React.useRef<string | null>(null);

  const { isConnected: isSocketConnected } = useMessageSocket({
    enabled: Boolean(token),
    mode: "guest",
    guestToken: token,
  });

  const shouldFallbackPoll = isTabVisible && !isSocketConnected;

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetGuestBookingMessagesQuery(
    { token, page: 1, limit: 100 },
    {
      skip: !token,
      pollingInterval: shouldFallbackPoll ? ACTIVE_CONVERSATION_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
    },
  );

  const [sendGuestMessage, { isLoading: isSending }] = useSendGuestBookingMessageMutation();
  const [markGuestRead] = useMarkGuestBookingMessagesReadMutation();

  const booking = response?.data?.booking ?? null;
  const messages = React.useMemo(() => response?.data?.messages ?? [], [response]);

  React.useEffect(() => {
    if (!token || messages.length === 0) return;
    const hasUnread = messages.some(
      (m) => (m.senderRole === "ADMIN" || m.senderRole === "STAFF") && !m.isReadByCustomer,
    );
    if (!hasUnread) return;

    const markKey = `${token}:${messages.length}`;
    if (lastMarkedRef.current === markKey) return;
    lastMarkedRef.current = markKey;

    markGuestRead({ token }).catch(() => {
      lastMarkedRef.current = null;
    });
  }, [token, messages, markGuestRead]);

  const handleSend = async () => {
    if (!token || booking?.isClosed) return;

    const trimmed = draftBody.trim();
    if (!trimmed) {
      setSendError("Please enter a message before sending.");
      return;
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setSendError(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setSendError(null);
    try {
      await sendGuestMessage({ token, body: trimmed }).unwrap();
      setDraftBody("");
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setSendError(apiErr?.data?.message || "Failed to send message. Please try again.");
    }
  };

  const errorStatus = (error as { status?: number } | undefined)?.status;
  const isExpired = errorStatus === 410;
  const isRevoked = errorStatus === 403;
  const isInvalid = errorStatus === 404;

  return (
    <section
      aria-label="Booking messages"
      className="mt-6 overflow-hidden rounded-xl border border-[#E5EAED] bg-white"
    >
      <ConversationHeader
        title="Messages with Support"
        bookingReference={
          booking
            ? booking.bookingNumber || booking.id.slice(0, 8).toUpperCase()
            : undefined
        }
        subtitle={
          booking
            ? `${booking.serviceName} · Ask our team about pickup times or itinerary details.`
            : "Ask our team about pickup times, itinerary details, or special requests."
        }
        avatarLabel={booking?.customerName || "Support"}
        bookingStatus={booking?.status}
        isClosed={booking?.isClosed}
        actions={
          !isExpired && !isRevoked && !isInvalid ? (
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAED] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18282A] transition-colors hover:bg-[#F8FAFB]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#74818A]" />
              <span>Refresh</span>
            </button>
          ) : undefined
        }
      />

      {isLoading ? (
        <div
          className="p-6 text-center text-xs text-[#74818A]"
          data-testid="guest-messages-loading"
        >
          Loading conversation...
        </div>
      ) : isError || !booking ? (
        <div className="flex flex-col items-center justify-center gap-2.5 p-8 text-center">
          {isExpired ? (
            <Clock className="h-7 w-7 text-amber-500" />
          ) : isRevoked ? (
            <AlertTriangle className="h-7 w-7 text-amber-500" />
          ) : (
            <AlertCircle className="h-7 w-7 text-rose-500" />
          )}
          <p className="max-w-md text-xs leading-relaxed text-[#526067]">
            {isExpired
              ? "This booking access link has expired. Messages are no longer accessible with this link."
              : isRevoked
                ? "This booking access link has been revoked."
                : isInvalid
                  ? "Invalid booking access link."
                  : "Unable to load messages right now."}
          </p>
          {!isExpired && !isRevoked && !isInvalid && (
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-[#176779] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#125362]"
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <>
          <MessageTimeline
            messages={messages}
            conversationKey={booking.id}
            isOutgoingMessage={(m) => m.senderRole === "GUEST" || m.senderRole === "CUSTOMER"}
            isReadForMessage={(m) =>
              m.senderRole === "GUEST" || m.senderRole === "CUSTOMER"
                ? m.isReadByAdmin
                : m.isReadByCustomer
            }
            emptyTitle="Start a Conversation"
            emptyDescription="Send us a message about this booking and our support team will get back to you."
            className="max-h-[400px]"
          />

          <MessageComposer
            value={draftBody}
            onChange={(val) => {
              setDraftBody(val);
              if (sendError) setSendError(null);
            }}
            onSubmit={handleSend}
            isSending={isSending}
            isClosed={booking.isClosed}
            closedNotice="This conversation has been closed by support and can no longer receive new messages."
            placeholder="Write a message to our support team..."
            ariaLabel="Guest message body"
            error={sendError}
          />
        </>
      )}
    </section>
  );
}
