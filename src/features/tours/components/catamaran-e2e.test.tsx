import * as React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  CatamaranConfigurator,
  buildDefaultCatamaranSelection,
} from "./catamaran-configurator";
import { CatamaranBookingDetails } from "@/features/bookings/components/booking-details/packages/CatamaranBookingDetails";
import { mapCatamaranBooking } from "@/features/staff/components/bookings/booking-editor/mappers";
import type { CatamaranConfig } from "@/features/admin/types/product-builder";

const sampleConfig: CatamaranConfig = {
  customerFacingPriceBasis: "RECOMMENDED",
  vatApplicable: true,
  programs: [
    {
      id: "prog-half",
      name: "Half Day Coral Island",
      durationLabel: "4 Hours",
      destinationIds: ["dest-coral"],
      departureSchedules: ["09:00 - 13:00", "14:00 - 18:00"],
      includedGuests: 8,
      maxGuests: 15,
      recommendedSellingPrice: 25000,
      netSellingPrice: 20000,
      additionalGuestPrice: 1500,
      peakRecommendedSellingPrice: 30000,
      peakAdditionalGuestPrice: 2000,
      isActive: true,
    },
    {
      id: "prog-full",
      name: "Full Day Phi Phi",
      durationLabel: "8 Hours",
      destinationIds: ["dest-phiphi"],
      departureSchedules: ["08:30 - 16:30"],
      includedGuests: 10,
      maxGuests: 20,
      recommendedSellingPrice: 45000,
      netSellingPrice: 38000,
      additionalGuestPrice: 2000,
      isActive: true,
    },
  ],
  destinations: [
    { id: "dest-coral", name: "Coral Island", additionalPrice: 0, isActive: true },
    { id: "dest-phiphi", name: "Phi Phi Islands", additionalPrice: 5000, isActive: true },
  ],
  seasonPeriods: [
    {
      id: "peak-winter",
      name: "Winter Peak",
      seasonType: "PEAK",
      startDate: "12-15",
      endDate: "01-15",
      isAvailable: true,
    },
  ],
  foodMenuOptions: [
    { id: "food-thai", name: "Thai Set Lunch", pricingMode: "INCLUDED", price: 0, isActive: true },
    { id: "food-bbq", name: "Seafood BBQ", pricingMode: "PER_GUEST", price: 800, isActive: true },
  ],
  optionalServices: [
    { id: "svc-photo", name: "Onboard Photographer", pricingMode: "PER_BOOKING", price: 4000, isActive: true },
  ],
  facilities: ["Air-conditioned saloon", "Snorkeling gear"],
  inclusions: ["Captain & Crew"],
  exclusions: ["National park fees"],
  termsAndConditions: ["Free cancellation 48h prior"],
};

function Harness() {
  const [val, setVal] = React.useState(() => ({
    ...buildDefaultCatamaranSelection(sampleConfig),
    travelDate: "2026-06-15",
  }));
  return (
    <CatamaranConfigurator
      config={sampleConfig}
      value={val}
      onChange={setVal}
      currency="THB"
      showDetailsLists
    />
  );
}

