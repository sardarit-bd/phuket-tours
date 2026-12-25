"use client";

import * as React from "react";
import { Plus, Trash2, Ban, CheckCircle2, AlertCircle, X, Eye } from "lucide-react";
import { CustomSelect } from "@/components/ui/custom-select";
import { useGetAdminOperatorsQuery } from "@/features/admin/api/operators-api";
import { useGetAdminOperationsBookingsQuery } from "@/features/admin/api/admin-api";
import {
  useGetOperatorPaymentsQuery,
  useRecordOperatorPaymentMutation,
  useVoidOperatorPaymentMutation,
} from "../api/accounting-api";
import type { OperatorPaymentRecord } from "../types/accounting";
import { formatAccountingMoney } from "../utils/format-accounting-money";
import { formatBookingRef } from "@/lib/format-booking-ref";
import { formatErrorMessage } from "@/features/auth/utils/error-mapper";

interface OperatorPaymentsSectionProps {
  prefillOperatorId?: string;
  prefillCurrency?: string;
  openRecordTrigger?: number;
  onSuccessFeedback: (msg: string) => void;
  onErrorFeedback: (msg: string) => void;
}

export function OperatorPaymentsSection({
  prefillOperatorId,
  prefillCurrency,
  openRecordTrigger,
  onSuccessFeedback,
  onErrorFeedback,
}: OperatorPaymentsSectionProps) {
  const [statusFilter, setStatusFilter] = React.useState<"" | "COMPLETED" | "VOIDED">("");
  const { data, isLoading, isError, refetch } = useGetOperatorPaymentsQuery({
    status: statusFilter || undefined,
    limit: 25,
  });

  const [recordPayment, { isLoading: isRecording }] = useRecordOperatorPaymentMutation();
  const [voidPayment, { isLoading: isVoiding }] = useVoidOperatorPaymentMutation();

  const [isRecordOpen, setIsRecordOpen] = React.useState(false);
  const [detailsTarget, setDetailsTarget] = React.useState<OperatorPaymentRecord | null>(null);
  const [voidTarget, setVoidTarget] = React.useState<OperatorPaymentRecord | null>(null);
  const [voidReason, setVoidReason] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  // Fetch operators & bookings for Global Dropdowns when modal is open
  const { data: operatorsRes, isLoading: isLoadingOps } = useGetAdminOperatorsQuery(
    { includeInactive: false },
    { skip: !isRecordOpen }
  );
  const { data: bookingsRes, isLoading: isLoadingBookings } = useGetAdminOperationsBookingsQuery(
    { limit: 100 },
    { skip: !isRecordOpen }
  );

  // Record payment form state (supports single, partial, and multi-booking batch allocations)
  const [operatorId, setOperatorId] = React.useState(prefillOperatorId || "");
  const [currency, setCurrency] = React.useState(prefillCurrency || "THB");
  const [method, setMethod] = React.useState("BANK_TRANSFER");
  const [reference, setReference] = React.useState("");
  const [paymentDate, setPaymentDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = React.useState("");
  const [allocations, setAllocations] = React.useState<{ bookingId: string; amount: string }[]>([
    { bookingId: "", amount: "" },
  ]);

  React.useEffect(() => {
    if (openRecordTrigger && openRecordTrigger > 0) {
      if (prefillOperatorId) setOperatorId(prefillOperatorId);
      if (prefillCurrency) setCurrency(prefillCurrency);
      setFormError(null);
      setIsRecordOpen(true);
    }
  }, [openRecordTrigger, prefillOperatorId, prefillCurrency]);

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

  const eligibleBookings = React.useMemo(
    () =>
      operatorId
        ? allBookings.filter((b) => b.operatorId !== null && b.operatorId === operatorId)
        : [],
    [allBookings, operatorId]
  );

  const bookingOptions = React.useMemo(
    () =>
      eligibleBookings.map((b) => {
        const ref = formatBookingRef(b.bookingNumber, b.id);
        const svc = b.service?.name || "Tour";
        const cust = b.customer?.name || "Guest";
        const dateStr = b.createdAt ? new Date(b.createdAt).toLocaleDateString("en-CA") : "";
        return {
          value: b.id,
          label: `${ref} — ${svc} — ${cust}${dateStr ? ` (${dateStr})` : ""} [${b.currency || "THB"}]`,
        };
      }),
    [eligibleBookings]
  );

  const handleOperatorChange = (nextOperatorId: string) => {
    setOperatorId(nextOperatorId);
    const validIds = new Set(
      allBookings
        .filter((b) => b.operatorId !== null && b.operatorId === nextOperatorId)
        .map((b) => b.id)
    );
    setAllocations((prev) => {
      const kept = prev.filter((a) => a.bookingId && validIds.has(a.bookingId));
      return kept.length > 0 ? kept : [{ bookingId: "", amount: "" }];
    });
  };

  const totalAllocated = React.useMemo(
    () =>
      Math.round(
        allocations.reduce((sum, a) => sum + (Number(a.amount) || 0), 0) * 100
      ) / 100,
    [allocations]
  );

  const handleAddAllocationRow = () => {
    setAllocations((prev) => [...prev, { bookingId: "", amount: "" }]);
  };

  const handleRemoveAllocationRow = (idx: number) => {
    setAllocations((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRecording) return;
    setFormError(null);

    if (!operatorId.trim()) {
      setFormError("Please select an operator.");
      return;
    }
    const parsedAllocs = allocations.map((a) => ({
      bookingId: a.bookingId.trim(),
      amount: Number(a.amount),
    }));
    if (parsedAllocs.some((a) => !a.bookingId || !Number.isFinite(a.amount) || a.amount <= 0)) {
      setFormError("Every allocation must have a selected booking and an amount greater than 0.");
      return;
    }
    if (totalAllocated <= 0) {
      setFormError("Total payment amount must be greater than 0.");
      return;
    }

    try {
      await recordPayment({
        operatorId: operatorId.trim(),
        amount: totalAllocated,
        currency: currency.toUpperCase(),
        method: method.trim(),
        reference: reference.trim() || null,
        paymentDate,
        notes: notes.trim() || null,
        allocations: parsedAllocs,
      }).unwrap();

      setIsRecordOpen(false);
      setReference("");
      setNotes("");
      setAllocations([{ bookingId: "", amount: "" }]);
      onSuccessFeedback("Operator payment recorded and accounting balances refreshed.");
    } catch (err) {
      const msg = formatErrorMessage(err, {
        context: "admin",
        fallback: "Failed to record operator payment.",
      });
      setFormError(msg);
      onErrorFeedback(msg);
    }
  };

  const handleVoidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget || isVoiding) return;
    if (voidReason.trim().length < 3) {
      setFormError("Please provide a void reason (at least 3 characters).");
      return;
    }

    try {
      await voidPayment({ id: voidTarget.id, reason: voidReason.trim() }).unwrap();
      setVoidTarget(null);
      setVoidReason("");
      setFormError(null);
      onSuccessFeedback("Operator payment voided and affected bookings recalculated.");
    } catch (err) {
      const msg = formatErrorMessage(err, {
        context: "admin",
        fallback: "Failed to void operator payment.",
      });
      setFormError(msg);
      onErrorFeedback(msg);
    }
  };

  const items = data?.data?.items || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-[180px]">
          <span className="text-xs font-semibold text-muted-foreground">Status:</span>
          <CustomSelect
            id="op-pay-status-filter"
            size="sm"
            aria-label="Filter operator payments by status"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as "" | "COMPLETED" | "VOIDED")}
            options={[
              { value: "", label: "All Statuses" },
              { value: "COMPLETED", label: "Completed" },
              { value: "VOIDED", label: "Voided" },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setIsRecordOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261]"
        >
          <Plus className="h-4 w-4" />
          Record Operator Payment
        </button>
      </div>

      {isLoading ? (
        <div className="h-36 animate-pulse rounded-2xl border border-border bg-muted/40" />
      ) : isError ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-semibold text-destructive">Failed to load operator payment history</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-[#176779] px-4 py-1.5 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No operator payments recorded yet.
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Payment Date</th>
                  <th className="px-4 py-2.5">Operator</th>
                  <th className="px-4 py-2.5">Method / Ref</th>
                  <th className="px-4 py-2.5">Allocations</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Recorded By</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 whitespace-nowrap font-medium">
                      {new Date(p.paymentDate).toLocaleDateString("en-CA")}
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground">{p.operator?.name}</td>
                    <td className="px-4 py-3">
                      <div>{p.method}</div>
                      {p.reference && <div className="text-[11px] text-muted-foreground">{p.reference}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <ul className="space-y-0.5">
                        {p.allocations.map((a) => (
                          <li key={a.id} className="text-[11px]">
                            <span className="font-mono font-semibold">{formatBookingRef(a.booking?.bookingNumber, a.bookingId)}</span>:{" "}
                            {formatAccountingMoney(a.amount, p.currency)}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-3 text-right font-bold whitespace-nowrap">
                      {formatAccountingMoney(p.amount, p.currency)}
                    </td>
                    <td className="px-4 py-3">
                      {p.status === "COMPLETED" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                          <Ban className="h-3 w-3" />
                          Voided
                        </span>
                      )}
                      {p.voidReason && (
                        <div className="mt-0.5 text-[10px] text-muted-foreground">{p.voidReason}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.paidBy?.name}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailsTarget(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
                        >
                          <Eye className="h-3 w-3" />
                          Details
                        </button>
                        {p.status === "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setVoidTarget(p);
                              setVoidReason("");
                              setFormError(null);
                            }}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Void
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Operator Payment Modal (Global CustomSelect Dropdowns) */}
      {isRecordOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Record Operator Payment"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">Record Operator Payment</h3>
                <p className="text-xs text-muted-foreground">
                  Select an operator and allocate payment across one or more assigned bookings.
                </p>
              </div>
              <button type="button" onClick={() => setIsRecordOpen(false)} aria-label="Close modal">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleRecordSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Operator</label>
                  <CustomSelect
                    id="op-rec-operator"
                    searchable
                    usePortal
                    isLoading={isLoadingOps}
                    searchPlaceholder="Search operators..."
                    placeholder="Select operator..."
                    emptyMessage="No active operators found."
                    value={operatorId}
                    onChange={(val) => handleOperatorChange(String(val))}
                    options={operatorOptions}
                  />
                </div>
                <div>
                  <label htmlFor="op-rec-date" className="block text-xs font-semibold mb-1.5">Payment Date</label>
                  <input
                    id="op-rec-date"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    required
                    className="h-9.5 w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Currency</label>
                  <CustomSelect
                    id="op-rec-currency"
                    usePortal
                    value={currency}
                    onChange={(val) => setCurrency(String(val))}
                    options={[
                      { value: "THB", label: "THB — Thai Baht" },
                      { value: "USD", label: "USD — US Dollar" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Payment Method</label>
                  <CustomSelect
                    id="op-rec-method"
                    usePortal
                    value={method}
                    onChange={(val) => setMethod(String(val))}
                    options={[
                      { value: "BANK_TRANSFER", label: "Bank Transfer" },
                      { value: "CASH", label: "Cash" },
                      { value: "PROMPTPAY", label: "PromptPay" },
                      { value: "OTHER", label: "Other" },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="op-rec-ref" className="block text-xs font-semibold mb-1">Reference (Optional)</label>
                <input
                  id="op-rec-ref"
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Bank transfer reference / slip number"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-2.5 border-t border-border pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    Booking Allocations (Single, Partial, or Batch)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddAllocationRow}
                    className="text-xs font-semibold text-[#176779] hover:underline"
                  >
                    + Add Booking
                  </button>
                </div>
                {allocations.map((alloc, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <CustomSelect
                        id={`op-alloc-booking-${idx}`}
                        size="sm"
                        searchable
                        usePortal
                        isLoading={isLoadingBookings}
                        searchPlaceholder="Search booking ref, service, or customer..."
                        placeholder={operatorId ? "Select booking..." : "Select an operator first"}
                        disabled={!operatorId}
                        emptyMessage="No assigned bookings available for this operator."
                        value={alloc.bookingId}
                        onChange={(val) =>
                          setAllocations((prev) =>
                            prev.map((a, i) => (i === idx ? { ...a, bookingId: String(val) } : a))
                          )
                        }
                        options={bookingOptions}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={alloc.amount}
                        onChange={(e) =>
                          setAllocations((prev) =>
                            prev.map((a, i) => (i === idx ? { ...a, amount: e.target.value } : a))
                          )
                        }
                        placeholder={`Amount (${currency})`}
                        aria-label={`Allocation Amount ${idx + 1}`}
                        className="h-8 w-32 rounded-lg border border-border bg-background px-2.5 py-1 text-xs"
                      />
                      {allocations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAllocationRow(idx)}
                          aria-label="Remove allocation"
                          className="text-rose-600 hover:text-rose-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <p className="text-xs font-bold text-right text-foreground pt-1">
                  Total Payment: {formatAccountingMoney(totalAllocated, currency)}
                </p>
              </div>

              <div>
                <label htmlFor="op-rec-notes" className="block text-xs font-semibold mb-1">Notes (Optional)</label>
                <textarea
                  id="op-rec-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRecordOpen(false)}
                  className="rounded-lg border border-border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRecording}
                  className="rounded-lg bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] disabled:opacity-60"
                >
                  {isRecording ? "Recording..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Details Modal */}
      {detailsTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Operator Payment Details"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground">Payment Details</h3>
              <button type="button" onClick={() => setDetailsTarget(null)} aria-label="Close details">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <dt className="text-muted-foreground">Operator</dt>
                <dd className="font-semibold text-foreground">{detailsTarget.operator?.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-bold text-foreground">
                  {formatAccountingMoney(detailsTarget.amount, detailsTarget.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Payment Date</dt>
                <dd className="font-medium text-foreground">
                  {new Date(detailsTarget.paymentDate).toLocaleDateString("en-CA")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Method / Reference</dt>
                <dd className="font-medium text-foreground">
                  {detailsTarget.method}
                  {detailsTarget.reference ? ` (${detailsTarget.reference})` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-semibold text-foreground">{detailsTarget.status}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Recorded By</dt>
                <dd className="font-medium text-foreground">{detailsTarget.paidBy?.name}</dd>
              </div>
              {detailsTarget.voidReason && (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Void Reason</dt>
                  <dd className="font-medium text-rose-700">{detailsTarget.voidReason}</dd>
                </div>
              )}
              {detailsTarget.notes && (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Notes</dt>
                  <dd className="text-foreground">{detailsTarget.notes}</dd>
                </div>
              )}
            </dl>
            <div className="border-t border-border pt-3 space-y-1.5">
              <p className="text-xs font-semibold text-foreground">Booking Allocations</p>
              <ul className="space-y-1 text-xs">
                {detailsTarget.allocations.map((a) => (
                  <li key={a.id} className="flex justify-between rounded-lg bg-muted/40 px-3 py-1.5">
                    <span className="font-mono font-semibold">
                      {formatBookingRef(a.booking?.bookingNumber, a.bookingId)}
                      {a.booking?.service?.name ? ` — ${a.booking.service.name}` : ""}
                    </span>
                    <span className="font-semibold">
                      {formatAccountingMoney(a.amount, detailsTarget.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setDetailsTarget(null)}
                className="rounded-lg border border-border px-4 py-1.5 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void Operator Payment Modal */}
      {voidTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Void Operator Payment"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-foreground">Void Operator Payment</h3>
            <p className="text-xs text-muted-foreground">
              Voiding {formatAccountingMoney(voidTarget.amount, voidTarget.currency)} for{" "}
              <strong>{voidTarget.operator?.name}</strong> will preserve the audit record and recalculate all affected booking statuses.
            </p>
            {formError && (
              <div role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </div>
            )}
            <form onSubmit={handleVoidSubmit} className="space-y-3">
              <div>
                <label htmlFor="void-reason-input" className="block text-xs font-semibold mb-1">
                  Mandatory Void Reason
                </label>
                <textarea
                  id="void-reason-input"
                  rows={3}
                  required
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="Explain why this payment is being voided..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVoidTarget(null)}
                  className="rounded-lg border border-border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVoiding}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {isVoiding ? "Voiding..." : "Confirm Void"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
