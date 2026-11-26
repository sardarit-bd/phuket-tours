import type { Metadata } from "next";
import { CreateStandardTourView } from "@/features/admin/components/tours/standard/create-standard-tour-view";

export const metadata: Metadata = {
  title: "Edit Standard Tour Package — Admin Dashboard",
  description: "Update tour details, adult/child pricing, itinerary stops, availability, and photo gallery.",
};

export default async function EditStandardTourPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CreateStandardTourView tourId={id} isEditMode={true} />;
}
