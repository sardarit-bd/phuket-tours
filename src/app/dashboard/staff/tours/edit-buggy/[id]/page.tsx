"use client";
import { useParams } from "next/navigation";
import { CreateVehicleTourView } from "@/features/admin/components/tours/vehicle/create-vehicle-tour-view";
export default function StaffEditBuggyPage() {
  const params = useParams();
  return <CreateVehicleTourView editorType="BUGGY" editId={String(params?.id || "")} />;
}
