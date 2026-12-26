import type { Metadata } from "next";
import { FeaturedToursManagementView } from "@/features/admin/components/featured-tours/featured-tours-management-view";

export const metadata: Metadata = {
  title: "Featured Tours Management — Admin",
  description:
    "Select and manage which tours appear in the Featured Tours section on the homepage.",
};

export default function AdminFeaturedToursPage() {
  return <FeaturedToursManagementView />;
}
