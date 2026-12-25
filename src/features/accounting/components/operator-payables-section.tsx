"use client";

import * as React from "react";
import { PlusCircle } from "lucide-react";
import type { OperatorPayableRow } from "../types/accounting";
import { formatAccountingMoney } from "../utils/format-accounting-money";

interface OperatorPayablesSectionProps {
  items: OperatorPayableRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onRecordPaymentForOperator: (operatorId: string, currency: string) => void;
}

export function OperatorPayablesSection({
  items,
  isLoading,
  isError,
  onRetry,
  onRecordPaymentForOperator,
}: OperatorPayablesSectionProps) {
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

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No operator payable balances for the selected date range.
      </div>
    );
  }

  return (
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
                      Unassigned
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
                    <span className="text-[11px] text-muted-foreground">Assign operator first</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
