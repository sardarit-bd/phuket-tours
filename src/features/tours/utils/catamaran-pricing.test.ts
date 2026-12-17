import { describe, it, expect } from "vitest";
import { resolveCanonicalTourType } from "./tour-type-resolver";
import {
  resolveBookingPackageType,
  BOOKING_PACKAGE_TYPE_LABELS,
} from "@/features/staff/utils/booking-package-type";
import {
  computeCatamaranLivePricing,
  getCatamaranStartingPrice,
} from "./catamaran-pricing";
import type { CatamaranConfig } from "@/features/admin/types/product-builder";

const testConfig: CatamaranConfig = {
  customerFacingPriceBasis: "RECOMMENDED",
  vatApplicable: true,
  programs: [
    {
      id: "prog-half",
      name: "Half Day Charter",
      durationLabel: "4 Hours",
      includedGuests: 8,
      maxGuests: 15,
      recommendedSellingPrice: 25000,
      netSellingPrice: 20000,
      additionalGuestPrice: 1500,
      peakRecommendedSellingPrice: 30000,
      peakNetSellingPrice: 24000,
      peakAdditionalGuestPrice: 2000,
      isActive: true,
    },
  ],
  destinations: [
    { id: "dest-phiphi", name: "Phi Phi Islands", additionalPrice: 5000, isActive: true },
  ],
  seasonPeriods: [
    {
      id: "peak-1",
      name: "Winter Peak",
      seasonType: "PEAK",
      startDate: "12-15",
      endDate: "01-15",
      isAvailable: true,
    },
  ],
  foodMenuOptions: [
    { id: "food-bbq", name: "Seafood BBQ", pricingMode: "PER_GUEST", price: 800, isActive: true },
  ],
  optionalServices: [
    { id: "svc-photo", name: "Photographer", pricingMode: "PER_BOOKING", price: 4000, isActive: true },
  ],
};

describe("CATAMARAN Frontend Integration & Live Pricing", () => {
  it("resolves CATAMARAN canonical tour type and booking package type", () => {
    expect(resolveCanonicalTourType({ editorType: "CATAMARAN" })).toBe("CATAMARAN");
    expect(
      resolveBookingPackageType({ service: { metadata: { editorType: "CATAMARAN" } } })
    ).toBe("CATAMARAN");
    expect(
      resolveBookingPackageType({
        metadata: { catamaranPricingSnapshot: { packageType: "CATAMARAN" } },
      })
    ).toBe("CATAMARAN");
    expect(BOOKING_PACKAGE_TYPE_LABELS.CATAMARAN).toBe("Catamaran Package");
  });

  it("derives starting price according to customerFacingPriceBasis", () => {
    expect(getCatamaranStartingPrice(testConfig)).toBe(25000);
    expect(
      getCatamaranStartingPrice({ ...testConfig, customerFacingPriceBasis: "NET" })
    ).toBe(20000);
  });

  it("matches backend Standard Season live pricing with extra guests, destination, food, services, and VAT", () => {
    const res = computeCatamaranLivePricing(testConfig, {
      programId: "prog-half",
      destinationId: "dest-phiphi",
      travelDate: "2026-06-15",
      guests: 10,
      foodMenuOptionIds: ["food-bbq"],
      optionalServiceSelections: [{ id: "svc-photo", quantity: 1 }],
      taxRate: 7,
    });

    // Base 25000 + Extra (2*1500=3000) + Dest 5000 + Food (10*800=8000) + Photo 4000 = 45000
    // VAT 7% = 3150 -> Total = 48150
    expect(res?.seasonType).toBe("STANDARD");
    expect(res?.subtotal).toBe(45000);
    expect(res?.taxAmount).toBe(3150);
    expect(res?.total).toBe(48150);
    expect(res?.exceedsMaxGuests).toBe(false);
  });

  it("applies Peak Season pricing and flags exceedsMaxGuests", () => {
    const res = computeCatamaranLivePricing(testConfig, {
      programId: "prog-half",
      travelDate: "2026-12-25",
      guests: 16,
    });
    expect(res?.seasonType).toBe("PEAK");
    expect(res?.appliedBasePrice).toBe(30000);
    expect(res?.exceedsMaxGuests).toBe(true);
  });
});
