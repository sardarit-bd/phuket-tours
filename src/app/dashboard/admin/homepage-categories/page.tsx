import type { Metadata } from "next";
import { HomepageCategoriesManagementView } from "@/features/admin/components/homepage-categories/homepage-categories-management-view";

export const metadata: Metadata = {
  title: "Homepage Categories Management — Admin",
  description:
    "Manage homepage category cards and link each category to its destination page.",
};

export default function AdminHomepageCategoriesPage() {
  return <HomepageCategoriesManagementView />;
}
