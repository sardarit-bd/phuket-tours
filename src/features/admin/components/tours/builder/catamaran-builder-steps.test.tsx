import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  CatamaranConfigSection,
  DEFAULT_CATAMARAN_CONFIG,
} from "./catamaran-config-section";
import {
  PreviewPublishSection,
  getPublishValidation,
} from "./preview-publish-section";
import type { BuilderDraftData } from "../../../types/product-builder";

function makeCatamaranDraft(
  overrides?: Partial<BuilderDraftData>
): BuilderDraftData {
  return {
    name: "Luxury Catamaran Phuket",
    description: "<p>Private sailing catamaran charter from Chalong Pier.</p>",
    itineraryContent: "<p>Full itinerary</p>",
    itinerary: [],
    importantInfo: [],
    packages: [],
    pricing: { basePrice: 0, currency: "THB", taxRate: 7 },
    catamaranConfig: structuredClone(DEFAULT_CATAMARAN_CONFIG),
    pickupAssignments: [],
    images: ["https://example.com/catamaran.jpg"],
    imageAlts: {},
    timeSlots: [],
    scheduleDetails: { isDaily: true, daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    availability: [],
    metadata: { editorType: "CATAMARAN" },
    ...overrides,
  };
}

describe("CATAMARAN Builder Collapsible Configuration & Data Integrity", () => {
  it("renders all 6 collapsible sections with Tour Programs & Pricing expanded initially", () => {
    const onChange = vi.fn();
    render(
      <CatamaranConfigSection config={DEFAULT_CATAMARAN_CONFIG} onChange={onChange} />
    );

    expect(screen.getByTestId("catamaran-accordion-programs")).toBeTruthy();
    expect(screen.getByTestId("catamaran-accordion-destinations")).toBeTruthy();
    expect(screen.getByTestId("catamaran-accordion-seasons")).toBeTruthy();
    expect(screen.getByTestId("catamaran-accordion-food")).toBeTruthy();
    expect(screen.getByTestId("catamaran-accordion-services")).toBeTruthy();
    expect(screen.getByTestId("catamaran-accordion-facilities")).toBeTruthy();

    expect(screen.getByDisplayValue("Morning")).toBeTruthy();
    expect(screen.getByDisplayValue("Half-Day")).toBeTruthy();
    expect(screen.getByDisplayValue("Full-Day")).toBeTruthy();
    expect(screen.getByDisplayValue("3 Islands / Phi Phi")).toBeTruthy();

    expect(screen.queryByDisplayValue("Chalong Pier, Phuket")).toBeNull();
    fireEvent.click(screen.getByText(/B\. Destinations & Departure Schedules/i));
    expect(screen.getByDisplayValue("Chalong Pier, Phuket")).toBeTruthy();
  });

  it("preserves UNCONFIRMED customerFacingPriceBasis and exact client defaults", () => {
    expect(DEFAULT_CATAMARAN_CONFIG.customerFacingPriceBasis).toBe("UNCONFIRMED");
    expect(DEFAULT_CATAMARAN_CONFIG.departurePier).toBe("Chalong Pier, Phuket");
    expect(DEFAULT_CATAMARAN_CONFIG.programs).toHaveLength(4);
    expect(DEFAULT_CATAMARAN_CONFIG.foodMenuOptions).toHaveLength(4);
    expect(DEFAULT_CATAMARAN_CONFIG.optionalServices).toHaveLength(6);
    expect(DEFAULT_CATAMARAN_CONFIG.seasonPeriods?.[0]?.startDate).toBe("12-15");
    expect(DEFAULT_CATAMARAN_CONFIG.seasonPeriods?.[0]?.endDate).toBe("02-28");
  });
});

describe("CATAMARAN Preview & Publish Validation and Summary", () => {
  it("never shows legacy Jet Ski Models, generic Pricing, or generic Pickup validation for CATAMARAN", () => {
    const draft = makeCatamaranDraft();
    const { allItems, requiredErrors } = getPublishValidation(draft, "CATAMARAN");

    const labels = allItems.map((i) => i.label);
    expect(labels).toEqual([
      "Package Name",
      "Description",
      "Catamaran Configuration",
      "Itinerary",
      "Cover & Gallery Photos",
      "Availability",
    ]);
    expect(labels).not.toContain("Jet Ski Models");
    expect(labels).not.toContain("Pricing");
    expect(labels).not.toContain("Pickup");

    // UNCONFIRMED price basis must still block publication
    expect(requiredErrors).toHaveLength(1);
    expect(requiredErrors[0].label).toBe("Catamaran Configuration");
    expect(requiredErrors[0].status).toContain("UNCONFIRMED");
  });

  it("passes all required validation once customerFacingPriceBasis is confirmed", () => {
    const draft = makeCatamaranDraft({
      catamaranConfig: {
        ...structuredClone(DEFAULT_CATAMARAN_CONFIG),
        customerFacingPriceBasis: "RECOMMENDED",
      },
    });
    const { requiredErrors } = getPublishValidation(draft, "CATAMARAN");
    expect(requiredErrors).toHaveLength(0);
  });

  it("renders Catamaran-specific preview summary without 0 THB, 0 Model Options, 0 Pickup Zones, or 0 Departure Sessions", () => {
    const draft = makeCatamaranDraft();
    render(
      <PreviewPublishSection
        draft={draft}
        packageType="CATAMARAN"
        isPublishing={false}
        hasConflict={false}
        onOpenConfirmPublish={vi.fn()}
      />
    );

    const preview = screen.getByTestId("section-preview-publish").textContent || "";
    expect(preview).toContain("Chalong Pier, Phuket");
    expect(preview).toContain("4 Programs (Morning, Half-Day, Full-Day, 3 Islands / Phi Phi)");
    expect(preview).toContain("9 Destinations");
    expect(preview).toContain("Price Basis Pending Confirmation");
    expect(preview).toContain("25,000 THB");
    expect(preview).not.toContain("0 Model Options");
    expect(preview).not.toContain("0 Pickup Zones");
    expect(preview).not.toContain("0 Departure Sessions");
    expect(preview).not.toContain("Starting from 0 THB");
  });

  it("keeps legacy Jet Ski validation intact for JETSKI package type", () => {
    const draft = makeCatamaranDraft({ metadata: { editorType: "JETSKI" } });
    const { allItems } = getPublishValidation(draft, "JETSKI");
    const labels = allItems.map((i) => i.label);
    expect(labels).toContain("Jet Ski Models");
    expect(labels).toContain("Pricing");
    expect(labels).toContain("Pickup");
  });
});
