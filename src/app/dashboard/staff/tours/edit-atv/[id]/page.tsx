"use client";
import { useParams } from "next/navigation";
import { CreateVehicleTourView } from "@/features/admin/components/tours/vehicle/create-vehicle-tour-view";
export default function StaffEditAtvPage() {
  const params = useParams();
  return <CreateVehicleTourView editorType="ATV" editId={String(params?.id || "")} />;
}
