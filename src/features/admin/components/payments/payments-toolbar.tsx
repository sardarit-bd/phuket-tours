"use client";

import * as React from "react";
import { Search, RotateCcw, SlidersHorizontal, Briefcase, Globe, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import { cn } from "@/lib/utils";
import type { AgentAttributionInfo } from "../../types/admin-bookings";

export interface PaymentsToolbarProps {
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  methodFilter: string;
  onMethodFilterChange: (method: string) => void;
  bookingIdFilter: string;
  onBookingIdFilterChange: (bookingId: string) => void;
  agentIdFilter?: string;
  onAgentIdFilterChange?: (agentId: string) => void;
  sourceFilter?: string;
  onSourceFilterChange?: (source: string) => void;
  agents?: AgentAttributionInfo[];
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

const STATUS_TABS: Array<{ label: string; value: string }> = [
  { label: "All Statuses", value: "ALL" },
  { label: "Awaiting Verification", value: "SUBMITTED" },
  { label: "Verified", value: "VERIFIED" },
  { label: "Initiated", value: "INITIATED" },
  { label: "Rejected", value: "REJECTED" },
];

const METHOD_OPTIONS: SelectOption<string>[] = [
  { label: "All Payment Methods", value: "ALL" },
  { label: "Bank Transfer", value: "BANK_TRANSFER" },
  { label: "Cash", value: "CASH" },
  { label: "Other", value: "OTHER" },
  { label: "Stripe", value: "STRIPE" },
  { label: "PayPal", value: "PAYPAL" },
];

const SOURCE_OPTIONS: SelectOption<string>[] = [
  { label: "All Sources", value: "ALL", icon: <Globe className="h-3.5 w-3.5" /> },
  { label: "Agent Bookings", value: "AGENT" },
  { label: "Admin Bookings", value: "ADMIN" },
  { label: "Customer Bookings", value: "CUSTOMER" },
  { label: "Direct Bookings", value: "DIRECT" },
];

export function PaymentsToolbar({
  statusFilter,
  onStatusFilterChange,
  methodFilter,
  onMethodFilterChange,
  bookingIdFilter,
  onBookingIdFilterChange,
  agentIdFilter = "ALL",
  onAgentIdFilterChange,
  sourceFilter = "ALL",
  onSourceFilterChange,
  agents = [],
  onResetFilters,
  hasActiveFilters,
}: PaymentsToolbarProps) {
  const [localSearch, setLocalSearch] = React.useState(bookingIdFilter);
  const [prevFilter, setPrevFilter] = React.useState(bookingIdFilter);
  const [isMoreOpen, setIsMoreOpen] = React.useState(false);
  const moreRef = React.useRef<HTMLDivElement>(null);

  // Close "More Filters" popover when clicking outside or pressing Escape
  React.useEffect(() => {
    if (!isMoreOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMoreOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMoreOpen]);

  const agentOptions: SelectOption<string>[] = React.useMemo(() => {
    const list: SelectOption<string>[] = [
      { value: "ALL", label: "All Agents", icon: <Briefcase className="h-3.5 w-3.5" /> },
    ];
    for (const a of agents) {
      const label = a.agentProfile?.agencyName
        ? `${a.name} (${a.agentProfile.agencyName})`
        : a.name;
      list.push({ value: a.id, label });
    }
    return list;
  }, [agents]);

  if (prevFilter !== bookingIdFilter) {
    setPrevFilter(bookingIdFilter);
    setLocalSearch(bookingIdFilter);
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBookingIdFilterChange(localSearch.trim());
  };

  const handleClearSearch = () => {
    setLocalSearch("");
    onBookingIdFilterChange("");
  };

  // Active secondary count: source and agent
  const activeSecondaryCount = React.useMemo(() => {
    let count = 0;
    if (sourceFilter && sourceFilter !== "ALL") count++;
    if (agentIdFilter && agentIdFilter !== "ALL") count++;
    return count;
  }, [sourceFilter, agentIdFilter]);

  const hasSecondaryFilters = Boolean(onSourceFilterChange || onAgentIdFilterChange);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E5EAED] bg-white p-3.5 sm:p-4 shadow-2xs">
      {/* 1. Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 scrollbar-thin" role="tablist" aria-label="Filter payments by status">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onStatusFilterChange(tab.value)}
              className={cn(
                "inline-flex items-center rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
                isActive
                  ? "bg-[#176779] text-white shadow-xs"
                  : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              )}
              data-testid={`status-tab-${tab.value.toLowerCase()}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 2. Controls Row: Search & Filters */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        {/* Booking ID Search Form */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74818A]" aria-hidden="true" />
          <input
            type="text"
            placeholder="Filter by Booking ID..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="h-9.5 w-full rounded-xl border border-[#E5EAED] bg-[#FAFCFC] pl-10 pr-16 font-outfit text-xs text-[#18282A] placeholder-[#74818A] transition-all focus:border-[#176779] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#176779]/15"
            aria-label="Filter by booking ID"
            data-testid="search-booking-id-input"
          />
          {localSearch ? (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-12 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#74818A] hover:bg-[#E5EAED] hover:text-[#18282A] transition-colors"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
          <Button
            type="submit"
            size="sm"
            className="absolute right-1 top-1 h-7.5 rounded-lg bg-[#176779] px-2.5 text-[11px] font-semibold text-white hover:bg-[#135564] cursor-pointer"
          >
            Filter
          </Button>
        </form>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Method Select */}
          <div className="w-[170px] sm:w-[180px]">
            <CustomSelect<string>
              options={METHOD_OPTIONS}
              value={methodFilter}
              onChange={(val) => onMethodFilterChange(val)}
              aria-label="Filter by payment method"
              data-testid="filter-method-select"
              triggerClassName="h-9.5 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC] hover:bg-white"
              usePortal={true}
            />
          </div>

          {/* More Filters (Source & Agent) */}
          {hasSecondaryFilters && (
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setIsMoreOpen((prev) => !prev)}
                aria-expanded={isMoreOpen}
                aria-haspopup="dialog"
                data-testid="payments-more-filters-trigger"
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 h-9.5 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer",
                  isMoreOpen || activeSecondaryCount > 0
                    ? "border-[#176779] bg-[#176779]/5 text-[#176779]"
                    : "border-[#E5EAED] bg-[#FAFCFC] text-[#526066] hover:bg-white hover:text-[#18282A]"
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span>More Filters</span>
                {activeSecondaryCount > 0 && (
                  <span
                    data-testid="payments-active-secondary-badge"
                    className="ml-0.5 rounded-full bg-[#176779] text-white px-1.5 py-0.2 text-[10px] font-bold"
                  >
                    {activeSecondaryCount}
                  </span>
                )}
              </button>

              {/* Popover Panel */}
              {isMoreOpen && (
                <div
                  role="dialog"
                  aria-label="Secondary payment filters"
                  data-testid="payments-more-filters-popover"
                  className="absolute right-0 sm:right-auto sm:left-0 top-full mt-1.5 z-40 w-[280px] sm:w-[300px] rounded-2xl border border-[#E5EAED] bg-white p-3.5 shadow-xl animate-in fade-in zoom-in-95 duration-100 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between border-b border-[#E5EAED] pb-2">
                    <span className="text-xs font-bold text-[#18282A] tracking-tight">Secondary Filters</span>
                    {activeSecondaryCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (onSourceFilterChange) onSourceFilterChange("ALL");
                          if (onAgentIdFilterChange) onAgentIdFilterChange("ALL");
                        }}
                        className="text-[11px] font-semibold text-[#176779] hover:underline cursor-pointer"
                      >
                        Clear secondary
                      </button>
                    )}
                  </div>

                  {/* Source Select */}
                  {onSourceFilterChange && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium text-[#74818A]">Booking Source</label>
                      <CustomSelect<string>
                        options={SOURCE_OPTIONS}
                        value={sourceFilter}
                        onChange={(val) => onSourceFilterChange(val)}
                        aria-label="Filter by booking source"
                        data-testid="filter-source-select"
                        triggerClassName="h-9 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC]"
                        usePortal={true}
                      />
                    </div>
                  )}

                  {/* Agent Select */}
                  {onAgentIdFilterChange && (
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-medium text-[#74818A]">Partner Agent</label>
                      <CustomSelect<string>
                        options={agentOptions}
                        value={agentIdFilter}
                        onChange={(val) => onAgentIdFilterChange(val)}
                        aria-label="Filter by agent"
                        data-testid="filter-agent-select"
                        triggerClassName="h-9 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC]"
                        usePortal={true}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Reset Filters Button */}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9.5 rounded-xl px-2.5 font-outfit text-xs font-semibold text-[#74818A] hover:bg-[#F5F8F9] hover:text-[#18282A] cursor-pointer transition-colors"
              data-testid="reset-filters-btn"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
