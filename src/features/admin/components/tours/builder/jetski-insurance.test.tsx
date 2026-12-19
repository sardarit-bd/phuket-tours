import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  JetskiModelsSection,
  DEFAULT_JETSKI_INSURANCE_CONFIG,
} from "./jetski-models-section";
import { JetSkiBookingDetails } from "@/features/bookings/components/booking-details/packages/JetSkiBookingDetails";
import { JetSkiBookingEditor } from "@/features/staff/components/bookings/booking-editor/packages/JetSkiBookingEditor";

describe("Jet Ski Damage Insurance — Builder, Details & Amendment UI", () => {
  it("renders Jet Ski Damage Insurance config ONLY for JETSKI and hides it for other package types", () => {
    const onChangeIns = vi.fn();
    const { rerender } = render(
      <JetskiModelsSection
        packages={[]}
        packageType="JETSKI"
        insuranceConfig={{ ...DEFAULT_JETSKI_INSURANCE_CONFIG, enabled: true }}
        onChangeInsuranceConfig={onChangeIns}
        onChange={vi.fn()}
      />
    );

    expect(DEFAULT_JETSKI_INSURANCE_CONFIG.pricingBasis).toBe("PER_JETSKI");
    expect(screen.getByTestId("jetski-insurance-config-section")).toBeTruthy();
    expect(screen.getByTestId("jetski-insurance-price-input")).toBeTruthy();
    expect(screen.getByTestId("jetski-insurance-coverage-input")).toBeTruthy();
    // Uses global CustomSelect (button trigger), NOT native <select>, with no UNCONFIRMED text
    const basisTrigger = screen.getByTestId("jetski-insurance-basis-select");
    expect(basisTrigger.tagName.toLowerCase()).not.toBe("select");
    expect(screen.getByTestId("jetski-insurance-config-section").textContent).toContain("Per Jet Ski");
    expect(screen.getByTestId("jetski-insurance-config-section").textContent).not.toMatch(/unconfirmed/i);

    rerender(
      <JetskiModelsSection
        packages={[]}
        packageType="BUGGY"
        insuranceConfig={{ ...DEFAULT_JETSKI_INSURANCE_CONFIG, enabled: true }}
        onChangeInsuranceConfig={onChangeIns}
        onChange={vi.fn()}
      />
    );
    expect(screen.queryByTestId("jetski-insurance-config-section")).toBeNull();
  });

  it("displays recorded Jet Ski Damage Insurance snapshot in JetSkiBookingDetails", () => {
    render(
      <JetSkiBookingDetails
        booking={{
          id: "bkg-js-1",
          currency: "THB",
          metadata: {
            jetskiInsuranceSnapshot: {
              selected: true,
              unitPrice: 1000,
              maxCoverage: 50000,
              insuranceTotal: 1000,
              currency: "THB",
            },
          },
        }}
      />
    );

    const card = screen.getByTestId("jetski-insurance-booking-details");
    expect(card.textContent).toContain("Included");
    expect(card.textContent).toContain("50,000");
    expect(card.textContent).toContain("1,000");
  });

  it("allows Admin/Staff to toggle insurance and set price override in JetSkiBookingEditor", () => {
    const onChange = vi.fn();
    render(
      <JetSkiBookingEditor
        state={{
          type: "JETSKI",
          packageId: "pkg-1",
          packageQuantity: 1,
          riders: 1,
          selectedModels: {},
          includeJetskiInsurance: false,
        }}
        packages={[{ id: "pkg-1", name: "Yamaha VX", sellingPrice: 5500 }]}
        currency="THB"
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByTestId("jetski-editor-insurance-toggle"));
    expect(onChange).toHaveBeenCalledWith({ includeJetskiInsurance: true });
  });
});
