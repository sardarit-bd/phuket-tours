"use client";

import * as React from "react";
import type { DailyAccountingRow } from "../types/accounting";
import { formatAccountingMoney } from "../utils/format-accounting-money";

interface DailyAccountingTableProps {
  rows: DailyAccountingRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function DailyAccountingTable({
  rows,
  isLoading,
  isError,
  onRetry,
}: DailyAccountingTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 animate-pulse space-y-3">
        <div className="h-5 w-48 rounded bg-muted" />
        <div className="h-40 w-full rounded bg-muted/50" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-semibold text-destructive">Failed to load daily accounting report</p>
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

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No daily accounting records for the selected date range.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="text-base font-bold text-foreground">Daily Accounting Report</h2>
        <p className="text-xs text-muted-foreground">
          Grouped by Asia/Bangkok calendar day and currency. Opening and closing balances carry forward continuously from the backend ledger.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 whitespace-nowrap">Date</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Cur</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Open Cust. Rec.</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Booking Rev.</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Collections</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Refunds</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Net Collections</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Close Cust. Rec.</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Open Op. Pay.</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Op. Costs</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Op. Payments</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Close Op. Pay.</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Accrual Profit</th>
              <th className="px-3 py-2.5 text-right whitespace-nowrap">Cash Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={`${r.date}-${r.currency}`} className="hover:bg-muted/20">
                <td className="px-3 py-2.5 font-semibold text-foreground whitespace-nowrap">{r.date}</td>
                <td className="px-3 py-2.5 font-mono text-muted-foreground">{r.currency}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap">{formatAccountingMoney(r.openingCustomerReceivables, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap font-medium">{formatAccountingMoney(r.bookingRevenue, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-emerald-700">{formatAccountingMoney(r.customerCollections, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-rose-700">{formatAccountingMoney(r.successfulRefunds, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap font-medium text-emerald-700">{formatAccountingMoney(r.netCustomerCollections, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap font-semibold">{formatAccountingMoney(r.closingCustomerReceivables, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap">{formatAccountingMoney(r.openingOperatorPayables, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap">{formatAccountingMoney(r.operatorCosts, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-[#176779]">{formatAccountingMoney(r.operatorPayments, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap font-semibold">{formatAccountingMoney(r.closingOperatorPayables, r.currency)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap font-semibold">
                  {r.accrualGrossProfit !== null
                    ? formatAccountingMoney(r.accrualGrossProfit, r.currency)
                    : "—"}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap font-semibold">
                  {formatAccountingMoney(r.cashGrossProfit, r.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
