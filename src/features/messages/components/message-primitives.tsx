"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  Loader2,
  Lock,
  MessageCircle,
  Search,
  Send,
} from "lucide-react";
import type {
  BookingMessageItem,
  ConversationSummary,
} from "../types/message";

export const MAX_MESSAGE_LENGTH = 2000;
export type ReadFilter = "ALL" | "UNREAD" | "READ";

export function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(label: string): string {
  const cleaned = label.trim();
  if (!cleaned) return "QT";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/* -------------------------------------------------------------------------- */
/* ParticipantAvatar                                                          */
/* -------------------------------------------------------------------------- */

export interface ParticipantAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "accent";
  className?: string;
}

const AVATAR_SIZE_CLASSES = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-10 w-10 text-xs",
} as const;

export function ParticipantAvatar({
  name,
  avatarUrl,
  size = "md",
  variant = "default",
  className = "",
}: ParticipantAvatarProps) {
  const [imageError, setImageError] = React.useState(false);
  const trimmedUrl = typeof avatarUrl === "string" ? avatarUrl.trim() : "";

  React.useEffect(() => {
    setImageError(false);
  }, [trimmedUrl]);

  const showImage = Boolean(trimmedUrl) && !imageError;
  const initials = getInitials(name);

  if (showImage) {
    return (
      <img
        src={trimmedUrl}
        alt={name}
        onError={() => setImageError(true)}
        className={`shrink-0 rounded-full object-cover ${AVATAR_SIZE_CLASSES[size]} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      role="img"
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${
        AVATAR_SIZE_CLASSES[size]
      } ${
        variant === "accent"
          ? "bg-[#176779] text-white"
          : "bg-[#E8F2F4] text-[#176779]"
      } ${className}`}
    >
      {initials}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ConversationListItem                                                       */
/* -------------------------------------------------------------------------- */

export interface ConversationListItemProps {
  conversation: ConversationSummary;
  isSelected: boolean;
  showCustomerName?: boolean;
  onSelect: (bookingId: string) => void;
}

export function ConversationListItem({
  conversation,
  isSelected,
  showCustomerName = false,
  onSelect,
}: ConversationListItemProps) {
  const displayRef =
    conversation.bookingNumber || conversation.bookingId.slice(0, 8).toUpperCase();
  const hasUnread = conversation.unreadCount > 0;
  const primaryTitle = showCustomerName
    ? conversation.customerName
    : conversation.serviceName;

  return (
    <button
      type="button"
      onClick={() => onSelect(conversation.bookingId)}
      className={`group mx-2 my-1 flex w-[calc(100%-1rem)] items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
        isSelected ? "bg-[#EFF5F7]" : "bg-white hover:bg-[#F7FAFB]"
      }`}
    >
      <ParticipantAvatar
        name={primaryTitle}
        avatarUrl={showCustomerName ? conversation.customerAvatarUrl : null}
        size="lg"
        variant={isSelected ? "accent" : "default"}
        className="mt-0.5"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p
              className={`truncate text-sm text-[#18282A] ${
                hasUnread ? "font-semibold" : "font-medium"
              }`}
            >
              {primaryTitle}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] font-medium tracking-tight text-[#176779]">
                {displayRef}
              </span>
              {showCustomerName && (
                <span className="truncate text-[11px] text-[#74818A]">
                  · {conversation.serviceName}
                </span>
              )}
              {conversation.isClosed && (
                <span className="rounded bg-[#F4F6F8] px-1.5 py-0.2 text-[10px] font-medium text-[#74818A]">
                  Closed
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            {conversation.lastMessage && (
              <span className="text-[11px] tabular-nums text-[#9AA5AC]">
                {formatMessageTime(conversation.lastMessage.createdAt)}
              </span>
            )}
            {hasUnread && (
              <span
                aria-label={`${conversation.unreadCount} unread`}
                className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#176779] px-1.5 text-[10px] font-semibold text-white"
              >
                {conversation.unreadCount}
              </span>
            )}
          </div>
        </div>

        {/* Clean preview without role/sender prefixes */}
        {conversation.lastMessage && (
          <p
            className={`mt-1 truncate text-xs ${
              hasUnread ? "font-medium text-[#18282A]" : "text-[#74818A]"
            }`}
          >
            {conversation.lastMessage.body}
          </p>
        )}
      </div>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* ConversationList                                                           */
/* -------------------------------------------------------------------------- */

export interface ConversationListProps {
  ariaLabel: string;
  conversations: ConversationSummary[];
  selectedBookingId: string | null;
  searchValue: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  onSearchChange: (value: string) => void;
  readFilter: ReadFilter;
  onReadFilterChange: (filter: ReadFilter) => void;
  isLoading: boolean;
  loadingTestId?: string;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
  showCustomerName?: boolean;
  onSelect: (bookingId: string) => void;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: React.ReactNode;
  hiddenOnMobile?: boolean;
}

export function ConversationList({
  ariaLabel,
  conversations,
  selectedBookingId,
  searchValue,
  searchPlaceholder,
  searchAriaLabel,
  onSearchChange,
  readFilter,
  onReadFilterChange,
  isLoading,
  loadingTestId,
  isError,
  errorMessage,
  onRetry,
  showCustomerName = false,
  onSelect,
  emptyTitle,
  emptyDescription,
  emptyAction,
  hiddenOnMobile = false,
}: ConversationListProps) {
  return (
    <section
      aria-label={ariaLabel}
      className={`flex min-h-0 flex-col border-r border-[#E5EAED] bg-white ${
        hiddenOnMobile ? "hidden md:flex" : "flex"
      }`}
    >
      <div className="border-b border-[#E5EAED] p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9AA5AC]" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchAriaLabel}
            className="h-9 w-full rounded-lg border border-[#E5EAED] bg-[#F8FAFB] pl-8.5 pr-3 text-xs text-[#18282A] placeholder:text-[#9AA5AC] transition-colors focus:border-[#176779] focus:bg-white focus:outline-none"
          />
        </div>

        <div
          className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-[#F4F6F8] p-1"
          role="tablist"
          aria-label="Filter conversations"
        >
          {(["ALL", "UNREAD", "READ"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={readFilter === tab}
              onClick={() => onReadFilterChange(tab)}
              className={`rounded-md py-1 text-xs font-medium transition-colors ${
                readFilter === tab
                  ? "bg-white text-[#18282A] shadow-2xs"
                  : "text-[#74818A] hover:text-[#18282A]"
              }`}
            >
              {tab === "ALL" ? "All" : tab === "UNREAD" ? "Unread" : "Read"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {isLoading ? (
          <div className="space-y-2 p-3" data-testid={loadingTestId}>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-18 animate-pulse rounded-lg bg-[#F4F6F8]" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-2.5 p-6 text-center">
            <AlertCircle className="h-7 w-7 text-rose-500" />
            <p className="text-xs text-[#526067]">{errorMessage}</p>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg bg-[#176779] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#125362]"
            >
              Retry
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 p-8 text-center">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5EAED] bg-[#F8FAFB] text-[#9AA5AC]">
              <MessageCircle className="h-4 w-4" />
            </div>
            <p className="text-sm font-semibold text-[#18282A]">{emptyTitle}</p>
            <p className="max-w-[230px] text-xs leading-relaxed text-[#74818A]">
              {emptyDescription}
            </p>
            {emptyAction}
          </div>
        ) : (
          conversations.map((conv) => (
            <ConversationListItem
              key={conv.bookingId}
              conversation={conv}
              isSelected={conv.bookingId === selectedBookingId}
              showCustomerName={showCustomerName}
              onSelect={onSelect}
            />
          ))
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* ConversationHeader                                                         */
/* -------------------------------------------------------------------------- */

export interface ConversationHeaderProps {
  title: string;
  bookingReference?: string | null;
  subtitle?: string;
  avatarLabel?: string;
  avatarUrl?: string | null;
  bookingStatus?: string;
  isGuest?: boolean;
  isClosed?: boolean;
  onBack?: () => void;
  actions?: React.ReactNode;
}

export function ConversationHeader({
  title,
  bookingReference,
  subtitle,
  avatarLabel,
  avatarUrl,
  bookingStatus,
  isGuest = false,
  isClosed,
  onBack,
  actions,
}: ConversationHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAED] bg-white px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to conversations"
            className="rounded-lg p-1.5 text-[#526067] hover:bg-[#F4F6F8] md:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}

        <ParticipantAvatar
          name={avatarLabel || title}
          avatarUrl={avatarUrl}
          size="md"
        />

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {bookingReference && (
              <span className="font-mono text-xs font-bold text-[#176779]">
                {bookingReference}
              </span>
            )}
            <span className="truncate text-sm font-semibold text-[#18282A]">{title}</span>
            {isGuest && (
              <span className="rounded bg-amber-50 px-1.5 py-0.2 text-[10px] font-medium text-amber-700">
                Guest
              </span>
            )}
            {bookingStatus && (
              <span className="rounded bg-[#F4F6F8] px-1.5 py-0.2 text-[10px] font-medium text-[#526067]">
                {bookingStatus}
              </span>
            )}
            {typeof isClosed === "boolean" && (
              <span
                className={`rounded px-1.5 py-0.2 text-[10px] font-medium ${
                  isClosed
                    ? "bg-[#F4F6F8] text-[#526067]"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {isClosed ? "Closed" : "Open"}
              </span>
            )}
          </div>
          {subtitle && <p className="truncate text-xs text-[#74818A]">{subtitle}</p>}
        </div>
      </div>

      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MessageBubble                                                              */
/* -------------------------------------------------------------------------- */

export interface MessageBubbleProps {
  message: BookingMessageItem;
  isOutgoing: boolean;
  isReadByRecipient: boolean;
  showAvatar?: boolean;
  showMeta?: boolean;
}

export function MessageBubble({
  message,
  isOutgoing,
  isReadByRecipient,
  showAvatar = true,
  showMeta = true,
}: MessageBubbleProps) {
  return (
    <div
      className={`flex items-start gap-2.5 ${
        isOutgoing ? "flex-row-reverse" : "flex-row"
      }`}
    >
      {showAvatar ? (
        <ParticipantAvatar
          name={message.senderName}
          avatarUrl={message.senderAvatarUrl}
          size="sm"
          variant={isOutgoing ? "accent" : "default"}
          className="mt-0.5"
        />
      ) : (
        <div className="w-8 shrink-0" aria-hidden="true" />
      )}

      <div
        className={`flex max-w-[82%] flex-col sm:max-w-[68%] ${
          isOutgoing ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
            isOutgoing
              ? "bg-[#176779] text-white"
              : "bg-[#F2F5F7] text-[#18282A]"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{message.body}</p>
        </div>

        {showMeta && (
          <div className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums text-[#9AA5AC]">
            <span>{formatMessageTime(message.createdAt)}</span>
            {isOutgoing && (
              <span
                aria-label={isReadByRecipient ? "Read" : "Unread"}
                className={`inline-flex items-center ${
                  isReadByRecipient ? "text-[#176779]" : "text-[#9AA5AC]"
                }`}
              >
                {isReadByRecipient ? (
                  <CheckCheck className="h-3.5 w-3.5" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MessageTimeline                                                            */
/* -------------------------------------------------------------------------- */

export interface MessageTimelineProps {
  messages: BookingMessageItem[];
  conversationKey: string;
  isOutgoingMessage: (msg: BookingMessageItem) => boolean;
  isReadForMessage: (msg: BookingMessageItem) => boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function MessageTimeline({
  messages,
  conversationKey,
  isOutgoingMessage,
  isReadForMessage,
  emptyTitle = "Start a Conversation",
  emptyDescription = "Send us a message about this booking and our support team will get back to you.",
  className = "",
}: MessageTimelineProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = React.useRef(true);
  const prevConversationKeyRef = React.useRef<string>(conversationKey);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 80;
  };

  React.useEffect(() => {
    const switchedConversation = prevConversationKeyRef.current !== conversationKey;
    prevConversationKeyRef.current = conversationKey;

    if (switchedConversation || isNearBottomRef.current) {
      if (bottomRef.current && typeof bottomRef.current.scrollIntoView === "function") {
        bottomRef.current.scrollIntoView({
          behavior: switchedConversation ? "auto" : "smooth",
        });
      }
    }
  }, [messages.length, conversationKey]);

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className={`flex-1 overflow-y-auto bg-white px-4 py-5 sm:px-6 ${className}`}
    >
      {messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5EAED] bg-[#F8FAFB] text-[#74818A]">
            <MessageCircle className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-[#18282A]">{emptyTitle}</p>
          <p className="max-w-sm text-xs leading-relaxed text-[#74818A]">
            {emptyDescription}
          </p>
        </div>
      ) : (
        <div className="flex flex-col">
          {messages.map((msg, idx) => {
            const prev = idx > 0 ? messages[idx - 1] : null;
            const next = idx < messages.length - 1 ? messages[idx + 1] : null;
            const sameAsPrev =
              Boolean(prev) &&
              prev!.senderRole === msg.senderRole &&
              prev!.senderName === msg.senderName;
            const sameAsNext =
              Boolean(next) &&
              next!.senderRole === msg.senderRole &&
              next!.senderName === msg.senderName;

            return (
              <div
                key={msg.id}
                className={idx === 0 ? "" : sameAsPrev ? "mt-1.5" : "mt-4"}
              >
                <MessageBubble
                  message={msg}
                  isOutgoing={isOutgoingMessage(msg)}
                  isReadByRecipient={isReadForMessage(msg)}
                  showAvatar={!sameAsPrev}
                  showMeta={!sameAsNext}
                />
              </div>
            );
          })}
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MessageComposer                                                            */
/* -------------------------------------------------------------------------- */

export interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isSending: boolean;
  isClosed: boolean;
  closedNotice: string;
  placeholder: string;
  ariaLabel: string;
  error: string | null;
  errorTitle?: string | null;
}

export function MessageComposer({
  value,
  onChange,
  onSubmit,
  isSending,
  isClosed,
  closedNotice,
  placeholder,
  ariaLabel,
  error,
  errorTitle,
}: MessageComposerProps) {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isSending && !isClosed && value.trim().length > 0) {
        onSubmit();
      }
    }
  };

  return (
    <div className="border-t border-[#E5EAED] bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {isClosed ? (
        <div className="flex items-center gap-2 rounded-lg border border-[#E5EAED] bg-[#F8FAFB] px-3.5 py-2.5 text-xs text-[#526067]">
          <Lock className="h-4 w-4 shrink-0 text-[#74818A]" />
          <span>{closedNotice}</span>
        </div>
      ) : (
        <form onSubmit={handleFormSubmit} className="space-y-2">
          <textarea
            rows={2}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={placeholder}
            aria-label={ariaLabel}
            className="w-full resize-none rounded-lg border border-[#E5EAED] bg-[#FAFCFD] px-3 py-2 text-sm text-[#18282A] placeholder:text-[#9AA5AC] transition-colors focus:border-[#176779] focus:bg-white focus:outline-none"
          />
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {errorTitle && <p className="font-semibold text-rose-800">{errorTitle}</p>}
              <p>{error}</p>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] tabular-nums text-[#74818A]">
              {value.length} / {MAX_MESSAGE_LENGTH}
              <span className="ml-2 hidden text-[#9AA5AC] sm:inline">
                Enter to send · Shift+Enter for new line
              </span>
            </span>
            <button
              type="submit"
              disabled={isSending || value.trim().length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#176779] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#125362] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{isSending ? "Sending..." : "Send"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
