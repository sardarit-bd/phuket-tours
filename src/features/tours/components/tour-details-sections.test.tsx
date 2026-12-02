import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourDetailsTabs, type TabId } from "./tour-details-tabs";
import { OverviewSection } from "./tour-overview-section";
import { IncludedExcludedSection } from "./tour-included-excluded-section";
import {
  TourDetailsTabsContent,
  TourItinerarySection,
} from "./tour-details-content";
import { Tour } from "../types/tour";

function makeTour(overrides: Partial<Tour> = {}): Tour {
  return {
    id: "t1",
    slug: "t1",
    title: "Test Tour",
    subtitle: "A great tour",
    description: "Full description here.",
    categoryId: "c",
    images: [],
    duration: "Full Day",
    durationCategory: "full-day",
    destination: "Phuket",
    destinationCategory: "phuket",
    tourType: "island-tours",
    price: { amount: 120, currency: "USD", hasPrice: true },
    ...overrides,
  };
}

describe("TourDetailsTabs", () => {
  it("renders all three tabs and highlights the active one", () => {
    render(<TourDetailsTabs activeTab="overview" onTabChange={() => {}} />);
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("tab", { name: "What's Included" })).toHaveAttribute(
      "aria-selected",
      "false"
    );
    expect(screen.getByRole("tab", { name: "Pickup Zones" })).toBeInTheDocument();
  });

  it("calls onTabChange with the correct tab id", () => {
    const onTabChange = vi.fn();
    const { unmount } = render(
      <TourDetailsTabs activeTab="overview" onTabChange={onTabChange} />
    );
    fireEvent.click(screen.getByRole("tab", { name: "Pickup Zones" }));
    expect(onTabChange).toHaveBeenCalledWith("details");
    unmount();
  });
});

describe("OverviewSection", () => {
  it("renders description, facts, and highlights", () => {
    const tour = makeTour({
      groupSize: "20",
      languages: ["English", "Thai"],
      providerName: "ABC Tours",
      location: { city: "Phuket", country: "Thailand", departurePoint: "Old Town" },
      highlights: ["Snorkeling", "Island hopping"],
    });
    render(<OverviewSection tour={tour} />);
    expect(screen.getByText("Full description here.")).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
    expect(screen.getByText("Old Town")).toBeInTheDocument();
    expect(screen.getByText("Snorkeling")).toBeInTheDocument();
  });

  it("hides empty sections (no facts / highlights / description)", () => {
    const tour = makeTour({ description: "" });
    render(<OverviewSection tour={tour} />);
    // No highlights section when empty
    expect(screen.queryByText("Tour highlights")).toBeNull();
  });
});

describe("IncludedExcludedSection", () => {
  it("renders included and excluded lists", () => {
    const tour = makeTour({
      included: ["Hotel pickup", "Lunch"],
      excluded: ["Travel insurance"],
    });
    render(<IncludedExcludedSection tour={tour} />);
    expect(screen.getByText("What's included")).toBeInTheDocument();
    expect(screen.getByText("Hotel pickup")).toBeInTheDocument();
    expect(screen.getByText("What's not included")).toBeInTheDocument();
    expect(screen.getByText("Travel insurance")).toBeInTheDocument();
  });

  it("shows a placeholder when no data exists", () => {
    const tour = makeTour({});
    render(<IncludedExcludedSection tour={tour} />);
    expect(screen.getByText(/will be shown here/i)).toBeInTheDocument();
  });
});

