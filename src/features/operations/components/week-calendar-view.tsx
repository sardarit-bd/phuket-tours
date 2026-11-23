"use client";

import React, { useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Users,
  Clock,
  Compass,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { OperationsScheduleGroup } from "../types/operations";
import { formatISODate, parseISODate } from "@/components/ui/custom-date-picker";

export interface WeekCalendarViewProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  onSelectTour: (group: OperationsScheduleGroup) => void;
  groups: OperationsScheduleGroup[];
}

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function WeekCalendarView({
  selectedDate,
  onSelectDate,
  onSelectTour,
  groups,
}: WeekCalendarViewProps) {
  // Compute start of week (Sunday) based on selectedDate
  const currentWeekDays = useMemo(() => {
    const parsed = parseISODate(selectedDate) || new Date();
    const dayOfWeek = parsed.getDay(); // 0 is Sunday
    const sunday = new Date(parsed);
    sunday.setDate(parsed.getDate() - dayOfWeek);

    const todayStr = formatISODate(new Date());
    const days: {
      date: string;
      dateObj: Date;
      dayName: string;
      dayNumber: number;
      isToday: boolean;
      isSelected: boolean;
    }[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      const iso = formatISODate(d);
      days.push({
        date: iso,
        dateObj: d,
        dayName: WEEKDAYS[i],
        dayNumber: d.getDate(),
        isToday: iso === todayStr,
        isSelected: iso === selectedDate,
      });
    }

    return days;
  }, [selectedDate]);

  // Aggregate groups by date
  const groupsByDate = useMemo(() => {
    const map: Record<string, OperationsScheduleGroup[]> = {};
    for (const g of groups) {
      if (!map[g.travelDate]) {
        map[g.travelDate] = [];
      }
      map[g.travelDate].push(g);
    }
    return map;
  }, [groups]);

  // Navigate to previous week
  const handlePrevWeek = () => {
    const parsed = parseISODate(selectedDate) || new Date();
    parsed.setDate(parsed.getDate() - 7);
    onSelectDate(formatISODate(parsed));
  };

  // Navigate to next week
  const handleNextWeek = () => {
    const parsed = parseISODate(selectedDate) || new Date();
    parsed.setDate(parsed.getDate() + 7);
    onSelectDate(formatISODate(parsed));
  };

  const weekRangeLabel = useMemo(() => {
    if (currentWeekDays.length < 7) return "";
    const start = currentWeekDays[0].dateObj;
    const end = currentWeekDays[6].dateObj;

    const startMonth = start.toLocaleDateString("en-US", { month: "short" });
    const endMonth = end.toLocaleDateString("en-US", { month: "short" });
    const startYear = start.getFullYear();
    const endYear = end.getFullYear();

    if (startMonth === endMonth && startYear === endYear) {
      return `${startMonth} ${start.getDate()} – ${end.getDate()}, ${startYear}`;
    }
    if (startYear === endYear) {
      return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${startYear}`;
    }
    return `${startMonth} ${start.getDate()}, ${startYear} – ${endMonth} ${end.getDate()}, ${endYear}`;
  }, [currentWeekDays]);

  return (
    <div
      className="bg-white rounded-2xl border border-[#E5EAED] shadow-xs overflow-hidden"
      data-testid="week-calendar-view"
    >
      {/* Header bar with Week range and navigation */}
      <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#E5EAED] bg-[#FAFCFC]">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-[#176779]" />
          <h2
            className="text-base sm:text-lg font-bold text-[#18282A]"
            data-testid="week-range-label"
          >
            {weekRangeLabel}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevWeek}
            aria-label="Previous week"
            className="p-1.5 rounded-lg border border-[#E5EAED] text-[#74818A] hover:text-[#18282A] hover:bg-white transition-colors cursor-pointer"
            data-testid="week-prev-btn"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextWeek}
            aria-label="Next week"
            className="p-1.5 rounded-lg border border-[#E5EAED] text-[#74818A] hover:text-[#18282A] hover:bg-white transition-colors cursor-pointer"
            data-testid="week-next-btn"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Week Columns / Daily Cards Container */}
      <div className="divide-y divide-[#E5EAED]">
        {currentWeekDays.map((day) => {
          const dayTours = groupsByDate[day.date] || [];
          const totalPax = dayTours.reduce((acc, g) => acc + g.totalPassengers, 0);
          const totalBks = dayTours.reduce((acc, g) => acc + g.totalBookings, 0);

          return (
            <div
              key={day.date}
              onClick={() => onSelectDate(day.date)}
              data-testid={`week-day-row-${day.date}`}
              className={`p-4 sm:p-5 transition-colors cursor-pointer ${
                day.isSelected
                  ? "bg-[#F0F6F7]/70 border-l-4 border-l-[#176779]"
                  : "bg-white hover:bg-[#FAFCFC]"
              }`}
            >
              {/* Day Row Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      day.isToday
                        ? "bg-[#176779] text-white shadow-xs"
                        : day.isSelected
                        ? "bg-[#176779]/10 text-[#176779]"
                        : "bg-[#F5F8F9] text-[#18282A] border border-[#E5EAED]"
                    }`}
                  >
                    {day.dayNumber}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#18282A]">
                      {day.dayName}
                    </h3>
                    <span className="text-[11px] text-[#74818A]">{day.date}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#74818A]">
                  <span className="font-semibold text-[#18282A]">
                    {dayTours.length} {dayTours.length === 1 ? "Tour" : "Tours"}
                  </span>
                  <span>•</span>
                  <span>
                    {totalBks} {totalBks === 1 ? "Booking" : "Bookings"}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 font-medium text-[#176779]">
                    <Users className="w-3.5 h-3.5" />
                    {totalPax} Guests
                  </span>
                </div>
              </div>

              {/* Day Tours Cards within this Week Row */}
              {dayTours.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                  {dayTours.map((group, gIdx) => {
                    const tourTitle =
                      group.serviceTitle || group.serviceName || "Tour details unavailable";
                    const depTime =
                      group.departureTime || "Departure time not provided";

                    return (
                      <div
                        key={`${group.serviceId}-${group.departureTime || "none"}-${gIdx}`}
                        className="rounded-xl border border-[#E5EAED] bg-white p-3.5 shadow-xs hover:border-[#176779]/40 transition-all flex items-center justify-between gap-3"
                        data-testid={`week-tour-card-${group.serviceId}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-lg bg-[#F0F6F7] border border-[#E5EAED] overflow-hidden shrink-0 flex items-center justify-center">
                            {group.serviceImage ? (
                              <img
                                src={group.serviceImage}
                                alt={tourTitle}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Compass className="w-5 h-5 text-[#176779]/60" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-bold text-[#18282A] truncate">
                              {tourTitle}
                            </h4>
                            <div className="flex items-center gap-2 text-[11px] text-[#74818A] mt-0.5">
                              <span className="flex items-center gap-1 text-[#176779] font-semibold">
                                <Clock className="w-3 h-3" />
                                {depTime}
                              </span>
                              <span>•</span>
                              <span>{group.totalPassengers} Guests</span>
                            </div>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTour(group);
                          }}
                          className="text-xs h-7.5 px-2.5 rounded-lg border-[#E5EAED] hover:bg-[#F5F8F9] shrink-0 font-medium"
                          data-testid={`week-view-details-btn-${group.serviceId}`}
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3 h-3 ml-1 text-[#176779]" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-[#96A4AB] italic py-1">
                  No departures scheduled for this day.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
