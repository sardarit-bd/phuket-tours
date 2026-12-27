"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCheck,
  Clock,
  Lock,
  MessageCircle,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  useGetGuestBookingMessagesQuery,
  useMarkGuestBookingMessagesReadMutation,
  useSendGuestBookingMessageMutation,
} from "../api/messages-api";
import { usePageVisibility } from "../hooks/use-page-visibility";
import { ACTIVE_CONVERSATION_POLLING_INTERVAL_MS } from "./admin-staff-messages-inbox";
import type { MessageSenderRole } from "../types/message";

const MAX_MESSAGE_LENGTH = 2000;

const ROLE_BADGE_LABELS: Record<MessageSenderRole, string> = {
  ADMIN: "Admin",
  STAFF: "Staff",
  CUSTOMER: "Customer",
  GUEST: "Guest",
};

const ROLE_BADGE_CLASSES: Record<MessageSenderRole, string> = {
  ADMIN: "bg-indigo-100 text-indigo-800 border-indigo-200",
  STAFF: "bg-sky-100 text-sky-800 border-sky-200",
  CUSTOMER: "bg-emerald-100 text-emerald-800 border-emerald-200",
  GUEST: "bg-amber-100 text-amber-800 border-amber-200",
};

function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export interface GuestBookingMessagesProps {
  token: string;
}

export function GuestBookingMessages({ token }: GuestBookingMessagesProps) {
  const isTabVisible = usePageVisibility();
  const [draftBody, setDraftBody] = React.useState("");
  const [sendError, setSendError] = React.useState<string | null>(null);
  const lastMarkedRef = React.useRef<string | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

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
      pollingInterval: isTabVisible ? ACTIVE_CONVERSATION_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
    },
  );

  const [sendGuestMessage, { isLoading: isSending }] = useSendGuestBookingMessageMutation();
  const [markGuestRead] = useMarkGuestBookingMessagesReadMutation();

  const booking = response?.data?.booking ?? null;
  const messages = React.useMemo(() => response?.data?.messages ?? [], [response]);

  // Automatically mark unread Admin/Staff messages as read when guest views conversation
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

  React.useEffect(() => {
    if (messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === "function") {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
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
      className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Messages with Support</h2>
              {booking && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    booking.isClosed
                      ? "bg-slate-200 text-slate-700"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {booking.isClosed ? "Closed" : "Open"}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Ask our team about pickup times, itinerary details, or special requests.
            </p>
          </div>
        </div>
        {!isExpired && !isRevoked && !isInvalid && (
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="p-6 text-center text-sm text-slate-500" data-testid="guest-messages-loading">
          Loading conversation...
        </div>
      ) : isError || !booking ? (
        <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
          {isExpired ? (
            <Clock className="h-8 w-8 text-amber-500" />
          ) : isRevoked ? (
            <AlertTriangle className="h-8 w-8 text-amber-500" />
          ) : (
            <AlertCircle className="h-8 w-8 text-rose-500" />
          )}
          <p className="max-w-md text-sm text-slate-600">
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
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="max-h-[420px] space-y-3 overflow-y-auto bg-slate-50/50 p-4 sm:p-5">
            {messages.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No messages yet. Send a message below to reach our team.
              </div>
            ) : (
              messages.map((msg) => {
                const isGuestSender = msg.senderRole === "GUEST" || msg.senderRole === "CUSTOMER";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isGuestSender ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm sm:max-w-[75%] ${
                        isGuestSender
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-200 bg-white text-slate-900"
                      }`}
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold">{msg.senderName}</span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                            isGuestSender
                              ? "border-emerald-400 bg-emerald-500/40 text-white"
                              : ROLE_BADGE_CLASSES[msg.senderRole]
                          }`}
                        >
                          {ROLE_BADGE_LABELS[msg.senderRole]}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {msg.body}
                      </p>
                      <div
                        className={`mt-1.5 flex items-center justify-end gap-2 text-[11px] ${
                          isGuestSender ? "text-emerald-100" : "text-slate-400"
                        }`}
                      >
                        <span>{formatMessageTime(msg.createdAt)}</span>
                        {isGuestSender ? (
                          <span className="inline-flex items-center gap-0.5">
                            {msg.isReadByAdmin ? (
                              <>
                                <CheckCheck className="h-3.5 w-3.5" />
                                <span>Read</span>
                              </>
                            ) : (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Unread</span>
                              </>
                            )}
                          </span>
                        ) : (
                          <span>{msg.isReadByCustomer ? "Read" : "Unread"}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-200 bg-white p-4">
            {booking.isClosed ? (
              <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2.5 text-sm text-slate-600">
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  This conversation has been closed by support and can no longer receive new
                  messages.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSend} className="space-y-2">
                <textarea
                  rows={2}
                  value={draftBody}
                  onChange={(e) => {
                    setDraftBody(e.target.value);
                    if (sendError) setSendError(null);
                  }}
                  maxLength={MAX_MESSAGE_LENGTH}
                  placeholder="Write a message to our support team..."
                  aria-label="Guest message body"
                  className="w-full resize-none rounded-lg border border-slate-200 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                {sendError && <p className="text-xs text-rose-600">{sendError}</p>}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    {draftBody.length} / {MAX_MESSAGE_LENGTH}
                  </span>
                  <button
                    type="submit"
                    disabled={isSending || draftBody.trim().length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    <span>{isSending ? "Sending..." : "Send"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      )}
    </section>
  );
}
