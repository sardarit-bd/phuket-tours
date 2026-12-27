"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, MessageCircle, RefreshCw } from "lucide-react";
import {
  useGetBookingMessagesQuery,
  useGetConversationsQuery,
  useGetUnreadMessageCountQuery,
  useMarkBookingMessagesReadMutation,
  useSendBookingMessageMutation,
} from "../api/messages-api";
import { usePageVisibility } from "../hooks/use-page-visibility";
import { useMessageSocket } from "../hooks/use-message-socket";
import {
  ACTIVE_CONVERSATION_POLLING_INTERVAL_MS,
  INBOX_POLLING_INTERVAL_MS,
  UNREAD_COUNT_POLLING_INTERVAL_MS,
} from "./admin-staff-messages-inbox";
import {
  ConversationHeader,
  ConversationList,
  MAX_MESSAGE_LENGTH,
  MessageComposer,
  MessageTimeline,
  type ReadFilter,
} from "./message-primitives";

export function isSecondCustomerMessageFailureSimulationEnabled(): boolean {
  return process.env.NODE_ENV !== "production";
}

export function CustomerMessagesInbox() {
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
  const [sendErrorTitle, setSendErrorTitle] = React.useState<string | null>(null);

  const lastMarkedRef = React.useRef<string | null>(null);
  const sentCountByBookingRef = React.useRef<Map<string, number>>(new Map());

  const { isConnected: isSocketConnected } = useMessageSocket({
    enabled: true,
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
      pollingInterval: shouldFallbackPoll ? INBOX_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
      refetchOnMountOrArgChange: true,
    },
  );

  const { data: unreadCountRes } = useGetUnreadMessageCountQuery(undefined, {
    pollingInterval: shouldFallbackPoll ? UNREAD_COUNT_POLLING_INTERVAL_MS : 0,
    skipPollingIfUnfocused: true,
  });

  const {
    data: activeConversationRes,
    isLoading: isLoadingMessages,
    isError: isMessagesError,
    error: messagesError,
    refetch: refetchMessages,
  } = useGetBookingMessagesQuery(
    { bookingId: selectedBookingId || "", page: 1, limit: 100 },
    {
      skip: !selectedBookingId,
      pollingInterval: shouldFallbackPoll ? ACTIVE_CONVERSATION_POLLING_INTERVAL_MS : 0,
      skipPollingIfUnfocused: true,
      refetchOnMountOrArgChange: true,
    },
  );

  const [sendBookingMessage, { isLoading: isSending }] = useSendBookingMessageMutation();
  const [markBookingMessagesRead] = useMarkBookingMessagesReadMutation();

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
    if (!selectedBookingId) return;
    const hasUnread =
      (selectedSummary && selectedSummary.unreadCount > 0) ||
      activeMessages.some(
        (m) => (m.senderRole === "ADMIN" || m.senderRole === "STAFF") && !m.isReadByCustomer,
      );

    if (!hasUnread) return;
    const markKey = `${selectedBookingId}:${activeMessages.length}:${selectedSummary?.unreadCount ?? 0}`;
    if (lastMarkedRef.current === markKey) return;
    lastMarkedRef.current = markKey;

    markBookingMessagesRead({ bookingId: selectedBookingId }).catch(() => {
      lastMarkedRef.current = null;
    });
  }, [selectedBookingId, selectedSummary, activeMessages, markBookingMessagesRead]);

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
    setSendErrorTitle(null);

    // Controlled non-production simulation: after 1st customer message for a booking
    // (either already persisted in activeMessages or sent in this session), intercept
    // every subsequent attempt client-side without calling the backend API.
    const existingCustomerMessageCount = activeMessages.filter(
      (m) => m.senderRole === "CUSTOMER",
    ).length;
    const priorSessionSentCount = sentCountByBookingRef.current.get(selectedBookingId) ?? 0;
    const totalCustomerMessages = Math.max(existingCustomerMessageCount, priorSessionSentCount);

    if (isSecondCustomerMessageFailureSimulationEnabled() && totalCustomerMessages >= 1) {
      setSendErrorTitle("Message Failed");
      setSendError("Unable to send your message. Something went wrong. Please try again later.");
      return;
    }

    try {
      await sendBookingMessage({ bookingId: selectedBookingId, body: trimmed }).unwrap();
      sentCountByBookingRef.current.set(selectedBookingId, totalCustomerMessages + 1);
      setDraftBody("");
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setSendErrorTitle(null);
      setSendError(apiErr?.data?.message || "Failed to send message. Please try again.");
    }
  };

  const errorStatus = (messagesError as { status?: number } | undefined)?.status;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-outfit text-xl font-bold tracking-tight text-[#18282A] sm:text-2xl">
            My Messages
          </h1>
          <p className="text-xs text-[#74818A] sm:text-sm">
            Communicate with our support team about your bookings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            data-testid="customer-unread-badge"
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
          ariaLabel="My conversations"
          conversations={visibleConversations}
          selectedBookingId={selectedBookingId}
          searchValue={searchInput}
          searchPlaceholder="Search booking # or tour name..."
          searchAriaLabel="Search my conversations"
          onSearchChange={setSearchInput}
          readFilter={readFilter}
          onReadFilterChange={setReadFilter}
          isLoading={isLoadingConversations}
          loadingTestId="customer-conversations-loading"
          isError={isConversationsError}
          errorMessage="Failed to load your conversations."
          onRetry={refetchConversations}
          onSelect={(id) => {
            setSelectedBookingId(id);
            setSendError(null);
          }}
          emptyTitle={debouncedSearch ? "No conversations found" : "No conversations yet"}
          emptyDescription={
            debouncedSearch
              ? "Try a different booking number or tour name."
              : "Have a question about one of your bookings? Open your booking details and contact our support team."
          }
          emptyAction={
            !debouncedSearch ? (
              <Link
                href="/dashboard/bookings"
                className="mt-1 inline-flex items-center rounded-lg bg-[#176779] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#125362]"
              >
                View My Bookings
              </Link>
            ) : undefined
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
              <p className="text-sm font-semibold text-[#18282A]">Select a booking</p>
              <p className="max-w-xs text-xs leading-relaxed text-[#74818A]">
                Choose one of your bookings from the left to view messages or contact our
                support team.
              </p>
            </div>
          ) : isLoadingMessages ? (
            <div className="flex flex-1 items-center justify-center p-8 text-xs text-[#74818A]">
              Loading messages...
            </div>
          ) : isMessagesError || !activeBooking ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 p-8 text-center">
              <AlertCircle className="h-7 w-7 text-rose-500" />
              <p className="text-xs text-[#526067]">
                {errorStatus === 403
                  ? "You do not have permission to access this conversation."
                  : "Unable to load this conversation."}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBookingId(null)}
                  className="rounded-lg border border-[#E5EAED] bg-white px-3 py-1.5 text-xs font-medium text-[#18282A] hover:bg-[#F8FAFB]"
                >
                  Back to Inbox
                </button>
                {errorStatus !== 403 && (
                  <button
                    type="button"
                    onClick={() => refetchMessages()}
                    className="rounded-lg bg-[#176779] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#125362]"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <ConversationHeader
                title={activeBooking.serviceName}
                bookingReference={
                  activeBooking.bookingNumber || activeBooking.id.slice(0, 8).toUpperCase()
                }
                subtitle={`Support conversation for ${activeBooking.customerName}`}
                avatarLabel={activeBooking.serviceName}
                avatarUrl={activeBooking.customerAvatarUrl}
                bookingStatus={activeBooking.status}
                isClosed={activeBooking.isClosed}
                onBack={() => setSelectedBookingId(null)}
              />

              <MessageTimeline
                messages={activeMessages}
                conversationKey={activeBooking.id}
                isOutgoingMessage={(m) => m.senderRole === "CUSTOMER" || m.senderRole === "GUEST"}
                isReadForMessage={(m) =>
                  m.senderRole === "CUSTOMER" || m.senderRole === "GUEST"
                    ? m.isReadByAdmin
                    : m.isReadByCustomer
                }
                emptyTitle="Start a Conversation"
                emptyDescription="Send us a message about this booking and our support team will get back to you."
              />

              <MessageComposer
                value={draftBody}
                onChange={(val) => {
                  setDraftBody(val);
                  if (sendError) {
                    setSendError(null);
                    setSendErrorTitle(null);
                  }
                }}
                onSubmit={handleSendMessage}
                isSending={isSending}
                isClosed={activeBooking.isClosed}
                closedNotice="This conversation has been closed by support and can no longer receive new messages."
                placeholder="Write a message about your booking..."
                ariaLabel="Message body"
                error={sendError}
                errorTitle={sendErrorTitle}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
