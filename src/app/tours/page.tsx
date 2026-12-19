import * as React from "react";
import type { Metadata } from "next";
import { ToursPageContent } from "@/features/tours/components/tours-page-content";

export const metadata: Metadata = {
  title: "Tours & Experiences",
  description:
    "Discover amazing tours, activities and experiences across Phuket and nearby islands. Book island hopping, snorkeling, and day trips.",
};

export default function ToursPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Main Tours & Experiences Interactive Catalog including dynamic TourHero */}
      <React.Suspense fallback={null}>
        <ToursPageContent />
      </React.Suspense>
    </div>
  );
}
