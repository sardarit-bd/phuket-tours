"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  Edit3,
  Loader2,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  useGetAdminBookingByIdQuery,
  useGetStaffBookingByIdQuery,
} from "@/features/admin/api/admin-api";
import { BookingDetailsDialog } from "@/features/admin/components/bookings/booking-details-dialog";
import { StaffBookingDetailsDialog } from "@/features/staff/components/bookings/staff-booking-details-dialog";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/features/admin/components/bookings/booking-status-badges";
import {
  isNoTransferBooking,
  NoTransferRequiredBadge,
} from "@/components/TransferSnapshotCard";
import { resolveStrictBookingPackageType } from "@/features/staff/components/bookings/booking-editor/mappers";
import type { StrictBookingPackageType } from "@/features/staff/components/bookings/booking-editor/types";
import { formatErrorMessage } from "@/features/auth/utils/error-mapper";
import { Button } from "@/components/ui/button";

export interface BookingDetailsPageViewProps {
  bookingId: string;
  role: "admin" | "staff";
}

const PACKAGE_TYPE_LABELS: Record<StrictBookingPackageType, string> = {
  TOUR_PACKAGE: "General Tour",
  AQUATHRILL: "AquaThrill",
  JETSKI: "Jet Ski",
  ATV: "ATV Adventure",
  BUGGY: "Buggy Adventure",
  SIREY_ELEPHANTS: "Sirey Elephants",
  CATAMARAN: "Catamaran",
  UNKNOWN: "Unsupported Package",
};

function getSafeReturnPath(returnTo: string | null, defaultPath: string): string {
  if (!returnTo) return defaultPath;
  if (returnTo.startsWith("/dashboard/admin/bookings") || returnTo.startsWith("/dashboard/staff/bookings")) {
    return returnTo;
  }
  return defaultPath;
}

