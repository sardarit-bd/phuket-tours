"use client";

import React from "react";
import {
  Clock,
  Users,
  Compass,
  ArrowRight,
  MapPin,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { OperationsScheduleGroup } from "../types/operations";

export interface DailyScheduleSummaryProps {
  selectedDate: string; // YYYY-MM-DD
  groups: OperationsScheduleGroup[];
  onSelectTour: (group: OperationsScheduleGroup) => void;
  onOpenManifest?: () => void;
}

export function DailyScheduleSummary({
  selectedDate,
  groups,
  onSelectTour,
  onOpenManifest,
}: DailyScheduleSummaryProps) {
  // Filter groups for selectedDate
  const dateGroups = groups.filter((g) => g.travelDate === selectedDate);

  // Aggregated figures for this date
  const totalTours = dateGroups.length;
  const totalBookings = dateGroups.reduce((acc, g) => acc + g.totalBookings, 0);
  const totalGuests = dateGroups.reduce((acc, g) => acc + g.totalPassengers, 0);
  const totalAdults = dateGroups.reduce((acc, g) => acc + g.totalAdults, 0);
  const totalChildren = dateGroups.reduce((acc, g) => acc + g.totalChildren, 0);
  const totalInfants = dateGroups.reduce((acc, g) => acc + g.totalInfants, 0);

  // Formatted date string (e.g. "Wednesday, November 19, 2026")
  const dateFormatted = React.useMemo(() => {
    if (!selectedDate) return "";
    const [y, m, d] = selectedDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }, [selectedDate]);

  return (
    <div className="space-y-4 min-w-0" data-testid="daily-schedule-summary">
      {/* 1. Daily Summary Metric Card */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-5 shadow-xs min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2 min-w-0">
              <CalendarDays className="w-5 h-5 text-[#176779] shrink-0 mt-0.5" />
              <h3
                className="text-base sm:text-lg font-bold text-[#18282A] leading-snug break-words min-w-0"
                data-testid="selected-date-heading"
              >
                {dateFormatted || selectedDate}
              </h3>
            </div>
            <p className="text-xs text-[#74818A] mt-1">
              Daily operational departures and passenger aggregates for this date.
            </p>
          </div>

          {onOpenManifest && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenManifest}
              disabled={dateGroups.length === 0}
              className="rounded-xl text-xs h-8.5 border-[#E5EAED] text-[#18282A] hover:bg-[#F5F8F9] shrink-0 w-full sm:w-auto"
              data-testid="print-daily-manifest-btn"
            >
              Print Daily Manifest
            </Button>
          )}
        </div>

        {/* Aggregate KPI counters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-[#E5EAED]">
          <div className="bg-[#FAFCFC] rounded-xl p-3 border border-[#E5EAED] min-w-0">
            <span className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block">
              Total Tours
            </span>
            <span className="text-lg sm:text-xl font-bold text-[#18282A] mt-0.5 block" data-testid="summary-total-tours">
              {totalTours}
            </span>
          </div>

          <div className="bg-[#FAFCFC] rounded-xl p-3 border border-[#E5EAED] min-w-0">
            <span className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block">
              Bookings
            </span>
            <span className="text-lg sm:text-xl font-bold text-[#18282A] mt-0.5 block" data-testid="summary-total-bookings">
              {totalBookings}
            </span>
          </div>

          <div className="bg-[#FAFCFC] rounded-xl p-3 border border-[#E5EAED] min-w-0">
            <span className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block">
              Total Guests
            </span>
            <span className="text-lg sm:text-xl font-bold text-[#176779] mt-0.5 block" data-testid="summary-total-guests">
              {totalGuests}
            </span>
            <span className="text-[10px] text-[#74818A] block break-words">
              {totalAdults}A • {totalChildren}C • {totalInfants}I
            </span>
          </div>
        </div>
      </div>

      {/* 2. Tour Cards List for Selected Date */}
      <div className="space-y-3">
        {dateGroups.length === 0 ? (
          <div
            className="rounded-2xl border border-[#E5EAED] bg-white p-8 sm:p-12 text-center"
            data-testid="no-tours-for-date"
          >
            <Compass className="w-9 h-9 text-[#96A4AB] mx-auto mb-2.5" />
            <h4 className="text-sm font-semibold text-[#18282A]">No Tours Scheduled</h4>
            <p className="text-xs text-[#74818A] mt-1 max-w-sm mx-auto">
              There are no departures scheduled for {selectedDate}. Any bookings created for this date will appear here automatically.
            </p>
          </div>
        ) : (
          dateGroups.map((group, idx) => {
            const tourTitle =
              group.serviceTitle || group.serviceName || "Tour details unavailable";
            const departureTimeDisplay =
              group.departureTime || "Departure time not provided";

            const pickupLocations =
              group.pickupLocations ?? group.pickupSummary?.locations ?? [];
            const pickupCount =
              pickupLocations.length || group.pickupSummary?.locationsCount || 0;

            const totalCap =
              typeof group.capacity === "number"
                ? group.capacity
                : group.capacity?.total;

            return (
              <div
                key={`${group.serviceId}-${group.departureTime || "none"}-${idx}`}
                className="rounded-2xl border border-[#E5EAED] bg-white p-4 shadow-xs hover:border-[#176779]/40 hover:shadow-sm transition-all flex flex-col gap-3 min-w-0 overflow-hidden"
                data-testid={`tour-card-${group.serviceId}`}
              >
                {/* Top: Thumbnail & Wrapping Details */}
                <div className="flex items-start gap-3 min-w-0">
                  {/* Tour Image */}
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#F0F6F7] border border-[#E5EAED] overflow-hidden shrink-0 flex items-center justify-center relative">
                    {group.serviceImage ? (
                      <img
                        src={group.serviceImage}
                        alt={tourTitle}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Compass className="w-6 h-6 text-[#176779]/60" />
                    )}
                  </div>

                  {/* Title, Time, and Passenger breakdown */}
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <h4
                      className="text-sm sm:text-base font-bold text-[#18282A] leading-snug break-words"
                      data-testid={`tour-card-title-${group.serviceId}`}
                    >
                      {tourTitle}
                    </h4>

                    <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-[#74818A] min-w-0">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#176779] bg-[#EAF3F5] px-2 py-0.5 rounded-md border border-[#176779]/20 max-w-full">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="break-words">{departureTimeDisplay}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 font-medium text-[#18282A] min-w-0">
                        <Users className="w-3.5 h-3.5 text-[#176779] shrink-0" />
                        <span className="break-words">
                          {group.totalPassengers} Guests ({group.totalAdults} Adults
                          {group.totalChildren > 0 ? ` · ${group.totalChildren} Children` : ""}
                          {group.totalInfants > 0 ? ` · ${group.totalInfants} Infants` : ""})
                        </span>
                      </span>

                      <span>•</span>
                      <span>
                        {group.totalBookings} {group.totalBookings === 1 ? "Booking" : "Bookings"}
                      </span>
                    </div>

                    {/* Logistics metadata: Pickups and Capacity */}
                    <div className="flex items-center gap-x-3 gap-y-1 text-xs text-[#74818A] flex-wrap pt-0.5 min-w-0">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#176779] shrink-0" />
                        <span>
                          {pickupCount} Pickup {pickupCount === 1 ? "Point" : "Points"}
                        </span>
                      </span>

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

                {/* Bottom: View Details Action (always inside card, right-aligned on sm+, full-width on mobile) */}
                <div className="flex items-center justify-end pt-2.5 border-t border-[#E5EAED]">
                  <Button
                    onClick={() => onSelectTour(group)}
                    className="bg-[#176779] hover:bg-[#135664] text-white text-xs h-9 px-4 rounded-xl shadow-xs font-semibold cursor-pointer w-full sm:w-auto"
                    data-testid={`view-tour-details-btn-${group.serviceId}`}
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
