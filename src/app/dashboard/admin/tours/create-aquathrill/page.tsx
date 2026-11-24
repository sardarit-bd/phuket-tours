import type { Metadata } from "next";
import { CreateAquathrillView } from "@/features/admin/components/tours/aquathrill/create-aquathrill-view";

export const metadata: Metadata = {
  title: "Create AquaThrill Speedboat Tour — Admin Dashboard",
  description: "Configure speedboat options, pricing, departure sessions, pickup zones, and availability.",
};

export default function CreateAquaThrillPage() {
  return <CreateAquathrillView />;
}
