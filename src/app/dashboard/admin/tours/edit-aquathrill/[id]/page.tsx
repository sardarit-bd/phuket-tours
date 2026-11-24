import type { Metadata } from "next";
import { CreateAquathrillView } from "@/features/admin/components/tours/aquathrill/create-aquathrill-view";

export const metadata: Metadata = {
  title: "Edit AquaThrill Speedboat Tour — Admin Dashboard",
  description: "Update speedboat options, charter pricing, departure sessions, pickup zones, and availability.",
};

export default async function EditAquaThrillTourPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CreateAquathrillView tourId={id} isEditMode={true} />;
}
