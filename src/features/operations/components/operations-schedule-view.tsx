"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  RotateCw,
  AlertCircle,
  Filter,
  CheckCircle2,
  Clock,
  Compass,
  List,
  CalendarDays,
  FileSpreadsheet,
  Download,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useGetOperationsScheduleQuery,
  useUpdateStaffBookingFulfillmentStatusMutation,
  useUpdateBookingFulfillmentStatusMutation,
} from "@/features/admin/api/admin-api";
import {
  OperationsScheduleGroup,
  OperationsScheduleItem,
} from "../types/operations";
import { MonthCalendarView } from "./month-calendar-view";
import { WeekCalendarView } from "./week-calendar-view";
import { ListScheduleView } from "./list-schedule-view";
import { DailyScheduleSummary } from "./daily-schedule-summary";
import { TourDetailsOperationsView } from "./tour-details-operations-view";
import { DailyManifestModal } from "./daily-manifest-modal";
import { formatISODate, parseISODate } from "@/components/ui/custom-date-picker";
import { downloadAuthenticatedPdf } from "../utils/downloadPdf";

export interface OperationsScheduleViewProps {
  portal: "staff" | "admin";
}

export type ScheduleViewMode = "month" | "week" | "list";

export function OperationsScheduleView({ portal }: OperationsScheduleViewProps) {
  // Current viewing reference
  const today = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => formatISODate(today), [today]);

  const [currentMonth, setCurrentMonth] = useState<Date>(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  // Selected date (defaults to today)
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);

  // View mode: Month / Week / List
  const [viewMode, setViewMode] = useState<ScheduleViewMode>("month");

  // Selected tour for Tour Details Screen (Screen 2)
  const [selectedTourKey, setSelectedTourKey] = useState<string | null>(null);

  // Daily Manifest Modal state
  const [isManifestOpen, setIsManifestOpen] = useState(false);

  // Notifications
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Calculate query range depending on view mode
  const { queryStartDate, queryEndDate } = useMemo(() => {
    if (viewMode === "week") {
      const parsed = parseISODate(selectedDate) || new Date();
      const dayOfWeek = parsed.getDay(); // 0 is Sunday
      const sunday = new Date(parsed);
      sunday.setDate(parsed.getDate() - dayOfWeek);

      const saturday = new Date(sunday);
      saturday.setDate(sunday.getDate() + 6);

      return {
        queryStartDate: formatISODate(sunday),
        queryEndDate: formatISODate(saturday),
      };
    }

    // For Month and List views, query the full active month
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();

    const startObj = new Date(y, m, 1);
    const endObj = new Date(y, m + 1, 0);

    return {
      queryStartDate: formatISODate(startObj),
      queryEndDate: formatISODate(endObj),
    };
  }, [viewMode, selectedDate, currentMonth]);

  // Fetch schedule for the visible date range
  const {
    data: scheduleResponse,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetOperationsScheduleQuery(
    {
      startDate: queryStartDate,
      endDate: queryEndDate,
    },
    { refetchOnMountOrArgChange: true }
  );

  const [updateStaffFulfillment] = useUpdateStaffBookingFulfillmentStatusMutation();
  const [updateAdminFulfillment] = useUpdateBookingFulfillmentStatusMutation();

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

  const groups = scheduleResponse?.data?.groups || [];

  // When selectedTourKey is set, find the active group
  const activeTourGroup = useMemo(() => {
    if (!selectedTourKey) return null;
    return (
      groups.find(
        (g) =>
          `${g.travelDate}__${g.serviceId}__${g.departureTime || "none"}` ===
          selectedTourKey
      ) || null
    );
  }, [groups, selectedTourKey]);

  // Handlers for month and date changes
  const handleMonthChange = (newMonth: Date) => {
    setCurrentMonth(newMonth);
  };

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    // If the selected date is in a different month, adjust viewing month
    const parsed = parseISODate(date);
    if (parsed) {
      if (
        parsed.getFullYear() !== currentMonth.getFullYear() ||
        parsed.getMonth() !== currentMonth.getMonth()
      ) {
        setCurrentMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
      }
    }
  };

  const handleTodayClick = () => {
    setSelectedDate(todayISO);
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  const handleExportSchedulePdf = async () => {
    try {
      setIsExportingPdf(true);
      await downloadAuthenticatedPdf(
        `/operations/manifest/export-pdf?startDate=${queryStartDate}&endDate=${queryEndDate}`,
        `PhuketTours-Daily-Manifest-${queryStartDate}-to-${queryEndDate}.pdf`
      );
      setNotification({
        type: "success",
        message: "Daily tour manifest exported successfully",
      });
      setTimeout(() => setNotification(null), 4000);
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err?.message || "Failed to export Daily Tour Manifest PDF",
      });
      setTimeout(() => setNotification(null), 5000);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSelectTour = (group: OperationsScheduleGroup) => {
    const key = `${group.travelDate}__${group.serviceId}__${group.departureTime || "none"}`;
    setSelectedTourKey(key);
  };

  const handleBackToSchedule = () => {
    setSelectedTourKey(null);
  };

  // If Screen 2 (Tour Details) is active
  if (activeTourGroup) {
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

        <TourDetailsOperationsView
          portal={portal}
          group={activeTourGroup}
          onBack={handleBackToSchedule}
          onUpdateFulfillment={handleUpdateFulfillment}
          onOpenManifest={() => setIsManifestOpen(true)}
        />

        {/* Daily Manifest Modal */}
        <DailyManifestModal
          isOpen={isManifestOpen}
          onClose={() => setIsManifestOpen(false)}
          date={selectedDate}
          groups={[activeTourGroup]}
        />
      </div>
    );
  }

  // SCREEN 1 — Calendar-First Tour Schedule Landing
  return (
    <div className="space-y-6" data-testid="operations-schedule-workspace">
      {/* Notifications */}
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

      {/* A. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18282A]" data-testid="schedule-page-title">
            Tour Schedule
          </h1>
          <p className="text-xs text-[#74818A] mt-1">
            View your bookings by date. Click a date to see scheduled tours and guest details.
          </p>
        </div>

        {/* View Mode controls + Today + Refresh */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* View Mode Switcher: Month / Week / List */}
          <div className="inline-flex items-center bg-white border border-[#E5EAED] rounded-xl p-1 shadow-xs text-xs font-semibold text-[#74818A]">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                viewMode === "month"
                  ? "bg-[#176779] text-white shadow-xs"
                  : "hover:text-[#18282A] hover:bg-[#F5F8F9]"
              }`}
              data-testid="view-mode-month-btn"
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                viewMode === "week"
                  ? "bg-[#176779] text-white shadow-xs"
                  : "hover:text-[#18282A] hover:bg-[#F5F8F9]"
              }`}
              data-testid="view-mode-week-btn"
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-[#176779] text-white shadow-xs"
                  : "hover:text-[#18282A] hover:bg-[#F5F8F9]"
              }`}
              data-testid="view-mode-list-btn"
            >
              List
            </button>
          </div>

          {/* Today Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleTodayClick}
            className="rounded-xl text-xs h-9 border-[#E5EAED] text-[#18282A] hover:bg-[#F5F8F9] focus-visible:ring-2 focus-visible:ring-[#176779]"
            data-testid="calendar-today-btn"
          >
            Today
          </Button>

          {/* Refresh Action */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-xl text-xs h-9 border-[#E5EAED] text-[#18282A] hover:bg-[#F5F8F9] focus-visible:ring-2 focus-visible:ring-[#176779]"
            data-testid="calendar-refresh-btn"
          >
            <RotateCw
              className={`w-3.5 h-3.5 mr-1 text-[#176779] ${
                isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </Button>

          {/* Download Daily Tour Manifest */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportSchedulePdf}
            disabled={isExportingPdf}
            className="rounded-xl text-xs h-9 border-[#176779]/30 text-[#176779] hover:bg-[#F0F6F7] hover:border-[#176779] font-medium shadow-xs focus-visible:ring-2 focus-visible:ring-[#176779] cursor-pointer"
            data-testid="export-schedule-pdf-btn"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin text-[#176779]" />
            ) : (
              <Download className="w-3.5 h-3.5 mr-1.5 text-[#176779]" />
            )}
            <span>Download Daily Tour Manifest</span>
          </Button>
        </div>
      </div>

      {/* Loading & Error States */}
      {isLoading ? (
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-16 text-center" data-testid="schedule-loading">
          <RotateCw className="h-8 w-8 text-[#176779] animate-spin mx-auto mb-2" />
          <p className="text-xs text-[#74818A]">Loading tour schedule...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-8 text-center" data-testid="schedule-error">
          <AlertCircle className="h-8 w-8 text-rose-500 mx-auto mb-2" />
          <p className="text-xs font-semibold text-rose-700">Failed to load operations schedule</p>
          <p className="text-[11px] text-[#74818A] mt-1">
            Please verify your network connection and click Refresh.
          </p>
        </div>
      ) : viewMode === "month" ? (
        /* Calendar & Daily Details Layout for Month View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
          {/* B. Large Monthly Calendar */}
          <div className="lg:col-span-7 xl:col-span-8 min-w-0 overflow-x-auto">
            <MonthCalendarView
              currentMonth={currentMonth}
              onMonthChange={handleMonthChange}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              groups={groups}
              viewMode={viewMode}
            />
          </div>

          {/* C. Daily Schedule Summary */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4 min-w-0">
            <DailyScheduleSummary
              selectedDate={selectedDate}
              groups={groups}
              onSelectTour={handleSelectTour}
              onOpenManifest={() => setIsManifestOpen(true)}
            />
          </div>
        </div>
      ) : viewMode === "week" ? (
        /* Week View Layout */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8">
            <WeekCalendarView
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              onSelectTour={handleSelectTour}
              groups={groups}
            />
          </div>

          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            <DailyScheduleSummary
              selectedDate={selectedDate}
              groups={groups}
              onSelectTour={handleSelectTour}
              onOpenManifest={() => setIsManifestOpen(true)}
            />
          </div>
        </div>
      ) : (
        /* List View Layout */
        <ListScheduleView
          groups={groups}
          onSelectTour={handleSelectTour}
          startDate={queryStartDate}
          endDate={queryEndDate}
        />
      )}

      {/* Daily Manifest Modal */}
      <DailyManifestModal
        isOpen={isManifestOpen}
        onClose={() => setIsManifestOpen(false)}
        date={selectedDate}
        groups={groups.filter((g) => g.travelDate === selectedDate)}
      />
    </div>
  );
}
