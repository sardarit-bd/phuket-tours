import type { Metadata } from "next";
import { CreateJetskiView } from "@/features/admin/components/tours/jetski/create-jetski-view";

export const metadata: Metadata = {
  title: "Create Jet Ski Tour — Staff Portal",
  description: "Configure jet ski routes, vehicle models, time slots, and transfer details.",
};

export default function StaffCreateJetskiPage() {
  return <CreateJetskiView />;
}
