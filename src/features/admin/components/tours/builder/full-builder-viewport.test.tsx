import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SimpleProductBuilder } from "./simple-product-builder";
import { JetskiModelsSection } from "./jetski-models-section";
import { VehicleModelSection, type VehicleModelItem } from "../vehicle/vehicle-model-section";
import { DurationPickerField } from "@/features/tours/components/duration-picker-field";

describe("Full Admin Builder Comprehensive Responsive Layout Verification", () => {
  const viewports = [
    { name: "1440px Desktop", width: 1440 },
    { name: "1280px Desktop", width: 1280 },
    { name: "1024px Laptop", width: 1024 },
    { name: "768px Tablet", width: 768 },
    { name: "430px Mobile (iPhone Pro Max)", width: 430 },
    { name: "390px Mobile (iPhone 14/15)", width: 390 },
    { name: "375px Mobile (iPhone SE)", width: 375 },
    { name: "320px Small Mobile", width: 320 },
  ];

  for (const vp of viewports) {
    it(`renders Buggy vehicle model section properly at ${vp.name}`, () => {
      window.innerWidth = vp.width;
      window.dispatchEvent(new Event("resize"));

      const models: VehicleModelItem[] = [
        {
          id: "buggy-01",
          name: "Buggy 60 Minutes (600cc)",
          model: "600cc Off-Road Buggy",
          engineSpecs: "600cc 4-Stroke",
          maxCapacity: 2,
          minVehicles: 1,
          maxVehicles: 10,
          durationMinutes: 60,
          sellingPrice: 1900,
          netPrice: 1400,
          pricingMode: "PER_VEHICLE",
          riderPrice: 1900,
          passengerPrice: 0,
          childPrice: 1900,
          childAgeRange: "4-11",
          description: "Jungle trails and mud tracks",
          isActive: true,
        },
      ];

      const { unmount } = render(
        <div style={{ width: `${vp.width}px`, maxWidth: `${vp.width}px`, boxSizing: "border-box" }}>
          <VehicleModelSection
            editorType="BUGGY"
            models={models}
            onChange={vi.fn()}
            currency="THB"
          />
        </div>
      );

      // Verify Buggy labels
      expect(screen.getByText("Add Buggy Model")).toBeInTheDocument();
      expect(screen.getByText("Buggy Model / Variant")).toBeInTheDocument();
      expect(screen.getByText("Buggy Duration")).toBeInTheDocument();
      expect(screen.getByText("Max Passengers per Buggy")).toBeInTheDocument();

      // Verify no Jet Ski leakage
      expect(screen.queryByText(/Jet Ski/)).not.toBeInTheDocument();

      // Verify duration picker rendered with responsive classes
      const picker = screen.getByTestId("duration-picker-field");
      expect(picker.className).toContain("min-w-0");
      expect(picker.className).toContain("max-w-full");

      const badge = screen.getByTestId("duration-badge-preview");
      expect(badge).toHaveTextContent("1 Hour");
      expect(badge.className).toContain("box-border");
      expect(badge.className).toContain("max-w-full");

      unmount();
    });

    it(`renders Jet Ski models section properly at ${vp.name}`, () => {
      window.innerWidth = vp.width;
      window.dispatchEvent(new Event("resize"));

      const packages = [
        {
          id: "pkg-jetski-01",
          name: "Yamaha 1100 Single/Double",
          boatSize: "Yamaha VX 1100",
          description: "Solo or couple tour",
          durationMinutes: 180,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 5900,
          netPrice: 4800,
          currency: "THB",
          isActive: true,
          sortOrder: 0,
        },
      ];

      const { unmount } = render(
        <div style={{ width: `${vp.width}px`, maxWidth: `${vp.width}px`, boxSizing: "border-box" }}>
          <JetskiModelsSection
            packages={packages}
            packageType="JETSKI"
            onChange={vi.fn()}
          />
        </div>
      );

      expect(screen.getByText("Jet Ski Models")).toBeInTheDocument();
      expect(screen.getByText("Jet Ski Model")).toBeInTheDocument();
      expect(screen.getByText("Jet Ski Duration")).toBeInTheDocument();

      const picker = screen.getByTestId("duration-picker-field");
      expect(picker.className).toContain("min-w-0");

      const badge = screen.getByTestId("duration-badge-preview");
      expect(badge).toHaveTextContent("3 Hours");
      expect(badge.className).toContain("box-border");

      unmount();
    });
  }
});
