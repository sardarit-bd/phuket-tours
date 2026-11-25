"use client";

import * as React from "react";
import { RotateCcw, Search } from "lucide-react";
import { useGetAdminUsersQuery } from "../../api/admin-api";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";

interface CommissionsToolbarProps {
  statusFilter: string;
  onStatusChange: (status: string) => void;
  agentFilter: string;
  onAgentChange: (agentId: string) => void;
  bookingIdFilter: string;
  onBookingIdChange: (bookingId: string) => void;
  limit: number;
  onLimitChange: (limit: number) => void;
  onReset: () => void;
  isFiltered: boolean;
}

const STATUS_OPTIONS: SelectOption<string>[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "CANCELLED", label: "Cancelled" },
];

const LIMIT_OPTIONS: SelectOption<number>[] = [
  { value: 10, label: "10" },
  { value: 20, label: "20" },
  { value: 50, label: "50" },
];

export function CommissionsToolbar({
  statusFilter,
  onStatusChange,
  agentFilter,
  onAgentChange,
  bookingIdFilter,
  onBookingIdChange,
  limit,
  onLimitChange,
  onReset,
  isFiltered,
}: CommissionsToolbarProps) {
  // Query partner agents to populate agent filter dropdown
  const { data: agentsData, isLoading: isAgentsLoading } = useGetAdminUsersQuery({
    role: "agent",
    limit: 50,
  });

  const agents = React.useMemo(() => {
    return agentsData?.data?.items || [];
  }, [agentsData?.data?.items]);

  const agentOptions = React.useMemo<SelectOption<string>[]>(() => {
    const list: SelectOption<string>[] = [
      { value: "ALL", label: "All Partner Agents" },
    ];
    agents.forEach((agent) => {
      list.push({
        value: agent.id,
        label: agent.agentProfile?.agencyName
          ? `${agent.name} (${agent.agentProfile.agencyName})`
          : agent.name,
      });
    });
    return list;
  }, [agents]);

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-[#E5EAED] bg-white p-3.5 sm:p-4 shadow-2xs"
      data-testid="commissions-toolbar"
    >
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        {/* Booking ID Filter */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#74818A]" aria-hidden="true" />
          <input
            id="commission-booking-id-filter"
            data-testid="commission-booking-id-filter"
            type="text"
            placeholder="Filter by Booking UUID..."
            value={bookingIdFilter}
            onChange={(e) => onBookingIdChange(e.target.value)}
            className="h-9.5 w-full rounded-xl border border-[#E5EAED] bg-[#FAFCFC] pl-10 pr-3.5 font-outfit text-xs text-[#18282A] placeholder-[#74818A] transition-all focus:border-[#176779] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#176779]/15 font-mono"
          />
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Status Filter */}
          <div className="w-[145px] sm:w-[155px]">
            <CustomSelect<string>
              id="commission-status-filter"
              data-testid="commission-status-filter"
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(val) => onStatusChange(val)}
              triggerClassName="h-9.5 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC] hover:bg-white"
              usePortal={true}
              aria-label="Filter by commission status"
            />
          </div>

          {/* Agent Filter */}
          <div className="w-[180px] sm:w-[200px]">
            <CustomSelect<string>
              id="commission-agent-filter"
              data-testid="commission-agent-filter"
              options={agentOptions}
              value={agentFilter}
              onChange={(val) => onAgentChange(val)}
              disabled={isAgentsLoading}
              triggerClassName="h-9.5 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC] hover:bg-white"
              usePortal={true}
              aria-label="Filter by partner agent"
            />
          </div>

          {/* Page Size Selector */}
          <div className="w-[85px]">
            <CustomSelect<number>
              id="commission-limit-selector"
              data-testid="commission-limit-selector"
              options={LIMIT_OPTIONS}
              value={limit}
              onChange={(val) => onLimitChange(Number(val))}
              triggerClassName="h-9.5 text-xs font-medium rounded-xl border-[#E5EAED] bg-[#FAFCFC] hover:bg-white"
              usePortal={true}
              aria-label="Select records per page"
            />
          </div>

          {/* Reset Filters */}
          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              data-testid="commission-reset-filters-btn"
              className="inline-flex items-center gap-1.5 h-9.5 px-3 rounded-xl border border-[#E5EAED] bg-[#FAFCFC] text-xs font-semibold text-[#74818A] hover:bg-white hover:text-[#18282A] transition-colors cursor-pointer"
              title="Reset all filters"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#74818A]" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
