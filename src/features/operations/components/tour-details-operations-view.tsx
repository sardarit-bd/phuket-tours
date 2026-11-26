"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  MapPin,
  Compass,
  Phone,
  FileText,
  CheckCircle,
  PlayCircle,
  AlertCircle,
  Eye,
  ChevronRight,
  ShieldCheck,
  Tag,
  Download,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  OperationsScheduleGroup,
  OperationsScheduleItem,
} from "../types/operations";
import { StaffBookingDetailsDialog } from "@/features/staff/components/bookings/staff-booking-details-dialog";
import type { StaffBookingRecord } from "@/features/admin/types/admin-bookings";
import { downloadAuthenticatedPdf } from "../utils/downloadPdf";

export interface TourDetailsOperationsViewProps {
  portal: "staff" | "admin";
  group: OperationsScheduleGroup;
  onBack: () => void;
  onUpdateFulfillment: (
    bookingId: string,
    newStatus: "NOT_STARTED" | "IN_PROGRESS" | "FULFILLED"
  ) => Promise<void>;
  onOpenManifest?: () => void;
}

type TabKey = "guests" | "details" | "transport" | "notes";

export function TourDetailsOperationsView({
  portal,
  group,
  onBack,
  onUpdateFulfillment,
  onOpenManifest,
}: TourDetailsOperationsViewProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("guests");
  const [activeBookingRecord, setActiveBookingRecord] = useState<StaffBookingRecord | null>(null);
  const [isExportingManifestPdf, setIsExportingManifestPdf] = useState(false);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  const handleExportManifestPdf = async () => {
    try {
      setIsExportingManifestPdf(true);
      setManifestError(null);
      await downloadAuthenticatedPdf(
        `/operations/manifest/export-pdf?serviceId=${group.serviceId}&date=${group.travelDate}`,
        `PhuketTours-Manifest-${group.serviceId}-${group.travelDate}.pdf`
      );
    } catch (err: any) {
      setManifestError(err?.message || "Failed to export Daily Manifest PDF");
      setTimeout(() => setManifestError(null), 5000);
    } finally {
      setIsExportingManifestPdf(false);
    }
  };

  const tourTitle =
    group.serviceTitle || group.serviceName || "Tour details unavailable";
  const departureTime =
    group.departureTime || "Departure time not provided";

  const pickupLocations =
    group.pickupLocations ?? group.pickupSummary?.locations ?? [];

  const totalCap =
    typeof group.capacity === "number"
      ? group.capacity
      : group.capacity?.total;

  // Calculate tour-level operational summary
  const totalBookings = group.bookings.length;
  const fulfilledCount = group.bookings.filter(
    (b) => b.fulfillmentStatus === "FULFILLED"
  ).length;
  const inProgressCount = group.bookings.filter(
    (b) => b.fulfillmentStatus === "IN_PROGRESS"
  ).length;
  const notStartedCount = group.bookings.filter(
    (b) => !b.fulfillmentStatus || b.fulfillmentStatus === "NOT_STARTED"
  ).length;

  // Tour lifecycle state
  const tourOperationalState =
    fulfilledCount === totalBookings && totalBookings > 0
      ? "FULFILLED"
      : inProgressCount > 0 || fulfilledCount > 0
      ? "IN_PROGRESS"
      : "NOT_STARTED";

  const handleUpdate = async (
    bookingId: string,
    newStatus: "NOT_STARTED" | "IN_PROGRESS" | "FULFILLED"
  ) => {
    try {
      setActionLoading((prev) => ({ ...prev, [bookingId]: true }));
      await onUpdateFulfillment(bookingId, newStatus);
    } finally {
      setActionLoading((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  const handleBatchUpdate = async (newStatus: "IN_PROGRESS" | "FULFILLED") => {
    // Update bookings that are not yet in the target status
    const targets = group.bookings.filter((b) => b.fulfillmentStatus !== newStatus);
    for (const b of targets) {
      await handleUpdate(b.id, newStatus);
    }
  };

  const handleOpenDetails = (booking: OperationsScheduleItem) => {
    const leadRef =
      booking.bookingRef ||
      booking.reference ||
      `#${booking.id.slice(0, 8)}`;

    const mappedRecord: StaffBookingRecord = {
      id: booking.id,
      status: (booking.status || booking.bookingStatus || "CONFIRMED") as any,
      fulfillmentStatus: (booking.fulfillmentStatus || "NOT_STARTED") as any,
      paymentStatus: (booking.paymentStatus || "PAID") as any,
      assignedStaffId: booking.assignedStaffId || null,
      notes: booking.specialInstructions
        ? `Travel Date: ${booking.travelDate} | Departure: ${booking.departureTime || ""} | Notes: ${booking.specialInstructions}`
        : `Travel Date: ${booking.travelDate} | Departure: ${booking.departureTime || ""}`,
      internalNotes: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      service: {
        id: group.serviceId,
        name: tourTitle,
        type: "TOUR",
      },
      availability: {
        id: "avail-view",
        date: booking.travelDate,
      },
      customer: {
        id: "cust-view",
        name: booking.customerName,
        email: booking.customerEmail || "",
        phone: booking.customerPhone || null,
      },
      assignedStaff: booking.assignedStaffName
        ? { id: booking.assignedStaffId || "", name: booking.assignedStaffName }
        : null,
    };
    setActiveBookingRecord(mappedRecord);
  };

  return (
    <div className="space-y-6" data-testid="tour-details-operations-view">
      {/* 1. Breadcrumbs & Back Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#74818A] flex-wrap" data-testid="tour-details-breadcrumbs">
          <button
            type="button"
            onClick={onBack}
            className="hover:text-[#18282A] font-medium transition-colors cursor-pointer"
          >
            {portal === "admin" ? "Admin Portal" : "Staff Portal"}
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#96A4AB]" />
          <button
            type="button"
            onClick={onBack}
            className="hover:text-[#18282A] font-medium transition-colors cursor-pointer"
          >
            Tour Schedule
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#96A4AB]" />
          <span className="text-[#18282A] font-semibold truncate max-w-[200px] sm:max-w-none">
            {tourTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {manifestError && (
            <span className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
              {manifestError}
            </span>
          )}

          {/* Download Daily Tour Manifest */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportManifestPdf}
            disabled={isExportingManifestPdf}
            className="rounded-xl text-xs h-8.5 border-[#176779]/30 text-[#176779] hover:bg-[#F0F6F7] hover:border-[#176779] font-medium shadow-xs focus-visible:ring-2 focus-visible:ring-[#176779] cursor-pointer"
            data-testid="export-daily-manifest-pdf-btn"
          >
            {isExportingManifestPdf ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin text-[#176779]" />
            ) : (
              <Download className="w-3.5 h-3.5 mr-1.5 text-[#176779]" />
            )}
            <span>Download Daily Tour Manifest</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onBack}
            className="rounded-xl text-xs h-8.5 border-[#E5EAED] text-[#18282A] hover:bg-[#F5F8F9] cursor-pointer"
            data-testid="back-to-schedule-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1 text-[#176779]" />
            Back to Schedule
          </Button>
        </div>
      </div>

      {/* 2. Tour Header Card */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center justify-between">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#F0F6F7] border border-[#E5EAED] overflow-hidden shrink-0 flex items-center justify-center relative">
              {group.serviceImage ? (
                <img
                  src={group.serviceImage}
                  alt={tourTitle}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Compass className="w-9 h-9 text-[#176779]/60" />
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs px-2.5 py-0.5 bg-[#F5F8F9] text-[#18282A] rounded-md font-semibold border border-[#E5EAED]">
                  {group.travelDate}
                </span>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    tourOperationalState === "FULFILLED"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : tourOperationalState === "IN_PROGRESS"
                      ? "bg-sky-50 text-sky-800 border border-sky-200"
                      : "bg-gray-100 text-gray-700 border border-gray-200"
                  }`}
                  data-testid="tour-operational-status-badge"
                >
                  Tour Status: {tourOperationalState.replace("_", " ")}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-[#18282A]" data-testid="tour-header-title">
                {tourTitle}
              </h2>

              <div className="flex items-center gap-3 text-xs text-[#74818A] flex-wrap">
                <span className="flex items-center gap-1 font-semibold text-[#176779] bg-[#EAF3F5] px-2.5 py-0.5 rounded-md border border-[#176779]/20">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{departureTime}</span>
                </span>

                <span className="flex items-center gap-1 font-medium text-[#18282A]">
                  <Users className="w-3.5 h-3.5 text-[#176779]" />
                  <span>
                    {group.totalPassengers} Guests ({group.totalAdults} Adults · {group.totalChildren} Children · {group.totalInfants} Infants)
                  </span>
                </span>

                <span>•</span>
                <span>{group.totalBookings} Bookings</span>

                {totalCap ? (
                  <>
                    <span>•</span>
                    <span className="text-emerald-700 font-medium">
                      Capacity: {group.totalPassengers} / {totalCap} pax
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* Tour-Level Operational Actions (Start Tour, Manage Guests, Complete Tour) */}
          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-[#E5EAED]">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBatchUpdate("IN_PROGRESS")}
              disabled={notStartedCount === 0}
              className="text-xs h-9 px-3.5 rounded-xl border-sky-200 text-sky-800 hover:bg-sky-50 hover:text-sky-900 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
              data-testid="start-tour-btn"
            >
              <PlayCircle className="w-3.5 h-3.5 mr-1.5 text-sky-700" />
              Start Tour
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab("guests")}
              className={`text-xs h-9 px-3.5 rounded-xl border-[#E5EAED] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#176779] focus-visible:ring-offset-2 ${
                activeTab === "guests"
                  ? "bg-[#176779] text-white hover:bg-[#135664] hover:text-white border-[#176779]"
                  : "bg-white text-[#18282A] hover:bg-[#F5F8F9] hover:text-[#176779]"
              }`}
              data-testid="manage-guests-btn"
            >
              <Users
                className={`w-3.5 h-3.5 mr-1.5 transition-colors ${
                  activeTab === "guests" ? "text-white" : "text-[#176779]"
                }`}
              />
              <span>Manage Guests</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBatchUpdate("FULFILLED")}
              disabled={fulfilledCount === totalBookings}
              className="text-xs h-9 px-3.5 rounded-xl border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
              data-testid="complete-tour-btn"
            >
              <CheckCircle className="w-3.5 h-3.5 mr-1.5 text-emerald-700" />
              Complete Tour
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 mt-6 border-b border-[#E5EAED] overflow-x-auto">
          {[
            { id: "guests", label: "Guest List", count: group.bookings.length },
            { id: "details", label: "Tour Details" },
            { id: "transport", label: "Pickup & Transport", count: pickupLocations.length },
            { id: "notes", label: "Notes & Instructions" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as TabKey)}
              className={`pb-3 px-3.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                activeTab === t.id
                  ? "border-[#176779] text-[#176779]"
                  : "border-transparent text-[#74818A] hover:text-[#18282A]"
              }`}
              data-testid={`tab-${t.id}`}
            >
              <span>{t.label}</span>
              {t.count !== undefined ? (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeTab === t.id
                      ? "bg-[#176779] text-white"
                      : "bg-[#F5F8F9] text-[#74818A]"
                  }`}
                >
                  {t.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Tab Contents */}

      {/* TAB 1: Guest List (Reservations) */}
      {activeTab === "guests" && (
        <div className="rounded-2xl border border-[#E5EAED] bg-white shadow-xs overflow-hidden" data-testid="tab-content-guests">
          <div className="p-4 sm:p-5 border-b border-[#E5EAED] flex items-center justify-between bg-[#FAFCFC]">
            <h3 className="text-sm sm:text-base font-bold text-[#18282A]">
              Passenger Reservations ({group.bookings.length})
            </h3>
            <span className="text-xs text-[#74818A]">
              Manage guest check-in and individual fulfillment status
            </span>
          </div>

          <div className="divide-y divide-[#E5EAED]">
            {group.bookings.map((booking) => {
              const leadRef =
                booking.bookingRef ||
                booking.reference ||
                `#${booking.id.slice(0, 8)}`;
              const guestCount =
                booking.totalGuests ??
                booking.totalPassengers ??
                (booking.adults + booking.children + booking.infants);

              const isLoading = actionLoading[booking.id];

              return (
                <div
                  key={booking.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFCFC] transition-colors"
                  data-testid={`guest-reservation-row-${booking.id}`}
                >
                  {/* Left: Guest Details */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-semibold text-sm text-[#18282A]">
                        {booking.customerName}
                      </span>
                      <span className="font-mono text-xs text-[#74818A] bg-[#F5F8F9] px-2 py-0.5 rounded border border-[#E5EAED]">
                        {leadRef}
                      </span>
                      <span className="text-xs text-[#74818A]">
                        <strong className="text-[#18282A]">{guestCount} Guests</strong> ({booking.adults} Adults
                        {booking.children > 0 ? ` · ${booking.children} Children` : ""}
                        {booking.infants > 0 ? ` · ${booking.infants} Infants` : ""})
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-[#74818A] flex-wrap">
                      {booking.customerPhone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-[#96A4AB]" />
                          <span>{booking.customerPhone}</span>
                        </span>
                      )}

                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#176779]" />
                        <span>
                          {booking.pickupLocation || (
                            <span className="text-[#96A4AB] italic">No pickup information provided</span>
                          )}
                        </span>
                      </span>
                    </div>

                    {booking.specialInstructions && (
                      <div className="text-xs bg-amber-50 text-amber-900 px-2.5 py-1 rounded-md border border-amber-200 inline-block mt-1">
                        <strong>Special Request:</strong> {booking.specialInstructions}
                      </div>
                    )}
                  </div>

                  {/* Right: Actions & Fulfillment status */}
                  <div className="flex items-center gap-2.5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E5EAED]">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        booking.fulfillmentStatus === "FULFILLED"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : booking.fulfillmentStatus === "IN_PROGRESS"
                          ? "bg-sky-50 text-sky-800 border border-sky-200"
                          : "bg-gray-100 text-gray-700 border border-gray-200"
                      }`}
                      data-testid={`booking-status-badge-${booking.id}`}
                    >
                      {booking.fulfillmentStatus.replace("_", " ")}
                    </span>

                    {/* Operational Actions */}
                    {booking.fulfillmentStatus === "NOT_STARTED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => handleUpdate(booking.id, "IN_PROGRESS")}
                        className="text-xs h-7.5 px-2.5 rounded-lg border-sky-200 text-sky-800 hover:bg-sky-50"
                        data-testid={`start-booking-btn-${booking.id}`}
                      >
                        Start
                      </Button>
                    )}

                    {booking.fulfillmentStatus === "IN_PROGRESS" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => handleUpdate(booking.id, "FULFILLED")}
                        className="text-xs h-7.5 px-2.5 rounded-lg border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                        data-testid={`complete-booking-btn-${booking.id}`}
                      >
                        Complete
                      </Button>
                    )}

                    {portal === "admin" && booking.fulfillmentStatus === "FULFILLED" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isLoading}
                        onClick={() => handleUpdate(booking.id, "IN_PROGRESS")}
                        className="text-xs h-7.5 px-2 text-[#74818A] hover:text-[#18282A]"
                        data-testid={`revert-booking-btn-${booking.id}`}
                      >
                        Revert
                      </Button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenDetails(booking)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAED] bg-white px-2.5 py-1 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] cursor-pointer"
                      title="View full booking details"
                      data-testid={`view-booking-details-btn-${booking.id}`}
                    >
                      <Eye className="w-3.5 h-3.5 text-[#176779]" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Tour Details */}
      {activeTab === "details" && (
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 shadow-xs space-y-4" data-testid="tab-content-details">
          <h3 className="text-base font-bold text-[#18282A]">Tour Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-[#E5EAED] bg-[#FAFCFC] space-y-2">
              <span className="text-[#74818A] font-semibold block uppercase tracking-wider text-[11px]">
                Service Details
              </span>
              <div className="text-[#18282A] space-y-1">
                <div><strong>Service Title:</strong> {tourTitle}</div>
                <div><strong>Service ID:</strong> <span className="font-mono">{group.serviceId}</span></div>
                <div><strong>Type:</strong> Tour Departure</div>
                <div><strong>Travel Date:</strong> {group.travelDate}</div>
                <div><strong>Scheduled Departure:</strong> {departureTime}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E5EAED] bg-[#FAFCFC] space-y-2">
              <span className="text-[#74818A] font-semibold block uppercase tracking-wider text-[11px]">
                Passenger & Capacity
              </span>
              <div className="text-[#18282A] space-y-1">
                <div><strong>Total Bookings:</strong> {group.totalBookings}</div>
                <div><strong>Total Passengers:</strong> {group.totalPassengers} guests</div>
                <div><strong>Adults:</strong> {group.totalAdults}</div>
                <div><strong>Children:</strong> {group.totalChildren}</div>
                <div><strong>Infants:</strong> {group.totalInfants}</div>
                {totalCap ? (
                  <div><strong>Capacity:</strong> {group.totalPassengers} / {totalCap} seats booked</div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Pickup & Transport */}
      {activeTab === "transport" && (
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 shadow-xs space-y-4" data-testid="tab-content-transport">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#18282A]">
              Pickup & Transport Summary ({pickupLocations.length} Points)
            </h3>
          </div>

          {pickupLocations.length === 0 ? (
            <p className="text-xs text-[#74818A] italic">
              No specific hotel pickups recorded for this departure. Guests may be arranging their own transport or self-checking in at the pier.
            </p>
          ) : (
            <div className="space-y-3">
              {pickupLocations.map((loc, idx) => {
                const guestsAtLoc = group.bookings.filter(
                  (b) => b.pickupLocation === loc
                );
                const locPax = guestsAtLoc.reduce(
                  (acc, b) =>
                    acc +
                    (b.totalGuests ??
                      b.totalPassengers ??
                      b.adults + b.children + b.infants),
                  0
                );

                return (
                  <div
                    key={`${loc}-${idx}`}
                    className="p-4 rounded-xl border border-[#E5EAED] bg-[#FAFCFC] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#176779] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-sm text-[#18282A]">{loc}</h4>
                        <p className="text-xs text-[#74818A] mt-0.5">
                          {guestsAtLoc.length} {guestsAtLoc.length === 1 ? "Party" : "Parties"}:{" "}
                          {guestsAtLoc.map((b) => b.customerName).join(", ")}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-[#176779] bg-[#EAF3F5] px-3 py-1 rounded-lg border border-[#176779]/20 self-start sm:self-center">
                      {locPax} {locPax === 1 ? "Guest" : "Guests"}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Notes & Instructions */}
      {activeTab === "notes" && (
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 shadow-xs space-y-4" data-testid="tab-content-notes">
          <h3 className="text-base font-bold text-[#18282A]">Special Notes & Dietary Instructions</h3>
          {group.bookings.filter((b) => Boolean(b.specialInstructions)).length === 0 ? (
            <p className="text-xs text-[#74818A] italic">
              No special notes, dietary requests, or special handling instructions for this departure.
            </p>
          ) : (
            <div className="space-y-3">
              {group.bookings
                .filter((b) => Boolean(b.specialInstructions))
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-amber-950">
                        {b.customerName} ({b.bookingRef || `#${b.id.slice(0, 8)}`})
                      </span>
                      <span className="text-[11px] text-amber-800">
                        {b.adults}A {b.children > 0 ? `· ${b.children}C` : ""}
                      </span>
                    </div>
                    <p className="text-xs text-amber-900">{b.specialInstructions}</p>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Booking Details Modal Dialog */}
      <StaffBookingDetailsDialog
        isOpen={Boolean(activeBookingRecord)}
        onClose={() => setActiveBookingRecord(null)}
        booking={activeBookingRecord}
      />
    </div>
  );
}