describe("CATAMARAN End-to-End UI & Mapper Integration", () => {
  it("renders programs, details lists, and updates live pricing on food & service selection", () => {
    render(<Harness />);

    expect(screen.getByTestId("catamaran-configurator")).toBeTruthy();
    expect(screen.getByText("Half Day Coral Island")).toBeTruthy();
    expect(screen.getByText("Air-conditioned saloon")).toBeTruthy();
    expect(screen.getByText("Captain & Crew")).toBeTruthy();
    expect(screen.getByText("National park fees")).toBeTruthy();
    expect(screen.getByText("Free cancellation 48h prior")).toBeTruthy();

    // Base price for 8 guests = THB 25,000
    expect(screen.getByTestId("catamaran-live-pricing").textContent).toContain("THB 25,000");

    // Select Seafood BBQ (8 * 800 = 6,400) -> 31,400
    fireEvent.click(screen.getByLabelText(/Seafood BBQ/i));
    expect(screen.getByTestId("catamaran-live-pricing").textContent).toContain("THB 31,400");

    // Select Onboard Photographer (+4,000) -> 35,400
    fireEvent.click(screen.getByLabelText(/Onboard Photographer/i));
    expect(screen.getByTestId("catamaran-live-pricing").textContent).toContain("THB 35,400");
  });

  it("synchronizes base (25,000) + extra cruising 1h (32,000) + 5h Marine AC (37,000) and removal back to 30,000 / 25,000", () => {
    const clientCfg: CatamaranConfig = {
      ...sampleConfig,
      programs: [
        {
          id: "catamaran-morning",
          name: "Morning",
          durationLabel: "4 Hours",
          includedGuests: 20,
          maxGuests: 50,
          recommendedSellingPrice: 25000,
          netSellingPrice: 20000,
          additionalGuestPrice: 1250,
          isActive: true,
        },
      ],
      optionalServices: [
        { id: "svc-extra-cruising", name: "Extra cruising (return by 8 PM)", pricingMode: "PER_HOUR", price: 7000, isActive: true },
        { id: "svc-marine-ac-5h", name: "Marine air-conditioning (5h)", pricingMode: "PER_BOOKING", price: 5000, isActive: true },
      ],
      foodMenuOptions: [],
    };
    const latestTotals: number[] = [];
    function SyncHarness() {
      const [val, setVal] = React.useState(() => ({
        ...buildDefaultCatamaranSelection(clientCfg),
        travelDate: "2026-06-15",
      }));
      return (
        <CatamaranConfigurator
          config={clientCfg}
          value={val}
          onChange={setVal}
          currency="THB"
          onPricingChange={(b) => {
            if (b) latestTotals.push(b.total);
          }}
        />
      );
    }

    render(<SyncHarness />);
    expect(latestTotals[latestTotals.length - 1]).toBe(25000);

    fireEvent.click(screen.getByLabelText(/Extra cruising/i));
    expect(latestTotals[latestTotals.length - 1]).toBe(32000);

    fireEvent.click(screen.getByLabelText(/Marine air-conditioning \(5h\)/i));
    expect(latestTotals[latestTotals.length - 1]).toBe(37000);

    fireEvent.click(screen.getByRole("checkbox", { name: /Extra cruising/i }));
    expect(latestTotals[latestTotals.length - 1]).toBe(30000);

    fireEvent.click(screen.getByLabelText(/Marine air-conditioning \(5h\)/i));
    expect(latestTotals[latestTotals.length - 1]).toBe(25000);
  });

  it("renders CatamaranBookingDetails from an immutable catamaranPricingSnapshot", () => {
    render(
      <CatamaranBookingDetails
        booking={{
          id: "bkg-cat-1",
          metadata: {
            catamaranPricingSnapshot: {
              packageType: "CATAMARAN",
              programName: "Half Day Coral Island",
              durationLabel: "4 Hours",
              destinationName: "Coral Island",
              departureSchedule: "09:00 - 13:00",
              seasonType: "PEAK",
              appliedBasePrice: 30000,
              includedGuests: 8,
              totalGuests: 10,
              extraGuests: 2,
              additionalGuestUnitPrice: 2000,
              additionalGuestTotal: 4000,
              subtotal: 34000,
              currency: "THB",
            },
          },
        }}
      />
    );

    const details = screen.getByTestId("catamaran-booking-details");
    expect(details.textContent).toContain("Half Day Coral Island");
    expect(details.textContent).toContain("Peak Season");
    expect(details.textContent).toContain("THB 34,000");
  });

  it("maps a historical Catamaran booking into CatamaranEditorState", () => {
    const state = mapCatamaranBooking({
      packageId: "prog-half",
      adults: 10,
      children: 0,
      infants: 0,
      metadata: {
        catamaranPricingSnapshot: {
          programId: "prog-half",
          destinationId: "dest-coral",
          departureSchedule: "09:00 - 13:00",
          totalGuests: 10,
        },
      },
    });
    expect(state).toEqual({
      type: "CATAMARAN",
      packageId: "prog-half",
      destinationId: "dest-coral",
      departureSchedule: "09:00 - 13:00",
      adults: 10,
      children: 0,
      infants: 0,
    });
  });
});
