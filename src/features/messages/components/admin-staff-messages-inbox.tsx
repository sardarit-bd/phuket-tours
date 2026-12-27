"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  Lock,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  Unlock,
} from "lucide-react";
import { useModulePermissions } from "@/features/admin/context/module-permissions";
import {
  useCloseConversationMutation,
  useGetBookingMessagesQuery,
  useGetConversationsQuery,
  useGetUnreadMessageCountQuery,
  useMarkBookingMessagesReadMutation,
  useReopenConversationMutation,
  useSendBookingMessageMutation,
} from "../api/messages-api";
import { usePageVisibility } from "../hooks/use-page-visibility";
import type { ConversationSummary, MessageSenderRole } from "../types/message";

export const INBOX_POLLING_INTERVAL_MS = 30_000;
export const ACTIVE_CONVERSATION_POLLING_INTERVAL_MS = 10_000;
export const UNREAD_COUNT_POLLING_INTERVAL_MS = 30_000;
const MAX_MESSAGE_LENGTH = 2000;

type ReadFilter = "ALL" | "UNREAD" | "READ";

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

export function AdminStaffMessagesInbox() {
  const { isAdmin, can } = useModulePermissions();
  const hasAccess = isAdmin || can("bookings.view");
  const isTabVisible = usePageVisibility();
  const searchParams = useSearchParams();
  const initialBookingId = searchParams?.get("bookingId") || null;

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [readFilter, setReadFilter] = React.useState<ReadFilter>("ALL");
  const [selectedBookingId, setSelectedBookingId] = React.useState<string | null>(
    initialBookingId,
  );
  const [draftBody, setDraftBody] = React.useState("");
  const [sendError, setSendError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const lastMarkedRef = React.useRef<string | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    if (initialBookingId) {
      setSelectedBookingId(initialBookingId);
    }
  }, [initialBookingId]);

  const {
    data: conversationsRes,
    isLoading: isLoadingConversations,
    isError: isConversationsError,
    refetch: refetchConversations,
  } = useGetConversationsQuery(
    {
      page: 1,
      limit: 50,
      search: debouncedSearch || undefined,
      unreadOnly: readFilter === "UNREAD" ? true : undefined,
    },
    {
      skip: !hasAccess,
      pollingInterval: isTabVisible ? INBOX_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
    },
  );

  const { data: unreadCountRes } = useGetUnreadMessageCountQuery(undefined, {
    skip: !hasAccess,
    pollingInterval: isTabVisible ? UNREAD_COUNT_POLLING_INTERVAL_MS : 0,
    skipPollingIfUnfocused: true,
  });

  const {
    data: activeConversationRes,
    isLoading: isLoadingMessages,
    isError: isMessagesError,
    refetch: refetchMessages,
  } = useGetBookingMessagesQuery(
    { bookingId: selectedBookingId || "", page: 1, limit: 100 },
    {
      skip: !hasAccess || !selectedBookingId,
      pollingInterval: isTabVisible ? ACTIVE_CONVERSATION_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
    },
  );

  const [sendBookingMessage, { isLoading: isSending }] = useSendBookingMessageMutation();
  const [markBookingMessagesRead] = useMarkBookingMessagesReadMutation();
  const [closeConversation, { isLoading: isClosing }] = useCloseConversationMutation();
  const [reopenConversation, { isLoading: isReopening }] = useReopenConversationMutation();

  const rawConversations = React.useMemo(
    () => conversationsRes?.data?.conversations ?? [],
    [conversationsRes],
  );

  const visibleConversations = React.useMemo(() => {
    if (readFilter === "READ") {
      return rawConversations.filter((c) => c.unreadCount === 0);
    }
    return rawConversations;
  }, [rawConversations, readFilter]);

  const unreadMessagesCount = unreadCountRes?.data?.unreadMessages ?? 0;
  const activeBooking = activeConversationRes?.data?.booking ?? null;
  const activeMessages = React.useMemo(
    () => activeConversationRes?.data?.messages ?? [],
    [activeConversationRes],
  );

  const selectedSummary = React.useMemo(
    () => rawConversations.find((c) => c.bookingId === selectedBookingId) ?? null,
    [rawConversations, selectedBookingId],
  );

  // Automatically mark unread messages as read when opening a conversation
  React.useEffect(() => {
    if (!hasAccess || !selectedBookingId) return;
    const hasUnread =
      (selectedSummary && selectedSummary.unreadCount > 0) ||
      activeMessages.some(
        (m) => (m.senderRole === "CUSTOMER" || m.senderRole === "GUEST") && !m.isReadByAdmin,
      );

    if (!hasUnread) return;
    const markKey = `${selectedBookingId}:${activeMessages.length}:${selectedSummary?.unreadCount ?? 0}`;
    if (lastMarkedRef.current === markKey) return;
    lastMarkedRef.current = markKey;

    markBookingMessagesRead({ bookingId: selectedBookingId }).catch(() => {
      // Allow retry on next refresh if marking read failed
      lastMarkedRef.current = null;
    });
  }, [hasAccess, selectedBookingId, selectedSummary, activeMessages, markBookingMessagesRead]);

  // Scroll to bottom when new messages arrive
  React.useEffect(() => {
    if (messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === "function") {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeMessages.length, selectedBookingId]);

  if (!hasAccess) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <div className="flex items-center gap-2 font-semibold">
          <AlertCircle className="h-5 w-5" />
          <span>Access Restricted</span>
        </div>
        <p className="mt-2 text-sm">
          You do not have permission to view booking messages. Please contact an administrator
          to grant the <code>bookings.view</code> permission.
        </p>
      </div>
    );
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingId || activeBooking?.isClosed) return;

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
      await sendBookingMessage({ bookingId: selectedBookingId, body: trimmed }).unwrap();
      setDraftBody("");
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setSendError(apiErr?.data?.message || "Failed to send message. Please try again.");
    }
  };

  const handleToggleConversationStatus = async () => {
    if (!isAdmin || !activeBooking) return;
    setActionError(null);
    try {
      if (activeBooking.isClosed) {
        await reopenConversation({ bookingId: activeBooking.id }).unwrap();
      } else {
        await closeConversation({ bookingId: activeBooking.id }).unwrap();
      }
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setActionError(apiErr?.data?.message || "Failed to update conversation status.");
    }
  };

  const renderConversationRow = (conv: ConversationSummary) => {
    const isSelected = conv.bookingId === selectedBookingId;
    const displayRef = conv.bookingNumber || conv.bookingId.slice(0, 8).toUpperCase();

    return (
      <button
        key={conv.bookingId}
        type="button"
        onClick={() => {
          setSelectedBookingId(conv.bookingId);
          setSendError(null);
          setActionError(null);
        }}
        className={`w-full border-b border-slate-100 p-4 text-left transition-colors hover:bg-slate-50 ${
          isSelected ? "bg-indigo-50/70 border-l-4 border-l-indigo-600" : "bg-white"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-indigo-700">
                {displayRef}
              </span>
              {conv.isGuest && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                  Guest
                </span>
              )}
              {conv.isClosed && (
                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                  Closed
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-sm font-semibold text-slate-900">
              {conv.customerName}
            </p>
            <p className="truncate text-xs text-slate-500">{conv.serviceName}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {conv.lastMessage && (
              <span className="text-[11px] text-slate-400">
                {formatMessageTime(conv.lastMessage.createdAt)}
              </span>
            )}
            {conv.unreadCount > 0 ? (
              <span
                aria-label={`${conv.unreadCount} unread`}
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-semibold text-white"
              >
                {conv.unreadCount}
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">Read</span>
            )}
          </div>
        </div>
        {conv.lastMessage && (
          <p className="mt-2 line-clamp-1 text-xs text-slate-600">
            <span className="font-medium">{conv.lastMessage.senderName}:</span>{" "}
            {conv.lastMessage.body}
          </p>
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Messages Inbox
          </h1>
          <p className="text-sm text-slate-500">
            Shared booking conversations with customers and guests.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            data-testid="unread-badge-summary"
            className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-800"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{unreadMessagesCount} Unread</span>
          </div>
          <button
            type="button"
            onClick={() => {
              refetchConversations();
              if (selectedBookingId) refetchMessages();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Split Container */}
      <div className="grid min-h-[600px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-[360px_1fr]">
        {/* Left Pane: Conversation List */}
        <section
          aria-label="Conversation list"
          className={`flex flex-col border-r border-slate-200 ${
            selectedBookingId ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="border-b border-slate-200 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search booking # or customer..."
                aria-label="Search conversations"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-2.5 flex gap-1.5" role="tablist" aria-label="Filter conversations">
              {(["ALL", "UNREAD", "READ"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={readFilter === tab}
                  onClick={() => setReadFilter(tab)}
                  className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    readFilter === tab
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab === "ALL" ? "All" : tab === "UNREAD" ? "Unread" : "Read"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoadingConversations ? (
              <div className="space-y-3 p-4" data-testid="conversations-loading">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-20 animate-pulse rounded-lg bg-slate-100" />
                ))}
              </div>
            ) : isConversationsError ? (
              <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                <AlertCircle className="h-8 w-8 text-rose-500" />
                <p className="text-sm text-slate-600">
                  Failed to load conversations.
                </p>
                <button
                  type="button"
                  onClick={() => refetchConversations()}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Retry
                </button>
              </div>
            ) : visibleConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-8 text-center text-slate-500">
                <MessageCircle className="h-8 w-8 text-slate-300" />
                <p className="text-sm font-medium text-slate-700">No conversations found</p>
                <p className="text-xs">
                  {debouncedSearch
                    ? "Try a different booking number or customer name."
                    : "Booking conversations will appear here."}
                </p>
              </div>
            ) : (
              visibleConversations.map(renderConversationRow)
            )}
          </div>
        </section>

        {/* Right Pane: Active Conversation */}
        <section
          aria-label="Active conversation"
          className={`flex flex-col bg-slate-50/50 ${
            selectedBookingId ? "flex" : "hidden md:flex"
          }`}
        >
          {!selectedBookingId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-slate-500">
              <MessageCircle className="h-10 w-10 text-slate-300" />
              <p className="text-base font-medium text-slate-700">
                Select a conversation
              </p>
              <p className="max-w-sm text-sm">
                Choose a booking from the left to view its message history and reply to the
                customer.
              </p>
            </div>
          ) : isLoadingMessages ? (
            <div className="flex flex-1 items-center justify-center p-8" data-testid="messages-loading">
              <div className="text-sm text-slate-500">Loading messages...</div>
            </div>
          ) : isMessagesError || !activeBooking ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <AlertCircle className="h-8 w-8 text-rose-500" />
              <p className="text-sm text-slate-600">
                Unable to load this conversation.
              </p>
              <button
                type="button"
                onClick={() => refetchMessages()}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* Conversation Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedBookingId(null)}
                    aria-label="Back to conversations"
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-indigo-700">
                        {activeBooking.bookingNumber || activeBooking.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {activeBooking.customerName}
                      </span>
                      {activeBooking.isGuest && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                          Guest
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          activeBooking.isClosed
                            ? "bg-slate-200 text-slate-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {activeBooking.isClosed ? "Closed" : "Open"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{activeBooking.serviceName}</p>
                  </div>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    disabled={isClosing || isReopening}
                    onClick={handleToggleConversationStatus}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                      activeBooking.isClosed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {activeBooking.isClosed ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        <span>Reopen Conversation</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>Close Conversation</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {actionError && (
                <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
                  {actionError}
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {activeMessages.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500">
                    No messages in this conversation yet.
                  </div>
                ) : (
                  activeMessages.map((msg) => {
                    const isTeamSender = msg.senderRole === "ADMIN" || msg.senderRole === "STAFF";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isTeamSender ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm sm:max-w-[75%] ${
                            isTeamSender
                              ? "bg-indigo-600 text-white"
                              : "border border-slate-200 bg-white text-slate-900"
                          }`}
                        >
                          <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold">{msg.senderName}</span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                                isTeamSender
                                  ? "border-indigo-400 bg-indigo-500/40 text-white"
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
                              isTeamSender ? "text-indigo-100" : "text-slate-400"
                            }`}
                          >
                            <span>{formatMessageTime(msg.createdAt)}</span>
                            {isTeamSender ? (
                              <span className="inline-flex items-center gap-0.5">
                                {msg.isReadByCustomer ? (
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
                              <span>{msg.isReadByAdmin ? "Read" : "Unread"}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <div className="border-t border-slate-200 bg-white p-3">
                {activeBooking.isClosed ? (
                  <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2.5 text-sm text-slate-600">
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>
                      This conversation is closed and cannot receive new messages until reopened
                      by an administrator.
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="space-y-2">
                    <textarea
                      rows={2}
                      value={draftBody}
                      onChange={(e) => {
                        setDraftBody(e.target.value);
                        if (sendError) setSendError(null);
                      }}
                      maxLength={MAX_MESSAGE_LENGTH}
                      placeholder="Write a plain-text reply..."
                      aria-label="Message body"
                      className="w-full resize-none rounded-lg border border-slate-200 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                    />
                    {sendError && <p className="text-xs text-rose-600">{sendError}</p>}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        {draftBody.length} / {MAX_MESSAGE_LENGTH}
                      </span>
                      <button
                        type="submit"
                        disabled={isSending || draftBody.trim().length === 0}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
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
      </div>
    </div>
  );
}
