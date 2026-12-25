"use client";

import * as React from "react";
import { PlusCircle, UserPlus, Info, X, AlertCircle } from "lucide-react";
import { CustomSelect } from "@/components/ui/custom-select";
import { useGetAdminOperatorsQuery } from "@/features/admin/api/operators-api";
import { useGetAdminOperationsBookingsQuery } from "@/features/admin/api/admin-api";
import {
  useAssignBookingOperatorMutation,
  useAssignServiceOperatorMutation,
} from "../api/accounting-api";
import type { OperatorPayableRow } from "../types/accounting";
import { formatAccountingMoney } from "../utils/format-accounting-money";
import { formatErrorMessage } from "@/features/auth/utils/error-mapper";

interface OperatorPayablesSectionProps {
  items: OperatorPayableRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onRecordPaymentForOperator: (operatorId: string, currency: string) => void;
  onSuccessFeedback?: (msg: string) => void;
  onErrorFeedback?: (msg: string) => void;
}

export function OperatorPayablesSection({
  items,
  isLoading,
  isError,
  onRetry,
  onRecordPaymentForOperator,
  onSuccessFeedback,
  onErrorFeedback,
}: OperatorPayablesSectionProps) {
  const [isAssignModalOpen, setIsAssignModalOpen] = React.useState(false);
  const [selectedBookingId, setSelectedBookingId] = React.useState("");
  const [selectedOperatorId, setSelectedOperatorId] = React.useState("");
  const [alsoAssignService, setAlsoAssignService] = React.useState(false);
  const [assignError, setAssignError] = React.useState<string | null>(null);

  const { data: operatorsRes, isLoading: isLoadingOps } = useGetAdminOperatorsQuery(
    { includeInactive: false },
    { skip: !isAssignModalOpen }
  );
  const { data: bookingsRes, isLoading: isLoadingBookings } = useGetAdminOperationsBookingsQuery(
    { limit: 100 },
    { skip: !isAssignModalOpen }
  );

  const [assignBookingOperator, { isLoading: isAssigningBooking }] =
    useAssignBookingOperatorMutation();
  const [assignServiceOperator, { isLoading: isAssigningService }] =
    useAssignServiceOperatorMutation();

  const operators = operatorsRes?.data || [];
  const allBookings = bookingsRes?.data?.items || [];

  const operatorOptions = React.useMemo(
    () =>
      operators.map((op) => ({
        value: op.id,
        label: op.contactPhone ? `${op.name} (${op.contactPhone})` : op.name,
      })),
    [operators]
  );

  const bookingOptions = React.useMemo(
    () =>
      allBookings.map((b) => {
        const ref = b.id.slice(0, 8).toUpperCase();
        const svc = b.service?.name || "Tour";
        const cust = b.customer?.name || "Guest";
        const dateStr = b.createdAt ? new Date(b.createdAt).toLocaleDateString("en-CA") : "";
        return {
          value: b.id,
          label: `#${ref} — ${svc} — ${cust}${dateStr ? ` (${dateStr})` : ""}`,
        };
      }),
    [allBookings]
  );

  const selectedBooking = React.useMemo(
    () => allBookings.find((b) => b.id === selectedBookingId) || null,
    [allBookings, selectedBookingId]
  );

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignError(null);
    if (!selectedBookingId || !selectedOperatorId) {
      setAssignError("Please select both a booking and an operator.");
      return;
    }

    try {
      await assignBookingOperator({
        bookingId: selectedBookingId,
        operatorId: selectedOperatorId,
      }).unwrap();

      if (alsoAssignService && selectedBooking?.service?.id) {
        await assignServiceOperator({
          serviceId: selectedBooking.service.id,
          operatorId: selectedOperatorId,
        }).unwrap();
      }

      setIsAssignModalOpen(false);
      setSelectedBookingId("");
      setSelectedOperatorId("");
      setAlsoAssignService(false);
      onSuccessFeedback?.("Operator assigned successfully. Payables have been updated.");
    } catch (err) {
      const msg = formatErrorMessage(err, {
        context: "admin",
        fallback: "Failed to assign operator.",
      });
      setAssignError(msg);
      onErrorFeedback?.(msg);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 animate-pulse space-y-3">
        <div className="h-5 w-48 rounded bg-muted" />
        <div className="h-32 w-full rounded bg-muted/50" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-semibold text-destructive">Failed to load operator payables</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-[#176779] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#125261]"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Operator Role & Assignment Relationship Explanation */}
      <div className="rounded-2xl border border-border bg-muted/30 p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
          <Info className="h-4 w-4 text-[#176779] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-foreground font-semibold">About Operators &amp; Assignments</p>
            <p>
              Operators are the tour/service providers responsible for fulfilling bookings. Assign an operator to track net service costs, payment allocations, and outstanding balances.
            </p>
            <p>
              <strong>Booking-level vs. Service-level:</strong> Booking-level assignment links an existing booking directly to an operator for payables and payouts. Service-level assignment links the tour/service catalog record and does <em>not</em> automatically overwrite historical bookings.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setAssignError(null);
            setIsAssignModalOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261]"
        >
          <UserPlus className="h-4 w-4" />
          Assign Operator
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No operator payable balances for the selected date range.
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-base font-bold text-foreground">Operator Payables (Booking Cohort)</h2>
            <p className="text-xs text-muted-foreground">
              Shows assigned booking costs and completed allocations (allocatedOperatorPaid) for bookings created in the selected range.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Operator</th>
                  <th className="px-4 py-2.5">Currency</th>
                  <th className="px-4 py-2.5 text-right">Assigned Bookings</th>
                  <th className="px-4 py-2.5 text-right">Missing Cost</th>
                  <th className="px-4 py-2.5 text-right">Total Cost</th>
                  <th className="px-4 py-2.5 text-right">Allocated Paid</th>
                  <th className="px-4 py-2.5 text-right">Outstanding Payable</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((row) => (
                  <tr key={`${row.operatorId ?? "unassigned"}-${row.currency}`} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {row.operatorName}
                      {!row.operatorId && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          {row.bookingsCount} Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{row.currency}</td>
                    <td className="px-4 py-3 text-right">{row.bookingsCount}</td>
                    <td className="px-4 py-3 text-right">
                      {row.uncostedBookingsCount > 0 ? (
                        <span className="font-semibold text-amber-700">{row.uncostedBookingsCount}</span>
                      ) : (
                        "0"
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatAccountingMoney(row.totalOperatorCost, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-700">
                      {formatAccountingMoney(row.allocatedOperatorPaid, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-amber-700">
                      {formatAccountingMoney(row.operatorOutstandingBalance, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.operatorId ? (
                        <button
                          type="button"
                          onClick={() => onRecordPaymentForOperator(row.operatorId!, row.currency)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#176779]/30 bg-[#176779]/5 px-2.5 py-1 text-[11px] font-semibold text-[#176779] hover:bg-[#176779]/10"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Record Payment
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAssignError(null);
                            setIsAssignModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Assign Operator
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assign Operator Modal */}
      {isAssignModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Assign Operator to Booking"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground">Assign Operator</h3>
              <button type="button" onClick={() => setIsAssignModalOpen(false)} aria-label="Close modal">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>

            {assignError && (
              <div role="alert" className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{assignError}</span>
              </div>
            )}

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Select Booking
                </label>
                <CustomSelect
                  id="assign-booking-select"
                  searchable
                  usePortal
                  isLoading={isLoadingBookings}
                  searchPlaceholder="Search by reference, service, or customer..."
                  placeholder="Choose a booking..."
                  emptyMessage="No bookings found."
                  value={selectedBookingId}
                  onChange={(val) => setSelectedBookingId(String(val))}
                  options={bookingOptions}
                />
                {selectedBooking?.service && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Service: <strong className="text-foreground">{selectedBooking.service.name}</strong>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Select Operator
                </label>
                <CustomSelect
                  id="assign-operator-select"
                  searchable
                  usePortal
                  isLoading={isLoadingOps}
                  searchPlaceholder="Search active operators..."
                  placeholder="Choose an operator..."
                  emptyMessage="No active operators available."
                  value={selectedOperatorId}
                  onChange={(val) => setSelectedOperatorId(String(val))}
                  options={operatorOptions}
                />
              </div>

              {selectedBooking?.service?.id && (
                <label className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/30 p-3 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={alsoAssignService}
                    onChange={(e) => setAlsoAssignService(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#176779]"
                  />
                  <span>
                    <strong className="text-foreground">Also assign to Service ({selectedBooking.service.name})</strong>
                    <span className="block text-muted-foreground mt-0.5">
                      Updates the Service-level operator link (does not overwrite other existing bookings).
                    </span>
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="rounded-lg border border-border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAssigningBooking || isAssigningService}
                  className="rounded-lg bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] disabled:opacity-60"
                >
                  {isAssigningBooking || isAssigningService ? "Assigning..." : "Save Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
