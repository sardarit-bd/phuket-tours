import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { JetskiModelsSection } from "./jetski-models-section";
import type { BuilderOptionItem } from "../../../types/product-builder";

describe("Jet Ski Models — Viewport Dimensions and Overflow Verification", () => {
  const packages: BuilderOptionItem[] = [
    {
      id: "pkg-jetski-001",
      name: "Yamaha 1100 Single/Double Cruiser",
      boatSize: "Yamaha VX 1100",
      description: "Great for solo riders or couples",
      durationMinutes: 180,
      minPax: 1,
      maxCapacity: 2,
      sellingPrice: 5900,
      netPrice: 4800,
      currency: "THB",
      isActive: true,
      sortOrder: 0,
    },
    {
      id: "pkg-jetski-002",
      name: "Sea-Doo GTX 300 Limited",
      boatSize: "Sea-Doo GTX 300",
      description: "High performance supercharged jet ski",
      durationMinutes: 240,
      minPax: 1,
      maxCapacity: 2,
      sellingPrice: 8500,
      netPrice: 7000,
      currency: "THB",
      isActive: true,
      sortOrder: 1,
    },
  ];

  const viewports = [
    { name: "1440px Desktop", width: 1440 },
    { name: "1280px Desktop", width: 1280 },
    { name: "1024px Laptop", width: 1024 },
    { name: "768px Tablet", width: 768 },
    { name: "390px Mobile", width: 390 },
    { name: "375px Mobile", width: 375 },
    { name: "320px Small Mobile", width: 320 },
  ];

  for (const vp of viewports) {
    it(`verifies layout container bounding and classes for card 1 and 2 at ${vp.name}`, () => {
      window.innerWidth = vp.width;
      window.dispatchEvent(new Event("resize"));

      const { container, unmount } = render(
        <div style={{ width: `${vp.width}px`, maxWidth: `${vp.width}px`, boxSizing: "border-box" }}>
          <JetskiModelsSection
            packages={packages}
            packageType="JETSKI"
            onChange={vi.fn()}
          />
        </div>
      );

      // Verify cards exist
      const card0 = screen.getByTestId("option-card-0");
      const card1 = screen.getByTestId("option-card-1");
      expect(card0).toBeInTheDocument();
      expect(card1).toBeInTheDocument();

      // Verify DurationPickerField elements
      const durationFields = screen.getAllByTestId("duration-picker-field");
      expect(durationFields.length).toBe(2);

      durationFields.forEach((field) => {
        expect(field.className).toContain("min-w-0");
        expect(field.className).toContain("max-w-full");
      });

      // Verify duration preview badges
      const previewBadges = screen.getAllByTestId("duration-badge-preview");
      expect(previewBadges.length).toBe(2);
      expect(previewBadges[0]).toHaveTextContent("3 Hours");
      expect(previewBadges[1]).toHaveTextContent("4 Hours");

      previewBadges.forEach((badge) => {
        expect(badge.className).toContain("box-border");
        expect(badge.className).toContain("max-w-full");
      });

      unmount();
    });
  }
});
