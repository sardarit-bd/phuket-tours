import type { Metadata } from "next";
import { AdminActivityHistoryView } from "@/features/admin/components/activity-history/admin-activity-history-view";

export const metadata: Metadata = {
  title: "Activity & Audit History — PhuketTours Admin",
  description: "View complete audit trail of booking amendments, direct staff discounts, and system status changes.",
};

export default function AdminActivityHistoryPage() {
  return <AdminActivityHistoryView />;
}
