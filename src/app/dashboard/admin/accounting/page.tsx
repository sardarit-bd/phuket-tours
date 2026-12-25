import type { Metadata } from "next";
import { AccountingDashboardView } from "@/features/accounting/components/accounting-dashboard-view";

export const metadata: Metadata = {
  title: "Accounting & Operator Payments — Admin",
  description:
    "Financial summary, daily accounting reconciliation, operator payables, and operator payment ledger.",
};

export default function AdminAccountingPage() {
  return <AccountingDashboardView />;
}
