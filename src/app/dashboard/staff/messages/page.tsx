import * as React from "react";
import type { Metadata } from "next";
import { AdminStaffMessagesInbox } from "@/features/messages/components/admin-staff-messages-inbox";

export const metadata: Metadata = {
  title: "Messages Inbox — Staff",
  description: "View and reply to customer and guest booking conversations.",
};

export default function StaffMessagesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">Loading messages inbox...</div>
      }
    >
      <AdminStaffMessagesInbox />
    </React.Suspense>
  );
}
