import type { Metadata } from "next";
import { CreateJetskiView } from "@/features/admin/components/tours/jetski/create-jetski-view";

export const metadata: Metadata = {
  title: "Create Jetski Safari Package — Admin Dashboard",
  description: "Configure jet ski safari options, coastal routes, vehicle capacity, pricing, and availability.",
};

export default function CreateJetskiPage() {
  return <CreateJetskiView />;
}
