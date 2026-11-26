"use client";

import * as React from "react";
import { useGetGlobalActivityHistoryQuery } from "../../api/admin-api";
import { formatReportMoney, formatDate } from "../../utils/format";
import {
  History,
  Search,
  Calendar,
  Filter,
  RefreshCw,
  User,
  CreditCard,
  DollarSign,
  Tag,
  CheckCircle2,
  XCircle,
  Activity,
  ArrowRight,
  ShieldCheck,
  Compass,
  FileText,
  AlertCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminActivityHistoryView() {
  const [page, setPage] = React.useState(1);
  const [limit] = React.useState(20);
  const [search, setSearch] = React.useState("");
  const [searchInput, setSearchInput] = React.useState("");
  const [actionFilter, setActionFilter] = React.useState<string>("ALL");
  const [startDate, setStartDate] = React.useState<string>("");
  const [endDate, setEndDate] = React.useState<string>("");

  const { data: response, isLoading, isFetching, refetch } = useGetGlobalActivityHistoryQuery({
    page,
    limit,
    search: search.trim() || undefined,
    action: actionFilter !== "ALL" ? actionFilter : undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearch("");
    setActionFilter("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const historyItems = response?.data?.items || [];
  const total = response?.data?.total || 0;
  const totalPages = response?.data?.totalPages || 1;

  const renderChangesSummary = (item: any) => {
    const changes = item.changes || {};
    const { action } = item;

    if (action === "BOOKING_AMENDED") {
      const parts: string[] = [];
      if (changes.previousFinalPrice !== undefined && changes.newFinalPrice !== undefined && changes.previousFinalPrice !== changes.newFinalPrice) {
        parts.push(`Price adjusted: ${changes.previousFinalPrice} → ${changes.newFinalPrice}`);
      }
      if (changes.guests) {
        const { from, to } = changes.guests;
        parts.push(`Guests changed from ${from.adults}A/${from.children}C to ${to.adults}A/${to.children}C`);
      }
      if (changes.customer) {
        parts.push(`Customer contact details amended`);
      }
      if (changes.pickupLocation) {
        parts.push(`Pickup location updated: ${changes.pickupLocation.to || "None"}`);
      }
      if (changes.discount) {
        parts.push(`Direct discount applied: ${changes.discount.discountValue} (${changes.discount.reason})`);
      }
      return parts.length > 0 ? parts.join(" • ") : "Booking details updated";
    }

    if (action === "BOOKING_CANCELLED") {
      return changes.reason ? `Cancellation Reason: "${changes.reason}"` : "Booking cancelled and reserved seats released";
    }

    if (action === "DISCOUNT_APPROVED") {
      return `Discount of ${changes.requestedDiscountAmount || changes.approvedDiscountAmount || ""} approved (Reason: "${changes.reason || ""}")`;
    }

    if (action === "OPERATIONS_STATUS_UPDATED" || action === "OPERATIONS_STATUS_CORRECTED") {
      return `Fulfillment moved from ${changes.previousFulfillmentStatus} to ${changes.newFulfillmentStatus}`;
    }

    if (action.startsWith("STRIPE_")) {
      return changes.status ? `Payment transaction marked ${changes.status}` : "Payment webhook processed";
    }

    return Object.keys(changes).length > 0 ? JSON.stringify(changes) : "Activity recorded";
  };

  const getActionBadgeColor = (action: string) => {
    if (action.includes("CANCEL")) return "bg-rose-50 text-rose-700 border-rose-200";
    if (action.includes("CONFIRM") || action.includes("APPROVED")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (action.includes("AMEND")) return "bg-teal-50 text-teal-700 border-teal-200";
    if (action.includes("PAYMENT") || action.includes("STRIPE")) return "bg-indigo-50 text-indigo-700 border-indigo-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  return (
    <div className="space-y-6" data-testid="admin-activity-history-page">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18282A] flex items-center gap-2">
            <History className="h-6 w-6 text-[#176779]" />
            Complete Activity History & Audit Log
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#74818A]">
            Audit trail of every staff amendment, discount application, booking creation, and status transition.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-xs cursor-pointer gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl border border-[#E5EAED] bg-white p-4 shadow-2xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#74818A]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by Booking ID, customer name, email or tour..."
              className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-[#F8FAFB] pl-9 pr-3 py-2 text-[#18282A] focus:border-[#176779] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs rounded-lg border border-[#CCD7DC] bg-[#F8FAFB] px-3 py-2 text-[#18282A] focus:border-[#176779] focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Activity Types</option>
            <option value="BOOKING_AMENDED">Booking Amended</option>
            <option value="BOOKING_CANCELLED">Booking Cancelled</option>
            <option value="BOOKING_CREATED_BY_STAFF">Staff Direct Booking</option>
            <option value="DISCOUNT_APPROVED">Discount Applied</option>
            <option value="OPERATIONS_STATUS_UPDATED">Fulfillment Status Updated</option>
            <option value="STRIPE_PAYMENT_SUCCESS">Stripe Payment Confirmed</option>
          </select>

          <div className="flex items-center gap-2 text-xs text-[#74818A]">
            <span>From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="text-xs rounded-lg border border-[#CCD7DC] bg-[#F8FAFB] px-2 py-1.5 focus:border-[#176779] focus:bg-white focus:outline-none"
            />
            <span>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="text-xs rounded-lg border border-[#CCD7DC] bg-[#F8FAFB] px-2 py-1.5 focus:border-[#176779] focus:outline-none"
            />
          </div>

          <Button type="submit" size="sm" className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664] cursor-pointer">
            Filter
          </Button>

          {(search || actionFilter !== "ALL" || startDate || endDate) && (
            <Button type="button" variant="ghost" size="sm" onClick={handleResetFilters} className="text-xs text-[#74818A] hover:text-[#18282A] cursor-pointer">
              Clear Filters
            </Button>
          )}
        </form>
      </div>

      {/* Activity Timeline List */}
      <div className="rounded-xl border border-[#E5EAED] bg-white shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-[#74818A]">Loading activity history...</div>
        ) : historyItems.length === 0 ? (
          <div className="p-12 text-center">
            <History className="h-8 w-8 text-[#96A4AB] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#18282A]">No activity events found</p>
            <p className="text-xs text-[#74818A] mt-1">Try modifying your filter or date range criteria.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5EAED]">
            {historyItems.map((item) => {
              const badgeClass = getActionBadgeColor(item.action);
              return (
                <div key={item.id} className="p-4 hover:bg-[#F8FAFB] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${badgeClass}`}>
                        {item.action.replace(/_/g, " ")}
                      </span>
                      <span className="font-mono font-semibold text-[#18282A]">
                        #{item.bookingId.slice(0, 8)}
                      </span>
                      {item.booking?.customer?.name && (
                        <span className="text-[#74818A]">
                          • Traveler: <strong className="text-[#18282A]">{item.booking.customer.name}</strong>
                        </span>
                      )}
                      {item.booking?.service?.name && (
                        <span className="text-[#74818A]">
                          • Tour: <strong className="text-[#18282A]">{item.booking.service.name}</strong>
                        </span>
                      )}
                    </div>

                    <p className="text-[#18282A] font-medium leading-relaxed">
                      {renderChangesSummary(item)}
                    </p>

                    <div className="flex items-center gap-2 text-[11px] text-[#74818A]">
                      <span>Actor:</span>
                      <span className="font-semibold text-[#18282A]">
                        {item.actorName || "User"} ({item.actorRole})
                      </span>
                      {item.actorEmail && <span>&lt;{item.actorEmail}&gt;</span>}
                    </div>
                  </div>

                  <div className="text-right shrink-0 md:min-w-[140px]">
                    <span className="text-[11px] font-medium text-[#74818A] block">
                      {formatDate(item.createdAt)}
                    </span>
                    <span className="text-[10px] text-[#96A4AB] block font-mono">
                      {new Date(item.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E5EAED] px-4 py-3 bg-[#F8FAFB] text-xs">
            <span className="text-[#74818A]">
              Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total records)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
                className="text-xs cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
                className="text-xs cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
