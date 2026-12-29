import { describe, it, expect } from "vitest";
import { resolveAdminTourNetCostSummary } from "./tour-net-cost";

const makeTour = (overrides: Record<string, any> = {}): any => ({
  id: "tour-1",
  name: "Test Tour",
  pricingSummary: {
    currency: "THB",
    basePrice: 69000,
    discountedPrice: null,
    netPrice: 5000,
    netPriceChild: 4000,
    taxRate: 0,
  },
  metadata: {
    tourPackagePricing: {
      adultPrice: 69000,
      childPrice: 0,
    },
  },
  ...overrides,
});

describe("resolveAdminTourNetCostSummary — Child Net Cost eligibility", () => {
  it("Scenario A: hides stale netPriceChild when Child Selling Price is 0", () => {
    const summary = resolveAdminTourNetCostSummary(makeTour());
    expect(summary.hasNetCost).toBe(true);
    expect(summary.items).toHaveLength(1);
    expect(summary.items[0].netCost).toBe(5000);
    expect(summary.items[0].childNetCost).toBeNull();
    expect(summary.items[0].extraNote).toBeUndefined();
    expect(summary.items[0].grossProfit).toBe(64000);
  });

  it("Scenario B: shows both Adult and Child Net Cost when Child Selling Price > 0", () => {
    const summary = resolveAdminTourNetCostSummary(
      makeTour({
        pricingSummary: {
          currency: "THB",
          basePrice: 5700,
          discountedPrice: null,
          netPrice: 5000,
          netPriceChild: 4000,
          taxRate: 0,
        },
        metadata: {
          tourPackagePricing: {
            adultPrice: 5700,
            childPrice: 4700,
          },
        },
      })
    );
    expect(summary.hasNetCost).toBe(true);
    expect(summary.items[0].netCost).toBe(5000);
    expect(summary.items[0].childNetCost).toBe(4000);
    expect(summary.items[0].grossProfit).toBe(700);
  });

  it("Scenario C: toggling childPrice between positive and 0 hides/restores Child Net Cost consistently", () => {
    const enabled = resolveAdminTourNetCostSummary(
      makeTour({ metadata: { tourPackagePricing: { adultPrice: 5700, childPrice: 4700 } } })
    );
    expect(enabled.items[0].childNetCost).toBe(4000);

    const disabled = resolveAdminTourNetCostSummary(
      makeTour({ metadata: { tourPackagePricing: { adultPrice: 5700, childPrice: 0 } } })
    );
    expect(disabled.items[0].childNetCost).toBeNull();

    const reEnabled = resolveAdminTourNetCostSummary(
      makeTour({ metadata: { tourPackagePricing: { adultPrice: 5700, childPrice: 4700 } } })
    );
    expect(reEnabled.items[0].childNetCost).toBe(4000);
  });
});
