import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { PricingSection } from "./pricing-section";
import { getPublishValidation, PreviewPublishSection } from "./preview-publish-section";
import { deriveJetskiDisplayPrice } from "@/lib/pricing";
import { mapServiceToTour } from "@/features/tours/api/tours-api";
import type { BuilderDraftData, BuilderOptionItem } from "../../../types/product-builder";
import type { ServiceDetail } from "@/features/tours/types/tour";

const THREE_JETSKI_MODELS: BuilderOptionItem[] = [
  {
    id: "pkg-yamaha-1100",
    name: "Yamaha 1100cc",
    durationMinutes: 60,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 5000,
    netPrice: 4000,
    currency: "THB",
    isActive: true,
    sortOrder: 0,
  },
  {
    id: "pkg-yamaha-1800",
    name: "Yamaha 1800cc",
    durationMinutes: 60,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 6000,
    netPrice: 4800,
    currency: "THB",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "pkg-seadoo-1650",
    name: "Sea-Doo GTX 1650cc",
    durationMinutes: 60,
    minPax: 1,
    maxCapacity: 2,
    sellingPrice: 7000,
    netPrice: 5500,
    currency: "THB",
    isActive: true,
    sortOrder: 2,
  },
];

function makeJetskiDraft(overrides?: Partial<BuilderDraftData>): BuilderDraftData {
  return {
    name: "Jet Ski Island Adventure",
    description: "<p>Guided jet ski island tour.</p>",
    itineraryContent: "",
    itinerary: [],
    importantInfo: [],
    packages: THREE_JETSKI_MODELS,
    pricing: {
      currency: "THB",
      basePrice: 9999, // Stale legacy value — must NEVER be used as JETSKI fallback
      discountedPrice: 8888,
      taxRate: 7,
    },
    pickupAssignments: [
      {
        pickupZoneId: "zone-1",
        isActive: true,
        sortOrder: 0,
      },
    ],
    featuredImage: null,
    images: [],
    imageAlts: {},
    timeSlots: [],
    scheduleDetails: { isDaily: true, daysOfWeek: [0, 1, 2, 3, 4, 5, 6], operatingHours: "" },
    availability: [],
    metadata: { editorType: "JETSKI" },
    ...overrides,
  };
}

