import { describe, it, expect } from "vitest";
import {
  resolveBookingPackageType,
  BOOKING_PACKAGE_TYPE_LABELS,
} from "./booking-package-type";

describe("resolveBookingPackageType — All 6 Package Types Matrix", () => {
  it("resolves all 6 package types from authoritative service.metadata.editorType", () => {
    expect(
      resolveBookingPackageType({ service: { metadata: { editorType: "TOUR_PACKAGE" } } })
    ).toBe("TOUR_PACKAGE");
    expect(
      resolveBookingPackageType({ service: { metadata: { editorType: "AQUATHRILL" } } })
    ).toBe("AQUATHRILL");
    expect(
      resolveBookingPackageType({ service: { metadata: { editorType: "JETSKI" } } })
    ).toBe("JETSKI");
    expect(
      resolveBookingPackageType({ service: { metadata: { editorType: "ATV" } } })
    ).toBe("ATV");
    expect(
      resolveBookingPackageType({ service: { metadata: { editorType: "BUGGY" } } })
    ).toBe("BUGGY");
    expect(
      resolveBookingPackageType({ service: { metadata: { editorType: "SIREY_ELEPHANTS" } } })
    ).toBe("SIREY_ELEPHANTS");
  });

  it("resolves ATV and Buggy from booking historical snapshots when editorType is absent", () => {
    expect(
      resolveBookingPackageType({ metadata: { atvPricingSnapshot: { atvQuantity: 1 } } })
    ).toBe("ATV");
    expect(
      resolveBookingPackageType({ metadata: { buggyPricingSnapshot: { buggyQuantity: 1 } } })
    ).toBe("BUGGY");
  });

  it("never misclassifies based on title text alone", () => {
    expect(
      resolveBookingPackageType({
        service: { name: "Jet Ski & ATV Combo Title Only", metadata: {} },
      })
    ).toBe("TOUR_PACKAGE");
  });

  it("provides human-readable labels for all 7 package types", () => {
    expect(Object.keys(BOOKING_PACKAGE_TYPE_LABELS)).toHaveLength(7);
    expect(BOOKING_PACKAGE_TYPE_LABELS.CATAMARAN).toBe("Catamaran Package");
  });
});
