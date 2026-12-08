"use client";

import * as React from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SingleDatePickerProps {
  id?: string;
  name?: string;
  value?: string; // YYYY-MM-DD
  defaultValue?: string;
  onChange?: (date: string) => void;
  onClear?: () => void;
  placeholder?: string;
  minDate?: string; // YYYY-MM-DD
  maxDate?: string; // YYYY-MM-DD
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  triggerClassName?: string;
  align?: "left" | "right";
  error?: boolean;
  "aria-label"?: string;
  "data-testid"?: string;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function formatISODate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function SingleDatePicker({
  id,
  name,
  value: controlledValue,
  defaultValue = "",
  onChange,
  onClear,
  placeholder = "Select date",
  minDate,
  maxDate,
  disabled = false,
  clearable = true,
  className,
  triggerClassName,
  align = "left",
  error = false,
  "aria-label": ariaLabel,
  "data-testid": dataTestId,
}: SingleDatePickerProps) {
  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const selectedDate = isControlled ? controlledValue : internalValue;

  const [isOpen, setIsOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Initialize calendar view to current selection or today
  const initDate = selectedDate ? new Date(selectedDate) : new Date();
  const [viewYear, setViewYear] = React.useState(initDate.getFullYear() || new Date().getFullYear());
  const [viewMonth, setViewMonth] = React.useState(initDate.getMonth() || new Date().getMonth());

  // Close when clicking outside
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isOpen]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const iso = formatISODate(viewYear, viewMonth, day);
    if (minDate && iso < minDate) return;
    if (maxDate && iso > maxDate) return;

    if (!isControlled) {
      setInternalValue(iso);
    }
    onChange?.(iso);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isControlled) {
      setInternalValue("");
    }
    onChange?.("");
    onClear?.();
  };

  // Calendar matrix calculations
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  // Format display label
  const displayLabel = selectedDate ? selectedDate : placeholder;

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-block text-left", className)}
      data-testid={dataTestId}
    >
      {name && <input type="hidden" name={name} value={selectedDate} />}

      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        aria-label={ariaLabel || displayLabel}
        className={cn(
          "inline-flex w-full items-center justify-between border border-[#E5EAED] bg-white px-3 py-1.5 text-xs text-[#18282A] rounded-xl shadow-2xs hover:border-[#176779]/60 focus:border-[#176779] focus:outline-none focus:ring-1 focus:ring-[#176779] cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed h-9",
          error && "border-destructive focus:ring-destructive/30",
          isOpen && "border-[#176779] ring-1 ring-[#176779]/30",
          triggerClassName
        )}
      >
        <div className="flex items-center gap-2 truncate">
          <CalendarIcon className="h-3.5 w-3.5 text-[#176779] shrink-0" />
          <span className={cn("truncate font-medium", !selectedDate && "text-muted-foreground")}>
            {displayLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 ml-1.5">
          {clearable && selectedDate && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              onClick={handleClear}
              className="p-0.5 rounded-full hover:bg-slate-100 text-[#74818A] hover:text-[#18282A] transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </button>

      {/* Calendar Dropdown Popover */}
      {isOpen && (
        <div
          className={cn(
            "absolute z-40 mt-1.5 w-64 rounded-xl border border-[#E5EAED] bg-white p-3 shadow-xl shadow-slate-900/10 focus:outline-none",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {/* Month & Year Navigation */}
          <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-border">
            <span className="text-xs font-bold text-[#18282A]">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((w) => (
              <span key={w} className="text-[10px] font-semibold text-muted-foreground">
                {w}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <span key={`empty-${i}`} className="h-7 w-7" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const iso = formatISODate(viewYear, viewMonth, day);
              const isSelected = selectedDate === iso;
              const isToday = formatISODate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) === iso;
              const isDisabled = Boolean(
                (minDate && iso < minDate) ||
                (maxDate && iso > maxDate)
              );

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectDay(day)}
                  className={cn(
                    "h-7 w-7 rounded-lg text-xs font-medium flex items-center justify-center transition-colors",
                    isDisabled && "opacity-25 cursor-not-allowed text-muted-foreground",
                    !isDisabled && !isSelected && "hover:bg-[#F8FAFB] text-[#18282A]",
                    isToday && !isSelected && "border border-[#176779] text-[#176779]",
                    isSelected && "bg-[#176779] text-white font-bold shadow-xs"
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
