import * as React from "react";
import type { Metadata } from "next";
import { DestinationsPageContent } from "@/features/destinations/components/destinations-page-content";

export const metadata: Metadata = {
  title: "Destinations",
  description:
    "Explore published Phuket and Andaman Sea destinations and discover curated island tours and experiences.",
};

export default function DestinationsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <DestinationsPageContent />
    </div>
  );
}
