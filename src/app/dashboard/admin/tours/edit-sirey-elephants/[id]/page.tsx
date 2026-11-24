import type { Metadata } from "next";
import { CreateSireyElephantsView } from "@/features/admin/components/tours/elephants/create-sirey-elephants-view";

export const metadata: Metadata = {
  title: "Edit Sirey Elephants Sanctuary Package — Admin Dashboard",
  description: "Update sanctuary care programs, mud spa sessions, visitor capacities, and pricing.",
};

export default async function EditSireyElephantsTourPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CreateSireyElephantsView tourId={id} isEditMode={true} />;
}
