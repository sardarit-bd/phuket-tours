import type { Metadata } from "next";
import { CreateAquathrillView } from "@/features/admin/components/tours/aquathrill/create-aquathrill-view";

export const metadata: Metadata = {
  title: "Create AquaThrill Speedboat Tour — Staff Portal",
  description: "Speedboat packages, charter variants, pier schedules, zones, itinerary and photos.",
};

export default function StaffCreateAquathrillPage() {
  return <CreateAquathrillView />;
}
