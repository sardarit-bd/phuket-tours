import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ToursCardGrid } from "./tours-card-grid";
import type { AdminServiceRecord } from "../../types/admin";

const makeTour = (
  overrides: Partial<AdminServiceRecord> & { id: string; name: string }
): AdminServiceRecord => ({
  description: "Tour description",
  type: "TOUR",
  status: "PUBLISHED",
  providerId: null,
  providerName: null,
  metadata: {},
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  ...overrides,
});

describe("ToursCardGrid data accuracy (Location, Provider, Availability)", () => {
  it("displays accurate locations without hardcoding Phuket", () => {
    const tours = [
      makeTour({
        id: "t-dest",
        name: "Similan Speedboat",
        metadata: { destination: "Similan Islands" },
      }),
      makeTour({
        id: "t-city",
        name: "Krabi 4 Islands",
        metadata: { location: { city: "Krabi" } },
      }),
      makeTour({
        id: "t-none",
        name: "Unconfigured Location Tour",
        metadata: {},
      }),
    ];

    render(
      <ToursCardGrid
        tours={tours}
        selectedIds={[]}
        onToggleSelect={vi.fn()}
        onViewDetails={vi.fn()}
        onStatusChange={vi.fn()}
        isUpdatingStatusId={null}
      />
    );

    expect(screen.getByTestId("tour-card-location-t-dest")).toHaveTextContent(
      "Similan Islands"
    );
    expect(screen.getByTestId("tour-card-location-t-city")).toHaveTextContent(
      "Krabi"
    );
    expect(
      screen.queryByTestId("tour-card-location-t-none")
    ).not.toBeInTheDocument();
  });

  it("resolves provider from providerName, nested provider, or metadata.operator, and hides row when missing", () => {
    const tours = [
      makeTour({
        id: "p-direct",
        name: "Direct Provider Tour",
        providerName: "Andaman Sea Tours",
      }),
      makeTour({
        id: "p-operator",
        name: "Jet Ski Tour",
        metadata: { operator: "Phuket Jet Ski Club" },
      }),
      makeTour({
        id: "p-none",
        name: "Unassigned Tour",
      }),
    ];

    render(
      <ToursCardGrid
        tours={tours}
        selectedIds={[]}
        onToggleSelect={vi.fn()}
        onViewDetails={vi.fn()}
        onStatusChange={vi.fn()}
        isUpdatingStatusId={null}
      />
    );

    expect(screen.getByTestId("tour-card-provider-p-direct")).toHaveTextContent(
      "Andaman Sea Tours"
    );
    expect(
      screen.getByTestId("tour-card-provider-p-operator")
    ).toHaveTextContent("Phuket Jet Ski Club");
    expect(
      screen.queryByTestId("tour-card-provider-p-none")
    ).not.toBeInTheDocument();
  });

  it("distinguishes available dates, recurring daily schedule, fully booked, and unconfigured availability", () => {
    const tours = [
      makeTour({
        id: "a-dates",
        name: "Dated Tour",
        availabilitySummary: {
          availableDateCount: 10,
          unavailableDateCount: 0,
          totalCapacity: 100,
          bookedCount: 12,
        },
      }),
      makeTour({
        id: "a-daily",
        name: "Daily Schedule Tour",
        availabilitySummary: null,
        metadata: { scheduleDetails: { isDaily: true, daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } },
      }),
      makeTour({
        id: "a-full",
        name: "Fully Booked Tour",
        availabilitySummary: {
          availableDateCount: 2,
          unavailableDateCount: 0,
          totalCapacity: 20,
          bookedCount: 20,
        },
      }),
      makeTour({
        id: "a-unconf",
        name: "Unconfigured Tour",
        availabilitySummary: null,
        metadata: {},
      }),
    ];

    render(
      <ToursCardGrid
        tours={tours}
        selectedIds={[]}
        onToggleSelect={vi.fn()}
        onViewDetails={vi.fn()}
        onStatusChange={vi.fn()}
        isUpdatingStatusId={null}
      />
    );

    expect(
      screen.getByTestId("tour-card-availability-a-dates")
    ).toHaveTextContent("10 available dates");
    expect(
      screen.getByTestId("tour-card-availability-a-daily")
    ).toHaveTextContent("Available daily");
    expect(
      screen.getByTestId("tour-card-availability-a-full")
    ).toHaveTextContent("Fully booked");
    expect(
      screen.queryByTestId("tour-card-availability-a-unconf")
    ).not.toBeInTheDocument();
  });

  it("maps CATAMARAN and SIREY_ELEPHANTS package-specific builder fields accurately", () => {
    const tours = [
      makeTour({
        id: "cat-1",
        name: "Luxury Catamaran Charter",
        metadata: {
          builderPackageType: "CATAMARAN",
          catamaranConfig: {
            departurePier: "Chalong Pier, Phuket",
            destinations: [
              { id: "d1", name: "Racha Island", isActive: true },
              { id: "d2", name: "Coral Island", isActive: true },
            ],
            seasonPeriods: [
              {
                id: "s1",
                name: "High Season",
                seasonType: "STANDARD",
                startDate: "2026-11-01",
                endDate: "2027-04-30",
                isAvailable: true,
              },
            ],
            programs: [],
          },
        },
      }),
      makeTour({
        id: "sirey-1",
        name: "Sirey Elephant Feed & Care",
        metadata: {
          builderPackageType: "SIREY_ELEPHANTS",
          sireyPrograms: [
            {
              id: "p1",
              name: "Morning Care",
              duration: "2 Hours",
              availability: "Daily 09:00 - 17:00",
              activities: ["Feed"],
              adultSellingPrice: 1500,
              childSellingPrice: 1000,
            },
          ],
        },
      }),
    ];

    render(
      <ToursCardGrid
        tours={tours}
        selectedIds={[]}
        onToggleSelect={vi.fn()}
        onViewDetails={vi.fn()}
        onStatusChange={vi.fn()}
        isUpdatingStatusId={null}
      />
    );

    expect(screen.getByTestId("tour-card-location-cat-1")).toHaveTextContent(
      "Racha Island, Coral Island"
    );
    expect(
      screen.getByTestId("tour-card-availability-cat-1")
    ).toHaveTextContent("Available (1 season)");
    expect(
      screen.getByTestId("tour-card-availability-sirey-1")
    ).toHaveTextContent("Daily 09:00 - 17:00");
  });
});
