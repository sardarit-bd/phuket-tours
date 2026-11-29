"use client";

import * as React from "react";
import {
  Search,
  RotateCcw,
  SlidersHorizontal,
  Calendar,
  X,
  CreditCard,
  Filter,
  UserCheck,
  Briefcase,
  Globe,
} from "lucide-react";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import { Button } from "@/components/ui/button";
import { SingleDatePicker } from "@/components/ui/single-date-picker";
import { cn } from "@/lib/utils";
import type { AdminStaffMember, AgentAttributionInfo } from "../../types/admin-bookings";

export interface BookingsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  bookingStatus: string;
  onBookingStatusChange: (status: string) => void;
  paymentStatus: string;
  onPaymentStatusChange: (status: string) => void;
  fulfillmentStatus: string;
  onFulfillmentStatusChange: (status: string) => void;
  assignedStaffId: string;
  onAssignedStaffIdChange: (staffId: string) => void;
  createdById?: string;
  onCreatedByIdChange?: (creatorId: string) => void;
  agentId?: string;
  onAgentIdChange?: (agentId: string) => void;
  source?: string;
  onSourceChange?: (source: string) => void;
  travelDate: string;
  onTravelDateChange: (date: string) => void;
  staffMembers?: AdminStaffMember[];
  agents?: AgentAttributionInfo[];
  isStaffLoading?: boolean;
  statusCounts?: Record<string, number>;
  onResetFilters: () => void;
  isFiltered: boolean;
}

const PAYMENT_STATUS_OPTIONS: SelectOption<string>[] = [
  { value: "ALL", label: "All Payment Statuses", icon: <CreditCard className="h-3.5 w-3.5" /> },
  { value: "PAID", label: "Paid" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PARTIALLY_PAID", label: "Partially Paid" },
];

const FULFILLMENT_OPTIONS: SelectOption<string>[] = [
  { value: "ALL", label: "All Fulfillment", icon: <Filter className="h-3.5 w-3.5" /> },
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "FULFILLED", label: "Fulfilled" },
];

const SOURCE_OPTIONS: SelectOption<string>[] = [
  { value: "ALL", label: "All Sources", icon: <Globe className="h-3.5 w-3.5" /> },
  { value: "AGENT", label: "Agent Bookings" },
  { value: "ADMIN", label: "Admin Bookings" },
  { value: "CUSTOMER", label: "Customer Bookings" },
  { value: "DIRECT", label: "Direct Bookings" },
];