describe("TourDetailsTabsContent", () => {
  it("renders the itinerary timeline grouped by day", () => {
    const tour = makeTour({
      itinerary: [
        { day: 1, time: "07:00", title: "Departure", description: "Pickup" },
        { day: 1, time: "09:00", title: "Snorkeling", description: "Stop 1" },
        { day: 2, time: "10:00", title: "Lunch", description: "Food" },
      ],
    });
    render(<TourItinerarySection tour={tour} />);
    expect(screen.getByText("Day 1")).toBeInTheDocument();
    expect(screen.getByText("Day 2")).toBeInTheDocument();
    expect(screen.getByText("07:00")).toBeInTheDocument();
    expect(screen.getByText("Departure")).toBeInTheDocument();
  });

  it("renders the availability schedule rows", () => {
    const tour = makeTour({
      groupSize: "30",
      scheduleDetails: {
        isDaily: true,
        operatingHours: "07:00 - 16:00",
        timeSlots: ["07:00", "09:00"],
      },
    });
    render(<TourDetailsTabsContent tour={tour} />);
    expect(screen.getByText("Daily")).toBeInTheDocument();
    expect(screen.getByText("07:00 - 16:00")).toBeInTheDocument();
    expect(screen.getByText("Up to 30 guests")).toBeInTheDocument();
  });

  it("renders nothing when no schedule, pickup, or time slots exist", () => {
    const tour = makeTour({});
    const { container } = render(<TourDetailsTabsContent tour={tour} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders departure sessions with pier arrival deadlines", () => {
    const tour = makeTour({
      timeSlots: [
        { id: "ts1", name: "Morning Session", departureTime: "09:00", isActive: true, sortOrder: 0, capacity: 10 },
        { id: "ts2", name: "Afternoon Session", departureTime: "13:30", isActive: true, sortOrder: 1, capacity: 10 },
      ],
    });
    render(<TourDetailsTabsContent tour={tour} />);
    expect(screen.getByTestId("departure-sessions-section")).toBeInTheDocument();
    expect(screen.getByText("Morning Session")).toBeInTheDocument();
    expect(screen.getByText("Afternoon Session")).toBeInTheDocument();
    expect(screen.getByText("08:30 AM")).toBeInTheDocument();
    expect(screen.getByText("12:30 PM")).toBeInTheDocument();
  });

  it("renders free and paid pickup zones with transfer surcharge details", () => {
    const tour = makeTour({
      pickupZones: [
        {
          id: "z1",
          zoneName: "Patong Beach",
          morningPickupTime: "07:45",
          afternoonPickupTime: "12:30",
          surchargeAmount: 0,
          surchargeUnit: "PER_BOOKING",
          currency: "THB",
          isActive: true,
          sortOrder: 0,
        },
        {
          id: "z2",
          zoneName: "Maikhao, Nai Yang",
          morningPickupTime: "07:00",
          afternoonPickupTime: "12:00",
          surchargeAmount: 2000,
          surchargeUnit: "PER_VEHICLE",
          hasPrivateTransfer: true,
          privateTransferCharge: 2000,
          currency: "THB",
          isActive: true,
          sortOrder: 1,
        },
      ],
    });
    render(<TourDetailsTabsContent tour={tour} />);
    expect(screen.getByTestId("pickup-zones-section")).toBeInTheDocument();
    expect(screen.getByText("Patong Beach")).toBeInTheDocument();
    expect(screen.getByText("Maikhao, Nai Yang")).toBeInTheDocument();
    expect(screen.getByText(/THB 2,000 \/ Van/i)).toBeInTheDocument();
    expect(screen.getByText(/Private Car \/ Van Transfer Available/i)).toBeInTheDocument();
  });

  it("renders Speedboat Fleet & Charter Packages in OverviewSection when packages are present", () => {
    const tour = makeTour({
      pricingType: "PER_PACKAGE",
      packages: [
        {
          id: "p1",
          name: "12 Ft Speedboat Charter (60 Min)",
          boatSize: "12 Ft",
          durationMinutes: 60,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 3500,
          currency: "THB",
          isActive: true,
          sortOrder: 0,
        },
      ],
    });
    render(<OverviewSection tour={tour} />);
    expect(screen.getByTestId("speedboat-fleet-section")).toBeInTheDocument();
    expect(screen.getByText("12 Ft Speedboat Charter (60 Min)")).toBeInTheDocument();
    expect(screen.getByText("12 Ft")).toBeInTheDocument();
    expect(screen.getByText("1 Hour")).toBeInTheDocument();
    expect(screen.getByText("2 Passengers")).toBeInTheDocument();
    expect(screen.getByText("THB 3,500")).toBeInTheDocument();
  });

  it("renders Jet Ski model cards without repeated duration and shows weight only when configured", () => {
    const tour = makeTour({
      editorType: "JETSKI",
      duration: "4 Hours",
      pricingType: "PER_PACKAGE",
      packages: [
        {
          id: "js-1",
          name: "Yamaha 1100cc",
          durationMinutes: 240,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 5000,
          currency: "THB",
          isActive: true,
          sortOrder: 0,
        },
        {
          id: "js-2",
          name: "Yamaha 1800cc",
          durationMinutes: 240,
          minPax: 1,
          maxCapacity: 2,
          maxWeightKg: 200,
          sellingPrice: 6500,
          currency: "THB",
          isActive: true,
          sortOrder: 1,
        },
      ],
    });
    render(<OverviewSection tour={tour} />);

    // Package-level duration remains in Tour information
    expect(screen.getByText("4 Hours")).toBeInTheDocument();
    // Repeated duration inside model cards is removed
    expect(screen.queryByText(/240/)).toBeNull();
    // Weight shown only for Yamaha 1800cc (200 kg), hidden for Yamaha 1100cc
    expect(screen.getByTestId("fleet-package-weight-js-2")).toHaveTextContent("200 kg");
    expect(screen.queryByTestId("fleet-package-weight-js-1")).toBeNull();
  });

  it("formats pickup zone times consistently and omits missing private transfer prices", () => {
    const tour = makeTour({
      pickupZones: [
        {
          id: "z-free",
          zoneName: "Chalong Pier",
          morningPickupTime: "8:30 am",
          afternoonPickupTime: "13:00",
          surchargeAmount: 0,
          surchargeUnit: "PER_BOOKING",
          hasPrivateTransfer: true,
          privateTransferCharge: null,
          currency: "THB",
          isActive: true,
          sortOrder: 0,
        },
      ],
    });
    render(<TourDetailsTabsContent tour={tour} />);

    expect(screen.getByText("08:30 AM")).toBeInTheDocument();
    expect(screen.getByText("01:00 PM")).toBeInTheDocument();
    // Never invents a 1600 fallback when privateTransferCharge is null
    expect(screen.queryByTestId("pickup-private-transfer")).toBeNull();
  });
});
