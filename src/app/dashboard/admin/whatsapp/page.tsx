import type { Metadata } from "next";
import { WhatsAppManagementView } from "@/features/admin/components/whatsapp/whatsapp-management-view";

export const metadata: Metadata = {
  title: "WhatsApp Management — Admin",
  description:
    "Manage your WhatsApp contact options and customer messages in one place.",
};

export default function AdminWhatsAppManagementPage() {
  return <WhatsAppManagementView />;
}