export function BookingsToolbar({
  search,
  onSearchChange,
  bookingStatus,
  onBookingStatusChange,
  paymentStatus,
  onPaymentStatusChange,
  fulfillmentStatus,
  onFulfillmentStatusChange,
  assignedStaffId,
  onAssignedStaffIdChange,
  createdById = "ALL",
  onCreatedByIdChange,
  agentId = "ALL",
  onAgentIdChange,
  source = "ALL",
  onSourceChange,
  travelDate,
  onTravelDateChange,
  staffMembers = [],
  agents = [],
  statusCounts = {},
  onResetFilters,
  isFiltered,
}: BookingsToolbarProps) {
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

  const staffOptions: SelectOption<string>[] = React.useMemo(() => {
    const list: SelectOption<string>[] = [
      { value: "ALL", label: "All Assigned Staff", icon: <UserCheck className="h-3.5 w-3.5" /> },
    ];
    for (const s of staffMembers) {
      if (s.status === "active") {
        list.push({ value: s.id, label: s.name });
      }
    }
    return list;
  }, [staffMembers]);

  const creatorOptions: SelectOption<string>[] = React.useMemo(() => {
    const list: SelectOption<string>[] = [
      { value: "ALL", label: "All Staff Creators", icon: <UserCheck className="h-3.5 w-3.5" /> },
    ];
    for (const s of staffMembers) {
      if (s.status === "active") {
        list.push({ value: s.id, label: s.name });
      }
    }
    return list;
  }, [staffMembers]);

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

  // Compute number of active secondary filters
  const activeSecondaryCount = React.useMemo(() => {
    let count = 0;
    if (assignedStaffId && assignedStaffId !== "ALL") count++;
    if (createdById && createdById !== "ALL") count++;
    if (source && source !== "ALL") count++;
    if (agentId && agentId !== "ALL") count++;
    return count;
  }, [assignedStaffId, createdById, source, agentId]);

  const bookingStatusTabs = [
    { key: "ALL", label: "All Bookings", count: statusCounts["ALL"] },
    { key: "PENDING", label: "Pending", count: statusCounts["PENDING"] },
    { key: "CONFIRMED", label: "Confirmed", count: statusCounts["CONFIRMED"] },
    { key: "IN_PROGRESS", label: "In Progress", count: statusCounts["IN_PROGRESS"] },
    { key: "COMPLETED", label: "Completed", count: statusCounts["COMPLETED"] },
    { key: "CANCELLED", label: "Cancelled", count: statusCounts["CANCELLED"] },
  ];

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E5EAED] bg-white p-3.5 sm:p-4 shadow-2xs">
      {/* 1. Status Filter Pills / Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 scrollbar-thin">
        {bookingStatusTabs.map((tab) => {
          const isActive = bookingStatus === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onBookingStatusChange(tab.key)}
              data-testid={`status-filter-${tab.key.toLowerCase()}`}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 font-outfit text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
                isActive
                  ? "bg-[#176779] text-white shadow-xs"
                  : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-200 text-slate-700"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 2. Primary Filter Controls Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        {/* Search Input: full width on mobile/tablet, balanced compact width on desktop */}
        <div className="relative w-full lg:w-[280px] xl:w-[320px] shrink-0">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74818A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search reference, customer, or tour..."
            className="h-9.5 w-full rounded-xl border border-[#E5EAED] bg-[#FAFCFC] pl-10 pr-8 font-outfit text-xs text-[#18282A] placeholder-[#74818A] transition-all focus:border-[#176779] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#176779]/15"
            data-testid="bookings-search-input"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#74818A] hover:bg-[#E5EAED] hover:text-[#18282A] transition-colors"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Filter items row */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Payment Status Filter */}
          <div className="w-full sm:w-[160px]">
            <CustomSelect
              options={PAYMENT_STATUS_OPTIONS}
              value={paymentStatus}
              onChange={(val) => onPaymentStatusChange(val)}
              aria-label="Filter by payment status"
              triggerClassName="h-9.5 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC] hover:bg-white"
              usePortal={true}
              data-testid="bookings-payment-filter"
            />
          </div>

          {/* Travel Date Filter */}
          <div className="w-full sm:w-[155px]">
            <SingleDatePicker
              value={travelDate}
              onChange={onTravelDateChange}
              onClear={() => onTravelDateChange("")}
              placeholder="Travel Date"
              clearable={true}
              triggerClassName="h-9.5 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC] hover:bg-white"
              aria-label="Filter by travel date"
              data-testid="bookings-travel-date-filter"
            />
          </div>

          {/* Fulfillment Status Filter */}
          <div className="w-[145px] sm:w-[155px]">
            <CustomSelect
              options={FULFILLMENT_OPTIONS}
              value={fulfillmentStatus}
              onChange={(val) => onFulfillmentStatusChange(val)}
              aria-label="Filter by fulfillment status"
              triggerClassName="h-9.5 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC] hover:bg-white"
              usePortal={true}
              data-testid="bookings-fulfillment-filter"
            />
          </div>

          {/* More Filters Popover Trigger */}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setIsMoreOpen((prev) => !prev)}
              aria-expanded={isMoreOpen}
              aria-haspopup="dialog"
              data-testid="bookings-more-filters-trigger"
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
                  data-testid="bookings-active-secondary-badge"
                  className="ml-0.5 rounded-full bg-[#176779] text-white px-1.5 py-0.2 text-[10px] font-bold"
                >
                  {activeSecondaryCount}
                </span>
              )}
            </button>

            {/* More Filters Dropdown Panel */}
            {isMoreOpen && (
              <div
                role="dialog"
                aria-label="Secondary booking filters"
                data-testid="bookings-more-filters-popover"
                className="absolute right-0 left-auto top-full mt-1.5 z-40 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-[#E5EAED] bg-white p-3.5 shadow-xl animate-in fade-in zoom-in-95 duration-100 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between border-b border-[#E5EAED] pb-2">
                  <span className="text-xs font-bold text-[#18282A] tracking-tight">Secondary Filters</span>
                  {activeSecondaryCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onAssignedStaffIdChange("ALL");
                        if (onCreatedByIdChange) onCreatedByIdChange("ALL");
                        if (onSourceChange) onSourceChange("ALL");
                        if (onAgentIdChange) onAgentIdChange("ALL");
                      }}
                      className="text-[11px] font-semibold text-[#176779] hover:underline cursor-pointer"
                    >
                      Clear secondary
                    </button>
                  )}
                </div>

                {/* Assigned Staff */}
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-medium text-[#74818A]">Assigned Staff</label>
                  <CustomSelect
                    options={staffOptions}
                    value={assignedStaffId}
                    onChange={(val) => onAssignedStaffIdChange(val)}
                    aria-label="Filter by assigned staff"
                    triggerClassName="h-9 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC]"
                    usePortal={true}
                    data-testid="bookings-staff-filter"
                  />
                </div>

                {/* Staff Creator */}
                {onCreatedByIdChange && (
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#74818A]">Staff Creator</label>
                    <CustomSelect
                      options={creatorOptions}
                      value={createdById}
                      onChange={(val) => onCreatedByIdChange(val)}
                      aria-label="Filter by staff creator"
                      triggerClassName="h-9 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC]"
                      usePortal={true}
                      data-testid="bookings-creator-filter"
                    />
                  </div>
                )}

                {/* Booking Source */}
                {onSourceChange && (
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#74818A]">Booking Source</label>
                    <CustomSelect
                      options={SOURCE_OPTIONS}
                      value={source}
                      onChange={(val) => onSourceChange(val)}
                      aria-label="Filter by booking source"
                      triggerClassName="h-9 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC]"
                      usePortal={true}
                      data-testid="bookings-source-filter"
                    />
                  </div>
                )}

                {/* Agent */}
                {onAgentIdChange && (
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#74818A]">Partner Agent</label>
                    <CustomSelect
                      options={agentOptions}
                      value={agentId}
                      onChange={(val) => onAgentIdChange(val)}
                      aria-label="Filter by agent"
                      triggerClassName="h-9 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC]"
                      usePortal={true}
                      data-testid="bookings-agent-filter"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Reset Filters Button */}
          {isFiltered && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9.5 rounded-xl px-2.5 font-outfit text-xs font-semibold text-[#74818A] hover:bg-[#F5F8F9] hover:text-[#18282A] cursor-pointer transition-colors"
              data-testid="bookings-reset-filters-btn"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
