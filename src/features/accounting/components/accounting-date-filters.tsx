"use client";

import * as React from "react";
import { Calendar, Clock, Filter } from "lucide-react";
import type { AccountingPreset, AccountingQueryParams } from "../types/accounting";

interface AccountingDateFiltersProps {
  filters: AccountingQueryParams;
  onChange: (next: AccountingQueryParams) => void;
  isLoading?: boolean;
}

const PRESETS: { id: AccountingPreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "month", label: "This Month" },
  { id: "quarter", label: "This Quarter" },
];

export function AccountingDateFilters({
  filters,
  onChange,
  isLoading = false,
}: AccountingDateFiltersProps) {
  const [customFrom, setCustomFrom] = React.useState(filters.from || "");
  const [customTo, setCustomTo] = React.useState(filters.to || "");
  const [dateError, setDateError] = React.useState<string | null>(null);

  const handlePresetClick = (preset: AccountingPreset) => {
    setDateError(null);
    setCustomFrom("");
    setCustomTo("");
    onChange({
      ...filters,
      preset,
      from: undefined,
      to: undefined,
    });
  };

  const handleCustomApply = (e: React.FormEvent) => {
    e.preventDefault();
    setDateError(null);
    if (!customFrom && !customTo) {
      setDateError("Please select at least a start or end date.");
      return;
    }
    if (customFrom && customTo && customFrom > customTo) {
      setDateError("Start date cannot be after end date.");
      return;
    }
    onChange({
      ...filters,
      preset: undefined,
      from: customFrom || undefined,
      to: customTo || undefined,
    });
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Date range presets">
          {PRESETS.map((p) => {
            const active = filters.preset === p.id && !filters.from && !filters.to;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isLoading}
                onClick={() => handlePresetClick(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#176779] text-white"
                    : "border border-border bg-background text-foreground hover:bg-muted"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5 text-[#176779]" />
          <span>Timezone: Asia/Bangkok (UTC+7)</span>
        </div>
      </div>

      <form onSubmit={handleCustomApply} className="flex flex-wrap items-end gap-3 border-t border-border pt-3">
        <div>
          <label htmlFor="acc-from-date" className="block text-[11px] font-semibold text-muted-foreground mb-1">
            From (Custom)
          </label>
          <input
            id="acc-from-date"
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
          />
        </div>
        <div>
          <label htmlFor="acc-to-date" className="block text-[11px] font-semibold text-muted-foreground mb-1">
            To (Custom)
          </label>
          <input
            id="acc-to-date"
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#176779] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#125261] disabled:opacity-60"
        >
          <Calendar className="h-3.5 w-3.5" />
          Apply Range
        </button>

        <div className="ml-auto flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-muted-foreground" />
          <label htmlFor="acc-currency-filter" className="sr-only">
            Filter by currency
          </label>
          <select
            id="acc-currency-filter"
            value={filters.currency || ""}
            onChange={(e) =>
              onChange({
                ...filters,
                currency: e.target.value || undefined,
              })
            }
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
          >
            <option value="">All Currencies (Grouped)</option>
            <option value="THB">THB Only</option>
            <option value="USD">USD Only</option>
          </select>
        </div>
      </form>

      {dateError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {dateError}
        </p>
      )}
    </div>
  );
}
