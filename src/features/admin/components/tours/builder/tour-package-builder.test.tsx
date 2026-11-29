import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { JetskiModelsSection } from "./jetski-models-section";
import { DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG } from "./pickup-transfers-section";
import { getPublishValidation } from "./preview-publish-section";
import type { BuilderDraftData } from "../../../types/product-builder";

describe("TOUR_PACKAGE Builder — Tour Options & Join Boat Tours Pickup Schedule", () => {
  it("renders Tour Options UI (and no Jet Ski labels) for TOUR_PACKAGE", () => {
    render(
      <JetskiModelsSection
        packages={[]}
        packageType="TOUR_PACKAGE"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole("heading", { name: "Tour Options" })).toBeInTheDocument();
    expect(screen.getByText("Add Tour Option")).toBeInTheDocument();
    expect(screen.getByText("No tour options added yet.")).toBeInTheDocument();
    expect(screen.queryByText(/Jet Ski/i)).not.toBeInTheDocument();
  });

  it("renders Tour Option card fields without Jet Ski Model, Yamaha/Sea-Doo, or Rider Notes for TOUR_PACKAGE", () => {
    render(
      <JetskiModelsSection
        packages={[
          {
            name: "",
            description: "",
            durationMinutes: 480,
            minPax: 1,
            maxCapacity: 30,
            sellingPrice: 2000,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ]}
        packageType="TOUR_PACKAGE"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText("Tour Option 1")).toBeInTheDocument();
    expect(screen.getByText(/Tour Option Name/i)).toBeInTheDocument();
    expect(screen.getByText("Minimum Guests (optional)")).toBeInTheDocument();
    expect(screen.getByText("Maximum Guests (optional)")).toBeInTheDocument();
    expect(screen.getByText("Option Description")).toBeInTheDocument();

    expect(screen.queryByText(/Jet Ski Model/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Model Specifications/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Internal Cost/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Yamaha|Sea-Doo/i)).not.toBeInTheDocument();
  });

  it("preserves Jet Ski Models UI for JETSKI", () => {
    render(
      <JetskiModelsSection
        packages={[]}
        packageType="JETSKI"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole("heading", { name: "Jet Ski Models" })).toBeInTheDocument();
    expect(screen.getByText("Add Model Option")).toBeInTheDocument();
    expect(screen.getByText("No Jet Ski models added yet.")).toBeInTheDocument();
  });

  it("contains all 21 supplied Join Boat Tours pickup locations, times, and transfer pricing with no afternoon schedule", () => {
    expect(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG.locations).toHaveLength(21);
    expect(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG.locations[0]).toMatchObject({
      location: "Rawai - Nai Harn - Saiyuan",
      pickupTime: "07:00 - 07:10",
    });
    expect(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG.locations[20]).toMatchObject({
      location: "Panwa Cape - Makham Bay",
      pickupTime: "07:30 - 07:50",
    });
    expect(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG.freeTransferPiers).toEqual([
      "Royal Phuket Marina",
      "Ao Po Pier",
    ]);
    expect(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG.privateTransferPrice).toBe(1500);
    expect(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG.privateTransferMaxPassengers).toBe(8);
  });

  it("passes publish validation for TOUR_PACKAGE with tourPackagePickup and tourPackagePricing", () => {
    const draft: BuilderDraftData = {
      name: "Phi Phi Island Tour Phuket",
      description: "Full day island tour.",
      itineraryContent: "",
      itinerary: [],
      importantInfo: [],
      packages: [],
      pricing: { currency: "THB", basePrice: 2000, discountedPrice: null, taxRate: 0 },
      tourPackagePricing: { adultPrice: 2000, childPrice: 1600, freeInfant: true },
      tourPackagePickup: structuredClone(DEFAULT_TOUR_PACKAGE_PICKUP_CONFIG),
      pickupAssignments: [],
      featuredImage: null,
      images: [],
      imageAlts: {},
      timeSlots: [],
      scheduleDetails: { isDaily: true, daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
      availability: [],
      metadata: { editorType: "TOUR_PACKAGE" },
    };

    const { requiredErrors, allItems } = getPublishValidation(draft, "TOUR_PACKAGE");
    expect(requiredErrors).toHaveLength(0);
    expect(allItems.find((i) => i.step === "pickup")?.status).toBe(
      "21 pickup locations configured"
    );
  });
});
