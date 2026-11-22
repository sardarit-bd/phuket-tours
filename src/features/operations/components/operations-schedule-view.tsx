"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  ChevronDown,
  ChevronRight,
  Printer,
  RotateCw,
  Compass,
  AlertCircle,
  Phone,
  Eye,
  FilterX,
} from "lucide-react";
import {
  useGetOperationsScheduleQuery,
  useUpdateStaffBookingFulfillmentStatusMutation,
  useUpdateBookingFulfillmentStatusMutation,
} from "@/features/admin/api/admin-api";
import type {
  OperationsScheduleGroup,
  OperationsScheduleItem,
} from "../types/operations";
import { Button } from "@/components/ui/button";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { DailyManifestModal } from "./daily-manifest-modal";
import { StaffBookingDetailsDialog } from "@/features/staff/components/bookings/staff-booking-details-dialog";
import type { StaffBookingRecord } from "@/features/admin/types/admin-bookings";

interface OperationsScheduleViewProps {
  portal: "staff" | "admin";
}

type QuickDateFilter = "today" | "tomorrow" | "this_week" | "custom";

function formatDateYMD(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function OperationsScheduleView({ portal }: OperationsScheduleViewProps) {
  const [activeDateTab, setActiveDateTab] = useState<QuickDateFilter>("today");

  // Default dates
  const todayStr = useMemo(() => formatDateYMD(new Date()), []);
  const tomorrowStr = useMemo(() => {
    const tm = new Date();
    tm.setDate(tm.getDate() + 1);
    return formatDateYMD(tm);
  }, []);

  const [startDate, setStartDate] = useState<string>(todayStr);
  const [endDate, setEndDate] = useState<string>(todayStr);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [expandedGroupKeys, setExpandedGroupKeys] = useState<Record<string, boolean>>({});
  const [isManifestOpen, setIsManifestOpen] = useState(false);

  // Active booking for Details dialog
  const [activeBookingRecord, setActiveBookingRecord] = useState<StaffBookingRecord | null>(null);

  // Quick filter changes
  const handleDateFilterChange = (tab: QuickDateFilter) => {
    setActiveDateTab(tab);
    const now = new Date();

    if (tab === "today") {
      const d = formatDateYMD(now);
      setStartDate(d);
      setEndDate(d);
    } else if (tab === "tomorrow") {
      const tm = new Date();
      tm.setDate(tm.getDate() + 1);
      const d = formatDateYMD(tm);
      setStartDate(d);
      setEndDate(d);
    } else if (tab === "this_week") {
      const dStart = formatDateYMD(now);
      const end = new Date();
      end.setDate(end.getDate() + 6);
      const dEnd = formatDateYMD(end);
      setStartDate(dStart);
      setEndDate(dEnd);
    }
  };

  const handleFromDateChange = (newFrom: string) => {
    setStartDate(newFrom);
    if (newFrom > endDate) {
      setEndDate(newFrom);
    }
  };

  const handleToDateChange = (newTo: string) => {
    setEndDate(newTo);
    if (newTo < startDate) {
      setStartDate(newTo);
    }
  };

  const handleResetFilters = () => {
    handleDateFilterChange("today");
    setSearchTerm("");
    setStatusFilter("ALL");
  };

  const isFiltered =
    activeDateTab !== "today" ||
    searchTerm.trim() !== "" ||
    statusFilter !== "ALL";

  const {
    data: scheduleResponse,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetOperationsScheduleQuery(
    {
      startDate,
      endDate,
      search: searchTerm.trim() || undefined,
      fulfillmentStatus: statusFilter !== "ALL" ? statusFilter : undefined,
    },
    { refetchOnMountOrArgChange: true }
  );

  const [updateStaffFulfillment] = useUpdateStaffBookingFulfillmentStatusMutation();
  const [updateAdminFulfillment] = useUpdateBookingFulfillmentStatusMutation();

  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleUpdateFulfillment = async (
    bookingId: string,
    newStatus: "NOT_STARTED" | "IN_PROGRESS" | "FULFILLED"
  ) => {
    try {
      if (portal === "admin") {
        await updateAdminFulfillment({
          bookingId,
          fulfillmentStatus: newStatus,
          notes: `Operational status updated to ${newStatus} from schedule view`,
        }).unwrap();
      } else {
        await updateStaffFulfillment({
          bookingId,
          fulfillmentStatus: newStatus,
          notes: `Operational status updated to ${newStatus} from staff schedule view`,
        }).unwrap();
      }
      setNotification({
        type: "success",
        message: `Booking fulfillment updated to ${newStatus.replace("_", " ")}`,
      });
      setTimeout(() => setNotification(null), 4000);
      refetch();
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err?.data?.message || err?.message || "Failed to update fulfillment status",
      });
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const toggleGroup = (key: string) => {
    setExpandedGroupKeys((prev) => ({
      ...prev,
      [key]: prev[key] === undefined ? false : !prev[key],
    }));
  };

  const handleOpenDetails = (booking: OperationsScheduleItem, group: OperationsScheduleGroup) => {
    // Map schedule item to StaffBookingRecord structure for details modal
    const mappedRecord: StaffBookingRecord = {
      id: booking.id,
      status: (booking.status || "CONFIRMED") as any,
      fulfillmentStatus: (booking.fulfillmentStatus || "NOT_STARTED") as any,
      paymentStatus: "PAID",
      assignedStaffId: booking.assignedStaffId || null,
      notes: booking.specialInstructions
        ? `Travel Date: ${booking.travelDate} | Departure: ${booking.departureTime || ""} | Notes: ${booking.specialInstructions}`
        : `Travel Date: ${booking.travelDate} | Departure: ${booking.departureTime || ""}`,
      internalNotes: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      service: {
        id: group.serviceId,
        name: group.serviceTitle || group.serviceName || "Tour Departure",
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

  const groups = scheduleResponse?.data?.groups || [];
  const totalBookings = scheduleResponse?.data?.totalBookings || 0;
  const totalPassengers = scheduleResponse?.data?.totalPassengers || 0;

  return (
    <div className="space-y-6" data-testid="operations-schedule-workspace">
      {notification && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between border ${
            notification.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <span>{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="text-[#74818A] hover:text-[#18282A] ml-4 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18282A]">
            Operations Schedule
          </h1>
          <p className="text-xs text-[#74818A] mt-1">
            Real-time daily departures, passenger counts, pickup logistics, and tour manifests.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsManifestOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#135664] shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Print Daily Manifest</span>
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs font-semibold text-[#18282A] hover:bg-[#F5F8F9] transition-colors cursor-pointer"
          >
            <RotateCw className={`h-3.5 w-3.5 text-[#176779] ${isFetching ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. Three Clean Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider">
              Tour Departures
            </span>
            <p className="mt-1 text-2xl font-bold text-[#18282A]">{groups.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[#F0F6F7] flex items-center justify-center text-[#176779]">
            <Compass className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider">
              Total Bookings
            </span>
            <p className="mt-1 text-2xl font-bold text-[#18282A]">{totalBookings}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-sky-50 flex items-center justify-center text-[#176779]">
            <Calendar className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider">
              Total Passengers
            </span>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{totalPassengers}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider">
              Active Date Window
            </span>
            <p className="mt-1 text-xs font-bold text-[#18282A] truncate">
              {startDate} {startDate !== endDate ? `to ${endDate}` : ""}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[#F5F8F9] flex items-center justify-center text-[#74818A]">
            <Clock className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* 3. Date & Filter Section */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-xs space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Quick Date Tabs */}
          <div className="inline-flex rounded-xl bg-[#F5F8F9] p-1 text-xs overflow-x-auto">
            {[
              { id: "today" as const, label: `Today (${todayStr})` },
              { id: "tomorrow" as const, label: "Tomorrow" },
              { id: "this_week" as const, label: "Next 7 Days" },
              { id: "custom" as const, label: "Custom Range" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleDateFilterChange(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeDateTab === tab.id
                    ? "bg-white text-[#176779] shadow-xs"
                    : "text-[#74818A] hover:text-[#18282A]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative min-w-[280px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#96A4AB]" />
            <input
              type="text"
              placeholder="Search guest, booking ref, pickup..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-[#E5EAED] bg-[#FAFCFC] pl-9 pr-3 py-1.5 text-xs text-[#18282A] placeholder-[#96A4AB] focus:border-[#176779] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#176779]/20"
            />
          </div>
        </div>

        {/* Custom Range Date Pickers */}
        {activeDateTab === "custom" && (
          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#E5EAED] text-xs">
            <span className="font-semibold text-[#18282A]">From Date:</span>
            <div className="w-44">
              <CustomDatePicker
                id="schedule-from-date"
                value={startDate}
                onChange={handleFromDateChange}
                disablePastDates={false}
                maxDate={endDate}
                placeholder="Start Date"
                triggerClassName="py-1 text-xs rounded-xl"
              />
            </div>
            <span className="font-semibold text-[#18282A]">To Date:</span>
            <div className="w-44">
              <CustomDatePicker
                id="schedule-to-date"
                value={endDate}
                onChange={handleToDateChange}
                disablePastDates={false}
                minDate={startDate}
                placeholder="End Date"
                triggerClassName="py-1 text-xs rounded-xl"
              />
            </div>
          </div>
        )}

        {/* Fulfillment Status Filter & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E5EAED] text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#74818A]">Fulfillment:</span>
            {[
              { id: "ALL", label: "All Bookings" },
              { id: "NOT_STARTED", label: "Not Started" },
              { id: "IN_PROGRESS", label: "In Progress" },
              { id: "FULFILLED", label: "Fulfilled" },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === st.id
                    ? "bg-[#176779] text-white shadow-xs"
                    : "text-[#74818A] hover:bg-[#F5F8F9] hover:text-[#18282A]"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs text-[#176779] hover:text-[#135664] font-semibold cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* 4. Tour Departure Groups / Empty / Error State */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center" data-testid="schedule-loading">
            <RotateCw className="h-8 w-8 text-[#176779] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#74818A]">Loading operations schedule...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center" data-testid="schedule-error">
            <AlertCircle className="h-8 w-8 text-rose-500 mx-auto mb-2" />
            <p className="text-xs font-semibold text-rose-700">Failed to load operations schedule</p>
            <p className="text-[11px] text-[#74818A] mt-1">
              Please verify your network connection or permissions and click Refresh.
            </p>
          </div>
        ) : groups.length === 0 ? (
          <div className="p-12 text-center" data-testid="schedule-empty">
            <Compass className="h-10 w-10 text-[#96A4AB] mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-[#18282A]">No Departures Scheduled</h3>
            <p className="text-xs text-[#74818A] mt-1 max-w-md mx-auto">
              There are no operational departures matching <span className="font-semibold text-[#18282A]">{startDate}</span>
              {startDate !== endDate ? ` to ${endDate}` : ""}.
              {isFiltered ? " Try adjusting or clearing your filters above." : " Any newly confirmed bookings will appear here automatically."}
            </p>
            {isFiltered && (
              <div className="mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                  className="rounded-xl text-xs h-8 border-[#E5EAED] text-[#18282A]"
                >
                  <FilterX className="w-3.5 h-3.5 mr-1 text-[#176779]" />
                  Reset to Today
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E5EAED]">
            {groups.map((group) => {
              const groupKey = `${group.travelDate}-${group.serviceId}-${group.departureTime || "none"}`;
              const isExpanded = expandedGroupKeys[groupKey] !== false; // default expanded

              return (
                <div key={groupKey} className="transition-colors">
                  {/* Group Header */}
                  <div
                    onClick={() => toggleGroup(groupKey)}
                    className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-[#F8FAFB] transition-colors border-b border-[#E5EAED]"
                  >
                    <div className="flex items-start sm:items-center gap-3">
                      <button
                        type="button"
                        aria-label={isExpanded ? "Collapse group" : "Expand group"}
                        className="text-[#96A4AB] hover:text-[#18282A] mt-0.5 sm:mt-0 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs px-2.5 py-0.5 bg-[#F5F8F9] text-[#18282A] rounded-md font-semibold border border-[#E5EAED]">
                            {group.travelDate}
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-[#18282A]">
                            {group.serviceTitle || group.serviceName || "Tour Departure"}
                          </h3>
                          <span className="flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F0F6F7] text-[#176779] border border-[#176779]/20">
                            <Clock className="w-3 h-3" />
                            {group.departureTime || "Time not specified"}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-[#74818A] mt-1.5 flex-wrap">
                          <span className="flex items-center gap-1 font-medium text-[#18282A]">
                            <Users className="w-3.5 h-3.5 text-[#176779]" />
                            {group.totalPassengers} Guests ({group.totalAdults}A • {group.totalChildren}C • {group.totalInfants}I)
                          </span>
                          <span>•</span>
                          <span>{group.totalBookings} Bookings</span>
                          {(() => {
                            const totalCap =
                              typeof group.capacity === "number"
                                ? group.capacity
                                : group.capacity?.total;
                            const remCap =
                              group.remainingCapacity ??
                              (typeof group.capacity === "object"
                                ? group.capacity?.remaining
                                : null);
                            if (!totalCap) return null;
                            return (
                              <>
                                <span>•</span>
                                <span className="font-semibold text-emerald-700">
                                  Daily Capacity: {group.totalPassengers} / {totalCap} pax
                                  {remCap !== null && remCap !== undefined && (
                                    <span className="text-[#74818A] font-normal">
                                      {" "}
                                      ({remCap} seats left)
                                    </span>
                                  )}
                                </span>
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Pickup Locations Summary */}
                    {(() => {
                      const locations =
                        group.pickupLocations ??
                        group.pickupSummary?.locations ??
                        [];
                      const count =
                        locations.length ||
                        group.pickupSummary?.locationsCount ||
                        0;
                      return (
                        <div className="text-xs text-[#74818A] flex items-center gap-1.5 md:text-right shrink-0">
                          <MapPin className="w-3.5 h-3.5 text-[#176779] shrink-0" />
                          <span>
                            {count} Pickup Point
                            {count === 1 ? "" : "s"}
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Expandable Group Bookings Roster */}
                  {isExpanded && (
                    <div className="divide-y divide-[#E5EAED] bg-white">
                      {group.bookings.map((booking) => {
                        const leadRef =
                          booking.bookingRef ||
                          booking.reference ||
                          `#${booking.id.slice(0, 8)}`;
                        const guestCount =
                          booking.totalGuests ??
                          booking.totalPassengers ??
                          (booking.adults + booking.children + booking.infants);

                        return (
                          <div
                            key={booking.id}
                            className="p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFCFC] transition-colors"
                          >
                            {/* Guest & Logistics Details */}
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center gap-3 flex-wrap">
                                <span className="font-mono text-xs font-bold text-[#18282A] bg-[#F5F8F9] px-2 py-0.5 rounded border border-[#E5EAED]">
                                  {leadRef}
                                </span>
                                <span className="font-semibold text-[#18282A] text-sm truncate">
                                  {booking.customerName}
                                </span>
                                <span className="text-xs text-[#74818A]">
                                  Party: <strong className="text-[#18282A]">{guestCount}</strong> ({booking.adults}A
                                  {booking.children > 0 ? ` + ${booking.children}C` : ""}
                                  {booking.infants > 0 ? ` + ${booking.infants}I` : ""})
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
                                <span className="text-[#18282A]">
                                  {booking.pickupLocation || (
                                    <span className="text-[#96A4AB] italic">Self-check-in / None</span>
                                  )}
                                </span>
                              </span>
                            </div>

                            {booking.specialInstructions && (
                              <div className="text-xs bg-amber-50 text-amber-900 px-2.5 py-1 rounded-md border border-amber-200 inline-block mt-1">
                                <strong>Instructions:</strong> {booking.specialInstructions}
                              </div>
                            )}
                          </div>

                          {/* Fulfillment Actions & Details Button */}
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                booking.fulfillmentStatus === "FULFILLED"
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : booking.fulfillmentStatus === "IN_PROGRESS"
                                  ? "bg-sky-50 text-sky-800 border border-sky-200"
                                  : "bg-gray-100 text-gray-700 border border-gray-200"
                              }`}
                            >
                              {booking.fulfillmentStatus.replace("_", " ")}
                            </span>

                            {booking.fulfillmentStatus === "NOT_STARTED" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleUpdateFulfillment(booking.id, "IN_PROGRESS")
                                }
                                className="text-xs h-7 px-2.5 rounded-lg border-sky-200 text-sky-800 hover:bg-sky-50"
                              >
                                Start
                              </Button>
                            )}

                            {booking.fulfillmentStatus === "IN_PROGRESS" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleUpdateFulfillment(booking.id, "FULFILLED")
                                }
                                className="text-xs h-7 px-2.5 rounded-lg border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                              >
                                Mark Fulfilled
                              </Button>
                            )}

                            {portal === "admin" && booking.fulfillmentStatus === "FULFILLED" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  handleUpdateFulfillment(booking.id, "IN_PROGRESS")
                                }
                                className="text-xs h-7 px-2 text-[#74818A] hover:text-[#18282A]"
                              >
                                Revert
                              </Button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenDetails(booking, group)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAED] bg-white px-2.5 py-1 text-xs font-medium text-[#18282A] hover:bg-[#F5F8F9] cursor-pointer"
                              title="View full booking details"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#176779]" />
                              <span>Details</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Daily Manifest Modal */}
      <DailyManifestModal
        isOpen={isManifestOpen}
        onClose={() => setIsManifestOpen(false)}
        date={startDate}
        groups={groups}
      />

      {/* Staff Booking Details Modal */}
      <StaffBookingDetailsDialog
        isOpen={Boolean(activeBookingRecord)}
        onClose={() => setActiveBookingRecord(null)}
        booking={activeBookingRecord}
      />
    </div>
  );
}
