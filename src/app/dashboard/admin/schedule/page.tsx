import { Metadata } from "next";
import { OperationsScheduleView } from "@/features/operations/components/operations-schedule-view";

export const metadata: Metadata = {
  title: "Operations Schedule | Admin Portal | PhuketTours",
  description: "Manage operational tour schedule, departures, and manifests across all channels.",
};

export default function AdminOperationsSchedulePage() {
  return <OperationsScheduleView portal="admin" />;
}
