import * as React from "react";
import type { Metadata } from "next";
import { CustomerMessagesInbox } from "@/features/messages/components/customer-messages-inbox";

export const metadata: Metadata = {
  title: "My Messages — Dashboard",
  description: "View and reply to messages for your bookings.",
};

export default function CustomerMessagesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">Loading your messages...</div>
      }
    >
      <CustomerMessagesInbox />
    </React.Suspense>
  );
}
