import type { Metadata } from "next";
import { CreateSireyElephantsView } from "@/features/admin/components/tours/elephants/create-sirey-elephants-view";

export const metadata: Metadata = {
  title: "Create Sirey Elephants Tour — Staff Portal",
  description: "Configure Siray Elephant Care programs, activities, sessions, and transfer zones.",
};

export default function StaffCreateSireyElephantsPage() {
  return <CreateSireyElephantsView />;
}
