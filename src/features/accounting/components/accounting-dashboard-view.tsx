"use client";

import * as React from "react";
import { Landmark, CheckCircle2, AlertCircle } from "lucide-react";
import {
  useGetAccountingSummaryQuery,
  useGetDailyAccountingQuery,
  useGetOperatorPayablesQuery,
  useGetAccountingReconciliationQuery,
} from "../api/accounting-api";
import type { AccountingQueryParams } from "../types/accounting";
import { AccountingDateFilters } from "./accounting-date-filters";
import { AccountingSummarySection } from "./accounting-summary-section";
import { DailyAccountingTable } from "./daily-accounting-table";
import { OperatorPayablesSection } from "./operator-payables-section";
import { AccountingReconciliationSection } from "./accounting-reconciliation-section";
import { OperatorPaymentsSection } from "./operator-payments-section";

type AccountingTab = "overview" | "daily" | "payables" | "payments";

export function AccountingDashboardView() {
  const [activeTab, setActiveTab] = React.useState<AccountingTab>("overview");
  const [filters, setFilters] = React.useState<AccountingQueryParams>({ preset: "30d" });
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; message: string } | null>(null);
  const [prefillOperator, setPrefillOperator] = React.useState<{ operatorId?: string; currency?: string }>({});
  const [recordTrigger, setRecordTrigger] = React.useState(0);

  React.useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(t);
  }, [feedback]);

  const summaryQuery = useGetAccountingSummaryQuery(filters);
  const reconciliationQuery = useGetAccountingReconciliationQuery(filters, {
    skip: activeTab !== "overview",
  });
  const dailyQuery = useGetDailyAccountingQuery(filters, {
    skip: activeTab !== "daily",
  });
  const payablesQuery = useGetOperatorPayablesQuery(filters, {
    skip: activeTab !== "payables",
  });

  const handleRecordFromPayables = (operatorId: string, currency: string) => {
    setPrefillOperator({ operatorId, currency });
    setActiveTab("payments");
    setRecordTrigger((n) => n + 1);
  };

  const tabs: { id: AccountingTab; label: string }[] = [
    { id: "overview", label: "Summary & Reconciliation" },
    { id: "daily", label: "Daily Report" },
    { id: "payables", label: "Operator Payables" },
    { id: "payments", label: "Operator Payments" },
  ];

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#176779]/10 text-[#176779]">
            <Landmark className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Accounting &amp; Operator Payments
            </h1>
            <p className="text-sm text-muted-foreground">
              Currency-separated revenue, collections, refunds, operator payables, and daily reconciliation.
            </p>
          </div>
        </div>
      </header>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <AccountingDateFilters
        filters={filters}
        onChange={setFilters}
        isLoading={summaryQuery.isFetching}
      />

      {/* Concise Accounting Workflow Guidance */}
      <div className="rounded-2xl border border-[#176779]/20 bg-[#176779]/5 px-4 py-3 text-xs text-foreground">
        <span className="font-semibold text-[#176779]">Accounting Workflow:</span>{" "}
        1. Assign operators to services or individual bookings → 2. Review assigned booking costs under{" "}
        <strong>Operator Payables</strong> → 3. Record single, partial, or batch payments under{" "}
        <strong>Operator Payments</strong> → 4. Verify balances in <strong>Daily Report</strong> &amp;{" "}
        <strong>Reconciliation</strong>.
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-[#176779] text-white"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
          <AccountingSummarySection
            byCurrency={summaryQuery.data?.data?.byCurrency || []}
            isLoading={summaryQuery.isLoading}
            isError={summaryQuery.isError}
            onRetry={() => summaryQuery.refetch()}
          />
          <AccountingReconciliationSection
            byCurrency={reconciliationQuery.data?.data?.byCurrency || []}
            isLoading={reconciliationQuery.isLoading}
            isError={reconciliationQuery.isError}
            onRetry={() => reconciliationQuery.refetch()}
          />
        </div>
      )}

      {activeTab === "daily" && (
        <DailyAccountingTable
          rows={dailyQuery.data?.data?.rows || []}
          isLoading={dailyQuery.isLoading}
          isError={dailyQuery.isError}
          onRetry={() => dailyQuery.refetch()}
        />
      )}

      {activeTab === "payables" && (
        <OperatorPayablesSection
          items={payablesQuery.data?.data?.items || []}
          isLoading={payablesQuery.isLoading}
          isError={payablesQuery.isError}
          onRetry={() => payablesQuery.refetch()}
          onRecordPaymentForOperator={handleRecordFromPayables}
          onSuccessFeedback={(msg) => setFeedback({ type: "success", message: msg })}
          onErrorFeedback={(msg) => setFeedback({ type: "error", message: msg })}
        />
      )}

      {activeTab === "payments" && (
        <OperatorPaymentsSection
          prefillOperatorId={prefillOperator.operatorId}
          prefillCurrency={prefillOperator.currency}
          openRecordTrigger={recordTrigger}
          onSuccessFeedback={(msg) => setFeedback({ type: "success", message: msg })}
          onErrorFeedback={(msg) => setFeedback({ type: "error", message: msg })}
        />
      )}
    </div>
  );
}
