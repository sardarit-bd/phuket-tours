import type { Metadata } from "next";
import { SelectTourTypeView } from "@/features/admin/components/tours/select-tour-type-view";

export const metadata: Metadata = {
  title: "Select Tour Type — Admin Dashboard",
  description: "Choose a tour package category to begin configuring your tour experience.",
};

export default function SelectTourTypePage() {
  return <SelectTourTypeView />;
}
