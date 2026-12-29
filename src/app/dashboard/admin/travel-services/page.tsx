import type { Metadata } from "next";
import { TravelServicesManagementView } from "@/features/admin/components/travel-services/travel-services-management-view";

export const metadata: Metadata = {
  title: "Travel Services Management — Admin",
  description: "Manage external partner links in the Travel Services header dropdown.",
};

export default function AdminTravelServicesPage() {
  return <TravelServicesManagementView />;
}
