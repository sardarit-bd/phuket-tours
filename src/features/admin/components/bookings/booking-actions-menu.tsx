"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import {
  MoreHorizontal,
  Eye,
  Activity,
  CheckCircle2,
  XCircle,
  History,
  FileQuestion,
  AlertCircle,
  ShieldCheck,
  Ban,
  Pencil,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { OperationalBookingRecord } from "../../types/admin-bookings";

export interface BookingActionsMenuProps {
  booking: OperationalBookingRecord;
  onViewDetails: (booking: OperationalBookingRecord) => void;
  onViewHistory?: (booking: OperationalBookingRecord) => void;
  onEditBooking?: (booking: OperationalBookingRecord) => void;
  onGeneratePaymentLink?: (booking: OperationalBookingRecord) => void;
  onAssignStaff?: (booking: OperationalBookingRecord) => void;
  onUpdateFulfillment?: (booking: OperationalBookingRecord) => void;
  onReviewBooking?: (booking: OperationalBookingRecord) => void;
  onConfirmBooking?: (booking: OperationalBookingRecord) => void;
  onCancelBooking?: (booking: OperationalBookingRecord) => void;
  onViewRejectionReason?: (booking: OperationalBookingRecord) => void;
}

const emptySubscribe = () => () => {};

export function BookingActionsMenu({
  booking,
  onViewDetails,
  onViewHistory,
  onEditBooking,
  onGeneratePaymentLink,
  onAssignStaff,
  onUpdateFulfillment,
  onReviewBooking,
  onConfirmBooking,
  onCancelBooking,
  onViewRejectionReason,
}: BookingActionsMenuProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const isClient = React.useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [menuPosition, setMenuPosition] = React.useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const menuRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const status = (booking.status || "").toUpperCase();
  const requiresApproval = Boolean(booking.requiresApproval);
  const hasPendingDiscount = Boolean(
    booking.discountRequests?.some((dr) => dr.status === "PENDING")
  );

  // Clear lifecycle classification
  const isAwaitingApproval =
    status === "AWAITING_APPROVAL" ||
    (status === "PENDING" && (requiresApproval || hasPendingDiscount));

  const isPendingDirect = status === "PENDING" && !isAwaitingApproval;
  const isConfirmed = status === "CONFIRMED";
  const isInProgress = status === "IN_PROGRESS";
  const isCompleted = status === "COMPLETED";
  const isCancelled = status === "CANCELLED";

  // Check if booking was rejected (has rejection reason or history)
  const isRejected =
    isCancelled &&
    Boolean(
      booking.discountRequests?.some((dr) => dr.status === "REJECTED" || dr.rejectionReason) ||
      booking.internalNotes?.toLowerCase().includes("reject")
    );

  // Financial status for payment link visibility
  // Server-authoritative rule: A booking is considered fully paid if paymentStatus === "PAID" or remaining balance <= 0
  const isPaid = booking.paymentStatus === "PAID";
  const finalPrice = Number(booking.finalPrice ?? booking.basePrice ?? 0);
  const totalVerifiedPaid = (booking.payments || [])
    .filter((p: any) => p.status === "VERIFIED")
    .reduce((sum: number, p: any) => sum + Number(p.amount), 0);
  const outstandingBalance = isPaid ? 0 : Math.max(0, finalPrice - totalVerifiedPaid);
  const canGeneratePaymentLink = !isCancelled && !isPaid && outstandingBalance > 0;

  const updatePosition = React.useCallback(() => {
    if (!buttonRef.current || typeof window === "undefined") return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = 175;
    const menuWidth = 192; // 12rem = 192px

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpwards = spaceBelow < menuHeight + 12 && spaceAbove > spaceBelow;

    const top = openUpwards
      ? Math.max(8, rect.top - menuHeight - 4)
      : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 4);

    const left = Math.max(
      8,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
    );

    setMenuPosition({ top, left });
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    function handleScrollOrResize() {
      updatePosition();
    }

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const toggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen) {
      updatePosition();
    }
    setIsOpen((prev) => !prev);
  };

  const handleAction = (callback: () => void) => {
    setIsOpen(false);
    callback();
  };

  const menuDropdown = isOpen && isClient ? (
    <div
      ref={menuRef}
      role="menu"
      aria-orientation="vertical"
      style={{
        position: "fixed",
        top: `${menuPosition.top}px`,
        left: `${menuPosition.left}px`,
        width: "192px",
        zIndex: 9999,
      }}
      className={cn(
        "rounded-xl border border-[#E5EAED] bg-white p-1.5 shadow-xl transition-all duration-150 animate-in fade-in zoom-in-95 text-xs font-outfit"
      )}
      data-testid={`booking-actions-menu-${booking.id}`}
    >
      {/* =========================================================================
          LIFECYCLE 1: AWAITING APPROVAL
          Actions: Review Booking (Primary), View Booking Details, View Activity & History
         ========================================================================= */}
      {isAwaitingApproval && (
        <>
          {onReviewBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onReviewBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#176779] bg-[#E8F8F5] hover:bg-[#D5F2ED] transition-colors cursor-pointer mb-1 shadow-2xs"
              data-testid={`action-review-booking-${booking.id}`}
            >
              <ShieldCheck className="h-4 w-4 text-[#176779]" />
              <span>Review Booking</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(() => onViewDetails(booking))}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
            data-testid={`action-view-details-${booking.id}`}
          >
            <Eye className="h-4 w-4 text-[#74818A]" />
            <span>View Booking Details</span>
          </button>

          {onEditBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onEditBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-edit-booking-${booking.id}`}
            >
              <Pencil className="h-4 w-4 text-[#176779]" />
              <span>Edit Booking</span>
            </button>
          )}

          {onGeneratePaymentLink && canGeneratePaymentLink && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onGeneratePaymentLink(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#176779] hover:bg-[#E8F8F5] transition-colors cursor-pointer"
              data-testid={`action-generate-payment-link-${booking.id}`}
            >
              <CreditCard className="h-4 w-4 text-[#176779]" />
              <span>Generate Payment Link</span>
            </button>
          )}

          {onViewHistory && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onViewHistory(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-view-history-${booking.id}`}
            >
              <History className="h-4 w-4 text-[#74818A]" />
              <span>View Activity & History</span>
            </button>
          )}
        </>
      )}

      {/* =========================================================================
          LIFECYCLE 2: APPROVED / PENDING (Direct customer reservations without approval block)
          Actions: View Booking Details, Confirm Booking, Cancel Booking, View Activity & History
         ========================================================================= */}
      {isPendingDirect && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(() => onViewDetails(booking))}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
            data-testid={`action-view-details-${booking.id}`}
          >
            <Eye className="h-4 w-4 text-[#74818A]" />
            <span>View Booking Details</span>
          </button>

          {onEditBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onEditBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-edit-booking-${booking.id}`}
            >
              <Pencil className="h-4 w-4 text-[#176779]" />
              <span>Edit Booking</span>
            </button>
          )}

          {onGeneratePaymentLink && canGeneratePaymentLink && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onGeneratePaymentLink(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#176779] hover:bg-[#E8F8F5] transition-colors cursor-pointer"
              data-testid={`action-generate-payment-link-${booking.id}`}
            >
              <CreditCard className="h-4 w-4 text-[#176779]" />
              <span>Generate Payment Link</span>
            </button>
          )}

          {onConfirmBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onConfirmBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
              data-testid={`action-confirm-booking-${booking.id}`}
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Confirm Booking</span>
            </button>
          )}

          {onCancelBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onCancelBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              data-testid={`action-cancel-booking-${booking.id}`}
            >
              <Ban className="h-4 w-4 text-rose-600" />
              <span>Cancel Booking</span>
            </button>
          )}

          {onViewHistory && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onViewHistory(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-view-history-${booking.id}`}
            >
              <History className="h-4 w-4 text-[#74818A]" />
              <span>View Activity & History</span>
            </button>
          )}
        </>
      )}

      {/* =========================================================================
          LIFECYCLE 3: CONFIRMED
          Actions: View Booking Details, Update Fulfillment, Cancel Booking, View Activity & History
         ========================================================================= */}
      {isConfirmed && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(() => onViewDetails(booking))}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
            data-testid={`action-view-details-${booking.id}`}
          >
            <Eye className="h-4 w-4 text-[#74818A]" />
            <span>View Booking Details</span>
          </button>

          {onEditBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onEditBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-edit-booking-${booking.id}`}
            >
              <Pencil className="h-4 w-4 text-[#176779]" />
              <span>Edit Booking</span>
            </button>
          )}

          {onGeneratePaymentLink && canGeneratePaymentLink && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onGeneratePaymentLink(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#176779] hover:bg-[#E8F8F5] transition-colors cursor-pointer"
              data-testid={`action-generate-payment-link-${booking.id}`}
            >
              <CreditCard className="h-4 w-4 text-[#176779]" />
              <span>Generate Payment Link</span>
            </button>
          )}

          {onUpdateFulfillment && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onUpdateFulfillment(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-update-fulfillment-${booking.id}`}
            >
              <Activity className="h-4 w-4 text-[#74818A]" />
              <span>Update Fulfillment</span>
            </button>
          )}

          {onCancelBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onCancelBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              data-testid={`action-cancel-booking-${booking.id}`}
            >
              <Ban className="h-4 w-4 text-rose-600" />
              <span>Cancel Booking</span>
            </button>
          )}

          {onViewHistory && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onViewHistory(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-view-history-${booking.id}`}
            >
              <History className="h-4 w-4 text-[#74818A]" />
              <span>View Activity & History</span>
            </button>
          )}
        </>
      )}

      {/* =========================================================================
          LIFECYCLE 4: IN PROGRESS
          Actions: View Booking Details, Update Fulfillment, View Activity & History
         ========================================================================= */}
      {isInProgress && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(() => onViewDetails(booking))}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
            data-testid={`action-view-details-${booking.id}`}
          >
            <Eye className="h-4 w-4 text-[#74818A]" />
            <span>View Booking Details</span>
          </button>

          {onEditBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onEditBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-edit-booking-${booking.id}`}
            >
              <Pencil className="h-4 w-4 text-[#176779]" />
              <span>Edit Booking</span>
            </button>
          )}

          {onGeneratePaymentLink && canGeneratePaymentLink && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onGeneratePaymentLink(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#176779] hover:bg-[#E8F8F5] transition-colors cursor-pointer"
              data-testid={`action-generate-payment-link-${booking.id}`}
            >
              <CreditCard className="h-4 w-4 text-[#176779]" />
              <span>Generate Payment Link</span>
            </button>
          )}

          {onUpdateFulfillment && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onUpdateFulfillment(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#176779] bg-[#E8F8F5] hover:bg-[#D5F2ED] transition-colors cursor-pointer"
              data-testid={`action-update-fulfillment-${booking.id}`}
            >
              <Activity className="h-4 w-4 text-[#176779]" />
              <span>Update Fulfillment</span>
            </button>
          )}

          {onViewHistory && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onViewHistory(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-view-history-${booking.id}`}
            >
              <History className="h-4 w-4 text-[#74818A]" />
              <span>View Activity & History</span>
            </button>
          )}
        </>
      )}

      {/* =========================================================================
          LIFECYCLE 5: COMPLETED
          Actions: View Booking Details, View Activity & History
         ========================================================================= */}
      {isCompleted && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(() => onViewDetails(booking))}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
            data-testid={`action-view-details-${booking.id}`}
          >
            <Eye className="h-4 w-4 text-[#74818A]" />
            <span>View Booking Details</span>
          </button>

          {onEditBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onEditBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-edit-booking-${booking.id}`}
            >
              <Pencil className="h-4 w-4 text-[#176779]" />
              <span>Edit Booking</span>
            </button>
          )}

          {onGeneratePaymentLink && canGeneratePaymentLink && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onGeneratePaymentLink(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#176779] hover:bg-[#E8F8F5] transition-colors cursor-pointer"
              data-testid={`action-generate-payment-link-${booking.id}`}
            >
              <CreditCard className="h-4 w-4 text-[#176779]" />
              <span>Generate Payment Link</span>
            </button>
          )}

          {onViewHistory && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onViewHistory(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-view-history-${booking.id}`}
            >
              <History className="h-4 w-4 text-[#74818A]" />
              <span>View Activity & History</span>
            </button>
          )}
        </>
      )}

      {/* =========================================================================
          LIFECYCLE 6: REJECTED / CANCELLED
          Actions: View Booking Details, View Rejection Reason (if rejected), View Activity & History
         ========================================================================= */}
      {isCancelled && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction(() => onViewDetails(booking))}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
            data-testid={`action-view-details-${booking.id}`}
          >
            <Eye className="h-4 w-4 text-[#74818A]" />
            <span>View Booking Details</span>
          </button>

          {onEditBooking && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onEditBooking(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-edit-booking-${booking.id}`}
            >
              <Pencil className="h-4 w-4 text-[#176779]" />
              <span>Edit Booking</span>
            </button>
          )}

          {isRejected && onViewRejectionReason && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onViewRejectionReason(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              data-testid={`action-view-rejection-${booking.id}`}
            >
              <FileQuestion className="h-4 w-4 text-rose-600" />
              <span>View Rejection Reason</span>
            </button>
          )}

          {onViewHistory && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleAction(() => onViewHistory(booking))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
              data-testid={`action-view-history-${booking.id}`}
            >
              <History className="h-4 w-4 text-[#74818A]" />
              <span>View Activity & History</span>
            </button>
          )}
        </>
      )}
    </div>
  ) : null;

  return (
    <div className="relative inline-block text-left">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label="Booking actions menu"
        className={cn(
          "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#74818A] transition-colors hover:border-[#E5EAED] hover:bg-[#F5F8F9] hover:text-[#18282A] focus:border-[#176779] focus:outline-none cursor-pointer",
          isOpen && "border-[#E5EAED] bg-[#F5F8F9] text-[#18282A]"
        )}
        data-testid={`booking-actions-trigger-${booking.id}`}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {isClient && typeof document !== "undefined"
        ? createPortal(menuDropdown, document.body)
        : null}
    </div>
  );
}
