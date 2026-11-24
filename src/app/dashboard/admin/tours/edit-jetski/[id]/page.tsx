import type { Metadata } from "next";
import { CreateJetskiView } from "@/features/admin/components/tours/jetski/create-jetski-view";

export const metadata: Metadata = {
  title: "Edit Jetski Safari Package — Admin Dashboard",
  description: "Update jet ski options, coastal courses, single/double rider rates, and availability.",
};

export default async function EditJetskiTourPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CreateJetskiView tourId={id} isEditMode={true} />;
}
