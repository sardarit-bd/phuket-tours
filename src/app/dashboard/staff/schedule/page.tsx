import { Metadata } from "next";
import { OperationsScheduleView } from "@/features/operations/components/operations-schedule-view";

export const metadata: Metadata = {
  title: "Operations Schedule | Staff Portal | PhuketTours",
  description: "View daily tour departures, passenger manifest, and pickup logistics.",
};

export default function StaffOperationsSchedulePage() {
  return <OperationsScheduleView portal="staff" />;
}
