"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import type { ReconciliationCurrencyRow } from "../types/accounting";
import { formatAccountingMoney } from "../utils/format-accounting-money";

interface AccountingReconciliationSectionProps {
  byCurrency: ReconciliationCurrencyRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function AccountingReconciliationSection({
  byCurrency,
  isLoading,
  isError,
  onRetry,
}: AccountingReconciliationSectionProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 animate-pulse space-y-3">
        <div className="h-5 w-48 rounded bg-muted" />
        <div className="h-28 w-full rounded bg-muted/50" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-semibold text-destructive">Failed to load reconciliation data</p>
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

  if (byCurrency.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card shadow-2xs overflow-hidden">
      <div className="border-b border-border px-4 py-2.5">
        <h2 className="text-sm font-bold text-foreground">Financial Reconciliation</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Cur</th>
              <th className="px-3 py-2 text-right">Collections</th>
              <th className="px-3 py-2 text-right">Refunds</th>
              <th className="px-3 py-2 text-right">Net Collections</th>
              <th className="px-3 py-2 text-right">Op. Payments</th>
              <th className="px-3 py-2 text-right">Net Cash</th>
              <th className="px-3 py-2 text-right">Cust. Outst.</th>
              <th className="px-3 py-2 text-right">Op. Outst.</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {byCurrency.map((row) => {
              const hasGaps =
                row.uncostedBookingsCount > 0 || row.unassignedOperatorBookingsCount > 0;
              return (
                <tr key={row.currency} className="hover:bg-muted/20">
                  <td className="px-3 py-2.5 font-mono font-bold text-foreground">{row.currency}</td>
                  <td className="px-3 py-2.5 text-right">{formatAccountingMoney(row.customerCollections, row.currency)}</td>
                  <td className="px-3 py-2.5 text-right text-rose-700">{formatAccountingMoney(row.customerRefunds, row.currency)}</td>
                  <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">{formatAccountingMoney(row.netCustomerCollections, row.currency)}</td>
                  <td className="px-3 py-2.5 text-right text-[#176779]">{formatAccountingMoney(row.periodOperatorPayments, row.currency)}</td>
                  <td className={`px-3 py-2.5 text-right font-bold ${row.netCashPosition >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {formatAccountingMoney(row.netCashPosition, row.currency)}
                  </td>
                  <td className="px-3 py-2.5 text-right">{formatAccountingMoney(row.customerOutstandingBalance, row.currency)}</td>
                  <td className="px-3 py-2.5 text-right">{formatAccountingMoney(row.operatorOutstandingBalance, row.currency)}</td>
                  <td className="px-3 py-2.5">
                    {hasGaps ? (
                      <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        {row.uncostedBookingsCount} uncosted · {row.unassignedOperatorBookingsCount} unassigned
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-medium">Complete</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
