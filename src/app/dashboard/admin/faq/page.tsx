import type { Metadata } from "next";
import { FaqManagementView } from "@/features/admin/components/faq/faq-management-view";

export const metadata: Metadata = {
  title: "FAQ Management — Admin",
  description: "Add, edit, reorder, and publish Frequently Asked Questions.",
};

export default function AdminFaqManagementPage() {
  return <FaqManagementView />;
}
