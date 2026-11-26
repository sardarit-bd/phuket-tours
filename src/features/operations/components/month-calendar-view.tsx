"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Users } from "lucide-react";
import { OperationsScheduleGroup } from "../types/operations";
import { formatISODate, parseISODate } from "@/components/ui/custom-date-picker";

export interface MonthCalendarViewProps {
  currentMonth: Date; // e.g. 2026-11-01
  onMonthChange: (newMonth: Date) => void;
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  groups: OperationsScheduleGroup[];
  viewMode?: "month" | "week" | "list";
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthCalendarView({
  currentMonth,
  onMonthChange,
  selectedDate,
  onSelectDate,
  groups,
}: MonthCalendarViewProps) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  // Aggregate stats per day for the month
  const dayStatsMap = useMemo(() => {
    const map: Record<
      string,
      {
        totalTours: number;
        totalBookings: number;
        totalPassengers: number;
        tours: {
          serviceTitle: string;
          departureTime: string | null;
          totalPassengers: number;
        }[];
      }
    > = {};

    for (const group of groups) {
      const d = group.travelDate;
      if (!map[d]) {
        map[d] = {
          totalTours: 0,
          totalBookings: 0,
          totalPassengers: 0,
          tours: [],
        };
      }
      map[d].totalTours += 1;
      map[d].totalBookings += group.totalBookings;
      map[d].totalPassengers += group.totalPassengers;
      map[d].tours.push({
        serviceTitle: group.serviceTitle || group.serviceName || "Tour",
        departureTime: group.departureTime,
        totalPassengers: group.totalPassengers,
      });
    }

    return map;
  }, [groups]);

  // Calendar matrix calculation
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 for Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days: {
      date: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
    }[] = [];

    const todayStr = formatISODate(new Date());

    // Previous month filler days
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, dayNum);
      const iso = formatISODate(prevDate);
      days.push({
        date: iso,
        dayNumber: dayNum,
        isCurrentMonth: false,
        isToday: iso === todayStr,
        isSelected: iso === selectedDate,
      });
    }

    // Current month days
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const d = new Date(year, month, dayNum);
      const iso = formatISODate(d);
      days.push({
        date: iso,
        dayNumber: dayNum,
        isCurrentMonth: true,
        isToday: iso === todayStr,
        isSelected: iso === selectedDate,
      });
    }

    // Next month filler days to complete 35 or 42 grid cells
    const remaining = (7 - (days.length % 7)) % 7;
    for (let dayNum = 1; dayNum <= remaining; dayNum++) {
      const nextDate = new Date(year, month + 1, dayNum);
      const iso = formatISODate(nextDate);
      days.push({
        date: iso,
        dayNumber: dayNum,
        isCurrentMonth: false,
        isToday: iso === todayStr,
        isSelected: iso === selectedDate,
      });
    }

    return days;
  }, [year, month, selectedDate]);

  const handlePrevMonth = () => {
    onMonthChange(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    onMonthChange(new Date(year, month + 1, 1));
  };

  const monthYearLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div
      className="bg-white rounded-2xl border border-[#E5EAED] shadow-xs overflow-hidden"
      data-testid="month-calendar-view"
    >
      {/* Calendar Header with Navigation */}
      <div className="p-4 sm:p-5 flex items-center justify-between border-b border-[#E5EAED] bg-[#FAFCFC]">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-[#176779]" />
          <h2
            className="text-base sm:text-lg font-bold text-[#18282A]"
            data-testid="calendar-month-year-label"
          >
            {monthYearLabel}
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="p-1.5 rounded-lg border border-[#E5EAED] text-[#74818A] hover:text-[#18282A] hover:bg-white transition-colors cursor-pointer"
            data-testid="calendar-prev-month-btn"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="p-1.5 rounded-lg border border-[#E5EAED] text-[#74818A] hover:text-[#18282A] hover:bg-white transition-colors cursor-pointer"
            data-testid="calendar-next-month-btn"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 border-b border-[#E5EAED] bg-[#F5F8F9] text-center text-xs font-semibold text-[#74818A] py-2.5">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="uppercase tracking-wider text-[11px]">
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-[#E5EAED] bg-[#E5EAED]">
        {calendarDays.map((cell) => {
          const stats = dayStatsMap[cell.date];
          const hasTours = Boolean(stats && stats.totalTours > 0);

          return (
            <div
              key={cell.date}
              onClick={() => onSelectDate(cell.date)}
              data-testid={`calendar-day-${cell.date}`}
              className={`min-h-[90px] sm:min-h-[115px] p-2 sm:p-2.5 flex flex-col justify-between transition-colors cursor-pointer select-none bg-white hover:bg-[#F0F6F7] relative ${
                !cell.isCurrentMonth ? "bg-[#FAFCFC]/60 text-[#96A4AB]" : "text-[#18282A]"
              } ${
                cell.isSelected
                  ? "ring-2 ring-inset ring-[#176779] bg-[#F0F6F7] shadow-inner"
                  : ""
              }`}
            >
              {/* Day Header: Date number & Today dot */}
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs sm:text-sm font-semibold rounded-full w-6 h-6 flex items-center justify-center transition-colors ${
                    cell.isToday
                      ? "bg-[#176779] text-white font-bold shadow-xs"
                      : cell.isSelected
                      ? "text-[#176779] font-bold"
                      : cell.isCurrentMonth
                      ? "text-[#18282A]"
                      : "text-[#96A4AB]"
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {cell.isToday && (
                  <span className="text-[10px] uppercase font-bold text-[#176779] hidden sm:inline-block">
                    Today
                  </span>
                )}
              </div>

              {/* Day Content: Tour / Booking Badge Indicators */}
              <div className="mt-1 space-y-1">
                {hasTours ? (
                  <div className="space-y-1">
                    {/* Tour Count Pill */}
                    <div className="flex items-center justify-between gap-1 text-[11px] font-semibold bg-[#EAF3F5] text-[#176779] px-2 py-0.5 rounded-md border border-[#176779]/20 truncate">
                      <span className="truncate">
                        {stats.totalTours} {stats.totalTours === 1 ? "Tour" : "Tours"}
                      </span>
                    </div>

                    {/* Booking & Passenger summary line */}
                    <div className="flex items-center gap-1.5 text-[10px] text-[#74818A] px-1 truncate">
                      <span className="font-medium text-[#18282A]">
                        {stats.totalBookings} {stats.totalBookings === 1 ? "bk" : "bks"}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5">
                        <Users className="w-2.5 h-2.5 text-[#176779]" />
                        {stats.totalPassengers}p
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