describe("JETSKI Pricing — Remove Duplicate Service-Level Pricing", () => {
  it("derives lowest active selling price (5,000 -> 6,000 when 5,000 is deactivated -> null when none active)", () => {
    expect(deriveJetskiDisplayPrice(THREE_JETSKI_MODELS)).toBe(5000);

    const deactivatedLowest = THREE_JETSKI_MODELS.map((m) =>
      m.id === "pkg-yamaha-1100" ? { ...m, isActive: false } : m
    );
    expect(deriveJetskiDisplayPrice(deactivatedLowest)).toBe(6000);

    const allInactive = THREE_JETSKI_MODELS.map((m) => ({ ...m, isActive: false }));
    expect(deriveJetskiDisplayPrice(allInactive)).toBeNull();
  });

  it("removes Service-Level Pricing card and shows derived model summary for JETSKI", () => {
    render(
      <PricingSection
        packageType="JETSKI"
        pricing={{ currency: "THB", basePrice: 9999, discountedPrice: 8888, taxRate: 7 }}
        packages={THREE_JETSKI_MODELS}
        onChangePricing={vi.fn()}
      />
    );

    expect(screen.queryByText("Service-Level Pricing")).not.toBeInTheDocument();
    expect(screen.queryByTestId("input-base-price")).not.toBeInTheDocument();
    expect(screen.queryByText("Discounted Price (optional)")).not.toBeInTheDocument();

    expect(screen.getByTestId("jetski-starting-price-value")).toHaveTextContent("5,000 THB");
    expect(screen.getByText("Yamaha 1100cc")).toBeInTheDocument();
    expect(screen.getByText("Yamaha 1800cc")).toBeInTheDocument();
    expect(screen.getByText("Sea-Doo GTX 1650cc")).toBeInTheDocument();

    // Tax rate and currency remain configurable for existing backend tax rules
    expect(screen.getByTestId("input-jetski-currency")).toHaveValue("THB");
    expect(screen.getByTestId("input-jetski-tax-rate")).toHaveValue(7);
  });

  it("recalculates automatic display price to 6,000 THB when 5,000 THB model is deactivated", () => {
    const deactivatedLowest = THREE_JETSKI_MODELS.map((m) =>
      m.id === "pkg-yamaha-1100" ? { ...m, isActive: false } : m
    );

    render(
      <PricingSection
        packageType="JETSKI"
        pricing={{ currency: "THB", basePrice: 9999, discountedPrice: null, taxRate: 7 }}
        packages={deactivatedLowest}
        onChangePricing={vi.fn()}
      />
    );

    expect(screen.getByTestId("jetski-starting-price-value")).toHaveTextContent("6,000 THB");
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("PreviewPublishSection & validation never fall back to stale Service-Level basePrice for JETSKI", () => {
    const deactivatedLowest = THREE_JETSKI_MODELS.map((m) =>
      m.id === "pkg-yamaha-1100" ? { ...m, isActive: false } : m
    );

    const { rerender } = render(
      <PreviewPublishSection
        draft={makeJetskiDraft({ packages: deactivatedLowest })}
        packageType="JETSKI"
        isPublishing={false}
        hasConflict={false}
        onOpenConfirmPublish={vi.fn()}
      />
    );
    expect(screen.getAllByText("6,000 THB").length).toBeGreaterThanOrEqual(1);

    const allInactiveDraft = makeJetskiDraft({
      packages: THREE_JETSKI_MODELS.map((m) => ({ ...m, isActive: false })),
      pricing: { currency: "THB", basePrice: 9999, discountedPrice: null, taxRate: 7 },
    });
    const validation = getPublishValidation(allInactiveDraft, "JETSKI");
    expect(validation.requiredErrors.some((e) => e.label === "Pricing")).toBe(true);

    rerender(
      <PreviewPublishSection
        draft={allInactiveDraft}
        packageType="JETSKI"
        isPublishing={false}
        hasConflict={false}
        onOpenConfirmPublish={vi.fn()}
      />
    );
    expect(screen.queryByText("9,999 THB")).not.toBeInTheDocument();
  });

  it("mapServiceToTour derives JETSKI display price from active models and ignores stale basePrice", () => {
    const service: ServiceDetail = {
      id: "svc-jetski-1",
      name: "Jet Ski Island Tour",
      description: "Fun jet ski tour",
      type: "TOUR",
      status: "PUBLISHED",
      providerName: null,
      providerId: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
      availability: [],
      metadata: { editorType: "JETSKI" },
      pricing: [
        {
          id: "pr-1",
          serviceId: "svc-jetski-1",
          currency: "THB",
          basePrice: 9999,
          discountedPrice: 8888,
          taxRate: 7,
          validFrom: null,
          validTo: null,
        },
      ],
      packages: [
        {
          id: "p1",
          name: "Yamaha 1100cc",
          durationMinutes: 60,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 5000,
          currency: "THB",
          isActive: false,
          sortOrder: 0,
        },
        {
          id: "p2",
          name: "Yamaha 1800cc",
          durationMinutes: 60,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 6000,
          currency: "THB",
          isActive: true,
          sortOrder: 1,
        },
        {
          id: "p3",
          name: "Sea-Doo GTX 1650cc",
          durationMinutes: 60,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 7000,
          currency: "THB",
          isActive: true,
          sortOrder: 2,
        },
      ],
    };

    const tour = mapServiceToTour(service);
    expect(tour.price.amount).toBe(6000);
    expect(tour.price.currency).toBe("THB");
    expect(tour.price.hasPrice).toBe(true);
    expect(tour.price.originalAmount).toBeUndefined();
  });

  it("keeps Service-Level Pricing untouched for ATV, BUGGY, TOUR_PACKAGE, AQUATHRILL, and SIREY_ELEPHANTS", () => {
    const { rerender } = render(
      <PricingSection
        packageType="ATV"
        pricing={{ currency: "THB", basePrice: 1500, discountedPrice: null, taxRate: 7 }}
        packages={[]}
        onChangePricing={vi.fn()}
        onChangeAtvPricing={vi.fn()}
      />
    );
    expect(screen.getByText("Service-Level Pricing")).toBeInTheDocument();
    expect(screen.getByTestId("input-base-price")).toBeInTheDocument();

    rerender(
      <PricingSection
        packageType="BUGGY"
        pricing={{ currency: "THB", basePrice: 2500, discountedPrice: null, taxRate: 7 }}
        packages={[]}
        onChangePricing={vi.fn()}
        onChangeBuggyPricing={vi.fn()}
      />
    );
    expect(screen.getByText("Service-Level Pricing")).toBeInTheDocument();
    expect(screen.getByTestId("input-base-price")).toBeInTheDocument();

    rerender(
      <PricingSection
        packageType="TOUR_PACKAGE"
        pricing={{ currency: "THB", basePrice: 1200, discountedPrice: null, taxRate: 7 }}
        packages={[]}
        onChangePricing={vi.fn()}
        onChangeTourPackagePricing={vi.fn()}
      />
    );
    expect(screen.getByTestId("section-tour-package-pricing")).toBeInTheDocument();

    rerender(
      <PricingSection
        packageType="AQUATHRILL"
        pricing={{ currency: "THB", basePrice: 15000, discountedPrice: null, taxRate: 7 }}
        packages={[]}
        onChangePricing={vi.fn()}
        onChangeAquaThrillConfig={vi.fn()}
      />
    );
    expect(screen.getByTestId("section-aquathrill-pricing")).toBeInTheDocument();

    rerender(
      <PricingSection
        packageType="SIREY_ELEPHANTS"
        pricing={{ currency: "THB", basePrice: 2000, discountedPrice: null, taxRate: 7 }}
        packages={[]}
        onChangePricing={vi.fn()}
        onChangeSireyConfig={vi.fn()}
      />
    );
    expect(screen.getByTestId("section-sirey-pricing")).toBeInTheDocument();
  });
});
