import type { Metadata } from "next";
import { CreateStandardTourView } from "@/features/admin/components/tours/standard/create-standard-tour-view";

export const metadata: Metadata = {
  title: "Create Standard Tour Package — Admin Dashboard",
  description: "Configure standard tour details, adult/child per-person pricing, itinerary, availability, and gallery.",
};

export default function CreateStandardTourPage() {
  return <CreateStandardTourView />;
}
