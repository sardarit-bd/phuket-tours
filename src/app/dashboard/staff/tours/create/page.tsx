import type { Metadata } from "next";
import { SelectTourTypeView } from "@/features/admin/components/tours/select-tour-type-view";

export const metadata: Metadata = {
  title: "Select Tour Type — Staff Portal",
  description: "Choose a tour package category to begin configuring your tour experience.",
};

export default function StaffSelectTourTypePage() {
  return <SelectTourTypeView />;
}
