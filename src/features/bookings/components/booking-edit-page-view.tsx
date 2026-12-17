"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  RefreshCw,
  Save,
  ShieldAlert,
} from "lucide-react";
import {
  useGetAdminBookingByIdQuery,
  useGetStaffBookingByIdQuery,
} from "@/features/admin/api/admin-api";
import { AmendBookingDialog } from "@/features/staff/components/bookings/amend-booking-dialog";
import { resolveStrictBookingPackageType } from "@/features/staff/components/bookings/booking-editor/mappers";
import type { StrictBookingPackageType } from "@/features/staff/components/bookings/booking-editor/types";
import { formatErrorMessage } from "@/features/auth/utils/error-mapper";
import { Button } from "@/components/ui/button";
import { UnsavedChangesDialog } from "./unsaved-changes-dialog";

export interface BookingEditPageViewProps {
  bookingId: string;
  role: "admin" | "staff";
}

type PendingNavigation =
  | { type: "href"; href: string }
  | { type: "back" };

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
  if (
    returnTo.startsWith("/dashboard/admin/bookings") ||
    returnTo.startsWith("/dashboard/staff/bookings")
  ) {
    return returnTo;
  }
  return defaultPath;
}

export function BookingEditPageView({
  bookingId,
  role,
}: BookingEditPageViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isDirty, setIsDirtyState] = React.useState(false);
  const [pendingNav, setPendingNav] = React.useState<PendingNavigation | null>(null);

  // Synchronous refs eliminate race conditions between internal confirmation/save and beforeunload/popstate
  const isDirtyRef = React.useRef(false);
  const bypassGuardRef = React.useRef(false);
  const hasHistorySentinelRef = React.useRef(false);

  const setDirty = React.useCallback((next: boolean) => {
    isDirtyRef.current = next;
    if (next) {
      bypassGuardRef.current = false;
    }
    setIsDirtyState(next);
  }, []);

  const defaultListPath =
    role === "admin" ? "/dashboard/admin/bookings" : "/dashboard/staff/bookings";
  const rawReturnTo = searchParams?.get("returnTo") ?? null;
  const safeReturnTo = getSafeReturnPath(rawReturnTo, defaultListPath);

  const detailsUpdatedHref = React.useMemo(() => {
    const params = new URLSearchParams();
    params.set("updated", "1");
    if (rawReturnTo) {
      params.set("returnTo", safeReturnTo);
    }
    return `/dashboard/${role}/bookings/${bookingId}?${params.toString()}`;
  }, [role, bookingId, rawReturnTo, safeReturnTo]);

  const adminQuery = useGetAdminBookingByIdQuery(bookingId, {
    skip: role !== "admin" || !bookingId,
  });
  const staffQuery = useGetStaffBookingByIdQuery(bookingId, {
    skip: role !== "staff" || !bookingId,
  });

  const activeQuery = role === "admin" ? adminQuery : staffQuery;
  const booking = activeQuery.data?.data ?? null;
  const isLoading = activeQuery.isLoading;
  const isError = activeQuery.isError;
  const error = activeQuery.error as any;

  // 1. Native browser beforeunload: ONLY for genuine browser unload (refresh, close tab, external URL)
  React.useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // 2. Intercept internal same-origin link clicks (sidebar, header, breadcrumbs) with the single custom dialog
  React.useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const hrefAttr = anchor.getAttribute("href");
      if (!hrefAttr || hrefAttr.startsWith("#") || hrefAttr.startsWith("mailto:") || hrefAttr.startsWith("tel:")) {
        return;
      }

      let destUrl: URL;
      try {
        destUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      // Let external URLs fall through to native beforeunload
      if (destUrl.origin !== window.location.origin) return;

      const currentFull = `${window.location.pathname}${window.location.search}`;
      const destFull = `${destUrl.pathname}${destUrl.search}`;
      if (destFull === currentFull) return;

      e.preventDefault();
      e.stopPropagation();
      setPendingNav({ type: "href", href: destFull });
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, []);

  // 3. Intercept browser Back button via a single history sentinel while dirty
  React.useEffect(() => {
    if (isDirty && !hasHistorySentinelRef.current) {
      window.history.pushState(
        { ...(window.history.state || {}), __bookingEditGuard: true },
        "",
        window.location.href
      );
      hasHistorySentinelRef.current = true;
    }
  }, [isDirty]);

  React.useEffect(() => {
    const handlePopState = () => {
      if (!isDirtyRef.current || bypassGuardRef.current) return;
      // Restore current edit URL immediately and prompt with single custom dialog
      window.history.pushState(
        { ...(window.history.state || {}), __bookingEditGuard: true },
        "",
        window.location.href
      );
      hasHistorySentinelRef.current = true;
      setPendingNav({ type: "back" });
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const requestInternalNavigation = React.useCallback(
    (targetHref: string) => {
      if (isDirtyRef.current && !bypassGuardRef.current) {
        setPendingNav({ type: "href", href: targetHref });
        return;
      }
      bypassGuardRef.current = true;
      router.push(targetHref);
    },
    [router]
  );

  const handleStayOnPage = React.useCallback(() => {
    setPendingNav(null);
  }, []);

  const handleDiscardChanges = React.useCallback(() => {
    const action = pendingNav;
    // Synchronously disable all guards BEFORE navigating so beforeunload / popstate never fire
    isDirtyRef.current = false;
    bypassGuardRef.current = true;
    setIsDirtyState(false);
    setPendingNav(null);

    if (!action) return;

    if (action.type === "back") {
      const stepsBack = hasHistorySentinelRef.current ? -2 : -1;
      hasHistorySentinelRef.current = false;
      window.history.go(stepsBack);
    } else {
      hasHistorySentinelRef.current = false;
      router.push(action.href);
    }
  }, [pendingNav, router]);

  const handleNavigateBackToList = React.useCallback(() => {
    requestInternalNavigation(safeReturnTo);
  }, [requestInternalNavigation, safeReturnTo]);

  const handleSaveSuccess = React.useCallback(() => {
    // Synchronously mark clean and bypass guards before navigating to Details
    isDirtyRef.current = false;
    bypassGuardRef.current = true;
    hasHistorySentinelRef.current = false;
    setIsDirtyState(false);
    setPendingNav(null);
    router.push(detailsUpdatedHref);
  }, [router, detailsUpdatedHref]);

  const formId = `booking-edit-form-${bookingId}`;

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="booking-edit-page-loading">
        <div className="flex items-center gap-3">
          <Link
            href={safeReturnTo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs font-semibold text-[#18282A] hover:bg-[#F5F8F9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Bookings</span>
          </Link>
        </div>
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-12 text-center shadow-2xs">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#176779]" />
          <p className="mt-3 text-sm font-medium text-[#18282A]">
            Loading booking editor...
          </p>
          <p className="mt-1 text-xs text-[#74818A]">
            Preparing package-specific editor and transfer configuration.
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
      <div className="space-y-6" data-testid="booking-edit-page-error">
        <div className="flex items-center gap-3">
          <Link
            href={safeReturnTo}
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
                : "Failed to Load Booking for Editing"}
          </h2>
          <p className="mt-1 text-xs text-rose-700 max-w-md mx-auto">
            {isForbidden
              ? "You do not have permission to edit this booking."
              : formatErrorMessage(
                  error,
                  isNotFound
                    ? "The requested booking could not be found."
                    : "Unable to load this booking for editing."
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
              href={safeReturnTo}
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

  return (
    <div
      className="space-y-5 max-w-6xl mx-auto"
      data-testid={`${role}-booking-edit-page`}
    >
      {/* Full-Page Edit Header */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleNavigateBackToList}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] px-3 py-1.5 text-xs font-semibold text-[#18282A] hover:bg-[#EEF3F5] transition-colors cursor-pointer"
            data-testid="back-to-bookings-btn"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#176779]" />
            <span>Back to Bookings</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleNavigateBackToList}
              className="text-xs cursor-pointer"
              data-testid="booking-edit-header-cancel-btn"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              size="sm"
              disabled={packageType === "UNKNOWN"}
              className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664] cursor-pointer"
              data-testid="booking-edit-header-save-btn"
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />
              Save Changes
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-[#E5EAED] pt-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#18282A]">
                Edit Booking #{booking.id.slice(0, 8)}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  packageType === "UNKNOWN"
                    ? "bg-rose-100 text-rose-800 border border-rose-200"
                    : "bg-[#E8F4F6] text-[#176779] border border-[#C7E2E7]"
                }`}
                data-testid="booking-edit-package-type-badge"
              >
                {packageTypeLabel}
              </span>
              {isDirty && (
                <span
                  className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800"
                  data-testid="booking-edit-unsaved-badge"
                >
                  Unsaved changes
                </span>
              )}
            </div>
            <p className="text-xs text-[#74818A]">
              {booking.service?.name || "Tour Reservation"}
            </p>
          </div>
        </div>
      </div>

      {/* Dedicated Package-Specific Full-Page Form (NO Modal Wrapper) */}
      <AmendBookingDialog
        isOpen={true}
        onClose={handleNavigateBackToList}
        booking={booking as any}
        layoutMode="page"
        formId={formId}
        onDirtyChange={setDirty}
        onSuccess={handleSaveSuccess}
      />

      {/* Single Custom Application Confirmation Dialog for Internal Navigation */}
      <UnsavedChangesDialog
        isOpen={pendingNav !== null}
        onStay={handleStayOnPage}
        onDiscard={handleDiscardChanges}
      />
    </div>
  );
}
