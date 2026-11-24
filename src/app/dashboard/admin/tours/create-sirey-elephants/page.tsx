import type { Metadata } from "next";
import { CreateSireyElephantsView } from "@/features/admin/components/tours/elephants/create-sirey-elephants-view";

export const metadata: Metadata = {
  title: "Create Sirey Elephants Sanctuary Package — Admin Dashboard",
  description: "Configure ethical elephant sanctuary visits, feeding programs, bathing sessions, and combined nature packages.",
};

export default function CreateSireyElephantsPage() {
  return <CreateSireyElephantsView />;
}
