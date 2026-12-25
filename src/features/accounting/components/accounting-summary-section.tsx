"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import type { CurrencyAccountingSummary } from "../types/accounting";
import { formatAccountingMoney } from "../utils/format-accounting-money";

interface AccountingSummarySectionProps {
  byCurrency: CurrencyAccountingSummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function AccountingSummarySection({
  byCurrency,
  isLoading,
  isError,
  onRetry,
}: AccountingSummarySectionProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-muted/40" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
        <p className="text-sm font-semibold text-destructive">Failed to load accounting summary</p>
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
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No eligible financial activity found for the selected date range.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {byCurrency.map((row) => {
        const cards = [
          {
            label: "Total Booking Revenue",
            value: formatAccountingMoney(row.bookingRevenue, row.currency),
            sub: `${row.eligibleBookingsCount} eligible bookings`,
            tone: "text-foreground",
          },
          {
            label: "Net Customer Collections",
            value: formatAccountingMoney(row.netCustomerCollections, row.currency),
            sub: `Collected ${formatAccountingMoney(row.customerCollections, row.currency)} − Refunds ${formatAccountingMoney(row.customerRefunds, row.currency)}`,
            tone: "text-emerald-700",
          },
          {
            label: "Customer Outstanding",
            value: formatAccountingMoney(row.customerOutstandingBalance, row.currency),
            sub: `Unpaid ${formatAccountingMoney(row.unpaidBookingsBalance, row.currency)} · Partial ${formatAccountingMoney(row.partiallyPaidBookingsBalance, row.currency)}`,
            tone: row.customerOutstandingBalance > 0 ? "text-amber-700" : "text-foreground",
          },
          {
            label: "Total Operator Cost",
            value: formatAccountingMoney(row.operatorTotalCost, row.currency),
            sub: `${row.costedBookingsCount} costed bookings`,
            tone: "text-foreground",
          },
          {
            label: "Operator Payments (Period)",
            value: formatAccountingMoney(row.periodOperatorPayments, row.currency),
            sub: "Completed payments by payment date",
            tone: "text-[#176779]",
          },
          {
            label: "Operator Payables",
            value: formatAccountingMoney(row.operatorOutstandingBalance, row.currency),
            sub: "Operator Cost − Period Payments",
            tone: row.operatorOutstandingBalance > 0 ? "text-amber-700" : "text-foreground",
          },
          {
            label: "Accrual Gross Profit",
            value:
              row.accrualGrossProfit !== null
                ? formatAccountingMoney(row.accrualGrossProfit, row.currency)
                : "Incomplete cost data",
            sub: "Costed Revenue − Eligible Refunds − Operator Cost",
            tone:
              row.accrualGrossProfit === null
                ? "text-muted-foreground"
                : row.accrualGrossProfit >= 0
                  ? "text-emerald-700"
                  : "text-rose-700",
          },
          {
            label: "Cash Gross Profit",
            value: formatAccountingMoney(row.cashGrossProfit, row.currency),
            sub: "Net Collections − Period Operator Payments",
            tone: row.cashGrossProfit >= 0 ? "text-emerald-700" : "text-rose-700",
          },
        ];

        return (
          <div key={row.currency} className="space-y-3" data-testid={`summary-currency-${row.currency}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-foreground">
                Currency Summary — {row.currency}
              </h2>
              {(row.uncostedBookingsCount > 0 || row.unassignedOperatorBookingsCount > 0) && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {row.uncostedBookingsCount} uncosted · {row.unassignedOperatorBookingsCount} unassigned operator
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between"
                >
                  <p className="text-xs font-semibold text-muted-foreground">{card.label}</p>
                  <p className={`mt-2 text-lg font-bold tracking-tight ${card.tone}`}>
                    {card.value}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{card.sub}</p>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
