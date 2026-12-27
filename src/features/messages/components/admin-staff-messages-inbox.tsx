"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Lock,
  MessageCircle,
  RefreshCw,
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
import { useMessageSocket } from "../hooks/use-message-socket";
import {
  ConversationHeader,
  ConversationList,
  MAX_MESSAGE_LENGTH,
  MessageComposer,
  MessageTimeline,
  type ReadFilter,
} from "./message-primitives";

export const INBOX_POLLING_INTERVAL_MS = 30_000;
export const ACTIVE_CONVERSATION_POLLING_INTERVAL_MS = 10_000;
export const UNREAD_COUNT_POLLING_INTERVAL_MS = 30_000;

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

  const { isConnected: isSocketConnected } = useMessageSocket({
    enabled: hasAccess,
    mode: "user",
    activeBookingId: selectedBookingId,
  });

  const shouldFallbackPoll = isTabVisible && !isSocketConnected;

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
      pollingInterval: shouldFallbackPoll ? INBOX_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
      refetchOnMountOrArgChange: true,
    },
  );

  const { data: unreadCountRes } = useGetUnreadMessageCountQuery(undefined, {
    skip: !hasAccess,
    pollingInterval: shouldFallbackPoll ? UNREAD_COUNT_POLLING_INTERVAL_MS : 0,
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
      pollingInterval: shouldFallbackPoll ? ACTIVE_CONVERSATION_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
      refetchOnMountOrArgChange: true,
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
      lastMarkedRef.current = null;
    });
  }, [hasAccess, selectedBookingId, selectedSummary, activeMessages, markBookingMessagesRead]);

  if (!hasAccess) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <AlertCircle className="h-4 w-4" />
          <span>Access Restricted</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed">
          You do not have permission to view booking messages. Please contact an administrator
          to grant the <code>bookings.view</code> permission.
        </p>
      </div>
    );
  }

  const handleSendMessage = async () => {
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-outfit text-xl font-bold tracking-tight text-[#18282A] sm:text-2xl">
            Messages Inbox
          </h1>
          <p className="text-xs text-[#74818A] sm:text-sm">
            Shared booking conversations with customers and guests.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            data-testid="unread-badge-summary"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBE3E8] bg-[#EBF4F6] px-3 py-1.5 text-xs font-semibold text-[#176779]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{unreadMessagesCount} Unread</span>
          </div>
          <button
            type="button"
            onClick={() => {
              refetchConversations();
              if (selectedBookingId) refetchMessages();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAED] bg-white px-3 py-1.5 text-xs font-medium text-[#18282A] transition-colors hover:bg-[#F8FAFB]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#74818A]" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Two-Column Support Inbox */}
      <div className="grid h-[calc(100vh-13.5rem)] min-h-[540px] max-h-[780px] overflow-hidden rounded-xl border border-[#E5EAED] bg-white md:grid-cols-[310px_1fr] lg:grid-cols-[336px_1fr]">
        <ConversationList
          ariaLabel="Conversation list"
          conversations={visibleConversations}
          selectedBookingId={selectedBookingId}
          searchValue={searchInput}
          searchPlaceholder="Search booking # or customer..."
          searchAriaLabel="Search conversations"
          onSearchChange={setSearchInput}
          readFilter={readFilter}
          onReadFilterChange={setReadFilter}
          isLoading={isLoadingConversations}
          loadingTestId="conversations-loading"
          isError={isConversationsError}
          errorMessage="Failed to load conversations."
          onRetry={refetchConversations}
          showCustomerName
          onSelect={(id) => {
            setSelectedBookingId(id);
            setSendError(null);
            setActionError(null);
          }}
          emptyTitle="No conversations found"
          emptyDescription={
            debouncedSearch
              ? "Try a different booking number or customer name."
              : "New customer conversations will appear here."
          }
          hiddenOnMobile={Boolean(selectedBookingId)}
        />

        <section
          aria-label="Active conversation"
          className={`flex min-h-0 flex-col bg-[#F8FAFB] ${
            selectedBookingId ? "flex" : "hidden md:flex"
          }`}
        >
          {!selectedBookingId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5EAED] bg-white text-[#9AA5AC]">
                <MessageCircle className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[#18282A]">Select a conversation</p>
              <p className="max-w-xs text-xs leading-relaxed text-[#74818A]">
                Choose a booking from the left sidebar to review message history and reply to
                the customer.
              </p>
            </div>
          ) : isLoadingMessages ? (
            <div
              className="flex flex-1 items-center justify-center p-8 text-xs text-[#74818A]"
              data-testid="messages-loading"
            >
              Loading messages...
            </div>
          ) : isMessagesError || !activeBooking ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 p-8 text-center">
              <AlertCircle className="h-7 w-7 text-rose-500" />
              <p className="text-xs text-[#526067]">Unable to load this conversation.</p>
              <button
                type="button"
                onClick={() => refetchMessages()}
                className="rounded-lg bg-[#176779] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#125362]"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <ConversationHeader
                title={activeBooking.customerName}
                bookingReference={
                  activeBooking.bookingNumber || activeBooking.id.slice(0, 8).toUpperCase()
                }
                subtitle={activeBooking.serviceName}
                avatarLabel={activeBooking.customerName}
                avatarUrl={activeBooking.customerAvatarUrl}
                bookingStatus={activeBooking.status}
                isGuest={activeBooking.isGuest}
                isClosed={activeBooking.isClosed}
                onBack={() => setSelectedBookingId(null)}
                actions={
                  isAdmin ? (
                    <button
                      type="button"
                      disabled={isClosing || isReopening}
                      onClick={handleToggleConversationStatus}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        activeBooking.isClosed
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "border-[#E5EAED] bg-white text-[#526067] hover:bg-[#F8FAFB]"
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
                  ) : undefined
                }
              />

              {actionError && (
                <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
                  {actionError}
                </div>
              )}

              <MessageTimeline
                messages={activeMessages}
                conversationKey={activeBooking.id}
                isOutgoingMessage={(m) => m.senderRole === "ADMIN" || m.senderRole === "STAFF"}
                isReadForMessage={(m) =>
                  m.senderRole === "ADMIN" || m.senderRole === "STAFF"
                    ? m.isReadByCustomer
                    : m.isReadByAdmin
                }
                emptyTitle="No messages yet"
                emptyDescription="Messages for this booking will appear here."
              />

              <MessageComposer
                value={draftBody}
                onChange={(val) => {
                  setDraftBody(val);
                  if (sendError) setSendError(null);
                }}
                onSubmit={handleSendMessage}
                isSending={isSending}
                isClosed={activeBooking.isClosed}
                closedNotice="This conversation is closed and cannot receive new messages until reopened by an administrator."
                placeholder="Write a reply..."
                ariaLabel="Message body"
                error={sendError}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