export function BookingDetailsPageView({
  bookingId,
  role,
}: BookingDetailsPageViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [copied, setCopied] = React.useState(false);
  const [showUpdatedBanner, setShowUpdatedBanner] = React.useState(
    searchParams?.get("updated") === "1"
  );

  const defaultListPath =
    role === "admin" ? "/dashboard/admin/bookings" : "/dashboard/staff/bookings";
  const rawReturnTo = searchParams?.get("returnTo") ?? null;
  const backToListHref = getSafeReturnPath(rawReturnTo, defaultListPath);

  const editHref = React.useMemo(() => {
    const base = `/dashboard/${role}/bookings/${bookingId}/edit`;
    if (!rawReturnTo) return base;
    return `${base}?returnTo=${encodeURIComponent(backToListHref)}`;
  }, [role, bookingId, rawReturnTo, backToListHref]);

  const adminQuery = useGetAdminBookingByIdQuery(bookingId, {
    skip: role !== "admin" || !bookingId,
  });
  const staffQuery = useGetStaffBookingByIdQuery(bookingId, {
    skip: role !== "staff" || !bookingId,
  });

  const activeQuery = role === "admin" ? adminQuery : staffQuery;
  const booking = activeQuery.data?.data ?? null;
  const isLoading = activeQuery.isLoading;
  const isFetching = activeQuery.isFetching;
  const isError = activeQuery.isError;
  const error = activeQuery.error as any;

  React.useEffect(() => {
    if (searchParams?.get("updated") === "1") {
      setShowUpdatedBanner(true);
    }
  }, [searchParams]);

  const handleCopyRef = () => {
    if (!booking?.id) return;
    navigator.clipboard?.writeText(booking.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="booking-details-page-loading">
        <div className="flex items-center gap-3">
          <Link
            href={backToListHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs font-semibold text-[#18282A] hover:bg-[#F5F8F9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Bookings</span>
          </Link>
        </div>
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-12 text-center shadow-2xs">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#176779]" />
          <p className="mt-3 text-sm font-medium text-[#18282A]">
            Loading booking details...
          </p>
          <p className="mt-1 text-xs text-[#74818A]">
            Fetching authoritative package and reservation records.
          </p>
        </div>
      </div>
    );
  }

  if (isError || !booking) {
    const statusCode = error?.status ?? error?.originalStatus;
    const isForbidden = statusCode === 401 || statusCode === 403;
    const isNotFound = statusCode === 404 || (!isError && !booking);

    return (
      <div className="space-y-6" data-testid="booking-details-page-error">
        <div className="flex items-center gap-3">
          <Link
            href={backToListHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs font-semibold text-[#18282A] hover:bg-[#F5F8F9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Bookings</span>
          </Link>
        </div>
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/60 p-8 text-center"
        >
          {isForbidden ? (
            <ShieldAlert className="mx-auto h-9 w-9 text-rose-600" />
          ) : (
            <AlertCircle className="mx-auto h-9 w-9 text-rose-600" />
          )}
          <h2 className="mt-3 text-base font-bold text-rose-950">
            {isForbidden
              ? "Unauthorized Access"
              : isNotFound
                ? "Booking Not Found"
                : "Failed to Load Booking Details"}
          </h2>
          <p className="mt-1 text-xs text-rose-700 max-w-md mx-auto">
            {isForbidden
              ? "You do not have permission to view this booking."
              : formatErrorMessage(
                  error,
                  isNotFound
                    ? "The requested booking could not be found."
                    : "Unable to retrieve booking details right now."
                )}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            {!isForbidden && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => activeQuery.refetch()}
                className="text-xs cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Try Again
              </Button>
            )}
            <Link
              href={backToListHref}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#135664]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Bookings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const packageType = resolveStrictBookingPackageType(booking as any);
  const packageTypeLabel = PACKAGE_TYPE_LABELS[packageType];
  const noTransfer = isNoTransferBooking(booking as any);
  const canEdit = role === "admin" || booking.status !== "CANCELLED";

  return (
    <div
      className="space-y-5 max-w-6xl mx-auto"
      data-testid={`${role}-booking-details-page`}
    >
      {/* Full-Page Header */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href={backToListHref}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] px-3 py-1.5 text-xs font-semibold text-[#18282A] hover:bg-[#EEF3F5] transition-colors"
              data-testid="back-to-bookings-link"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#176779]" />
              <span>Back to Bookings</span>
            </Link>
            {isFetching && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#74818A]">
                <Loader2 className="h-3 w-3 animate-spin" />
                Syncing...
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <Link
                href={editHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#135664] shadow-2xs transition-colors"
                data-testid="booking-details-page-edit-link"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Booking</span>
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#E5EAED] pt-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#18282A]">
                Booking #{booking.id.slice(0, 8)}
              </h1>
              <button
                type="button"
                onClick={handleCopyRef}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5EAED] bg-[#F8FAFB] px-2 py-0.5 text-[11px] font-medium text-[#5C6C6E] hover:bg-[#EEF3F5] cursor-pointer"
                title="Copy full booking ID"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  packageType === "UNKNOWN"
                    ? "bg-rose-100 text-rose-800 border border-rose-200"
                    : "bg-[#E8F4F6] text-[#176779] border border-[#C7E2E7]"
                }`}
                data-testid="booking-details-package-type-badge"
              >
                {packageTypeLabel}
              </span>
              {noTransfer && <NoTransferRequiredBadge />}
            </div>
            <p className="text-xs text-[#74818A]">
              {booking.service?.name || "Tour Reservation"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <BookingStatusBadge status={booking.status as any} />
            <PaymentStatusBadge status={booking.paymentStatus as any} />
          </div>
        </div>
      </div>

      {/* Post-Save Success Notification */}
      {showUpdatedBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
          data-testid="booking-updated-success-banner"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">
              Booking updated successfully. Showing the latest saved details.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowUpdatedBanner(false)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Dedicated Full-Page Details Body (NO Modal Wrapper) */}
      {role === "admin" ? (
        <BookingDetailsDialog
          isOpen={true}
          onClose={() => router.push(backToListHref)}
          booking={booking as any}
          onEditBooking={() => router.push(editHref)}
          layoutMode="page"
        />
      ) : (
        <StaffBookingDetailsDialog
          isOpen={true}
          onClose={() => router.push(backToListHref)}
          booking={booking as any}
          onEditBooking={() => router.push(editHref)}
          layoutMode="page"
        />
      )}
    </div>
  );
}
