import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BookingEditorRouter } from "./BookingEditorRouter";
import {
  mapAquaThrillBooking,
  mapAtvBooking,
  mapBuggyBooking,
  mapJetSkiBooking,
  mapSireyElephantsBooking,
  mapTourPackageBooking,
  resolveStrictBookingPackageType,
} from "./mappers";
import type { AtvDurationOptionItem, BookingPackageOption } from "./types";

const ATV_DURATIONS: AtvDurationOptionItem[] = [
  { id: "atv-duration-30m", durationValue: 30, durationUnit: "MINUTES", label: "30 Minutes", driverPrice: 1200, passengerPrice: 900, routeDescription: "Sea View + Jungle", isActive: true },
  { id: "atv-duration-60m", durationValue: 60, durationUnit: "MINUTES", label: "60 Minutes", driverPrice: 1800, passengerPrice: 1300, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
  { id: "atv-duration-90m", durationValue: 1.5, durationUnit: "HOURS", label: "1.5 Hours", driverPrice: 2200, passengerPrice: 1600, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
  { id: "atv-duration-120m", durationValue: 2, durationUnit: "HOURS", label: "2 Hours", driverPrice: 2500, passengerPrice: 2200, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
];

const SAMPLE_PACKAGES: BookingPackageOption[] = [
  { id: "pkg-1", name: "Option A", sellingPrice: 2500, maxCapacity: 4, isActive: true },
];

describe("BookingEditorRouter & 6 Package-Type Mappers", () => {
  it("resolves all 6 package types strictly and returns UNKNOWN for unsupported editorType", () => {
    expect(resolveStrictBookingPackageType({ service: { metadata: { editorType: "ATV" } } })).toBe("ATV");
    expect(resolveStrictBookingPackageType({ service: { metadata: { editorType: "JETSKI" } } })).toBe("JETSKI");
    expect(resolveStrictBookingPackageType({ service: { metadata: { editorType: "BUGGY" } } })).toBe("BUGGY");
    expect(resolveStrictBookingPackageType({ service: { metadata: { editorType: "AQUATHRILL" } } })).toBe("AQUATHRILL");
    expect(resolveStrictBookingPackageType({ service: { metadata: { editorType: "SIREY_ELEPHANTS" } } })).toBe("SIREY_ELEPHANTS");
    expect(resolveStrictBookingPackageType({ service: { metadata: { editorType: "TOUR_PACKAGE" } } })).toBe("TOUR_PACKAGE");
    expect(resolveStrictBookingPackageType({ service: { metadata: { editorType: "HELICOPTER_X" } } })).toBe("UNKNOWN");
  });

  it("renders ONLY AtvBookingEditor for ATV (no Jet Ski, no Children)", () => {
    const onChange = vi.fn();
    const state = mapAtvBooking({
      metadata: { atvPricingSnapshot: { durationOptionId: "atv-duration-60m", riderQuantity: 1, passengerQuantity: 1 } },
    });
    render(
      <BookingEditorRouter
        packageType="ATV"
        state={state}
        packages={SAMPLE_PACKAGES}
        atvDurationOptions={ATV_DURATIONS}
        currency="THB"
        onChange={onChange}
      />
    );

    expect(screen.getByTestId("atv-booking-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-editor")).not.toBeInTheDocument();
    expect(screen.queryByText(/Jet Ski Model/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId("amend-atv-children-count")).not.toBeInTheDocument();
    expect(screen.getByTestId("amend-atv-duration-preview")).toHaveTextContent("3,100");

    fireEvent.change(screen.getByTestId("amend-atv-duration-select"), {
      target: { value: "atv-duration-30m" },
    });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ type: "ATV", durationOptionId: "atv-duration-30m" }));
  });

  it("renders ONLY JetSkiBookingEditor for JETSKI (no ATV duration controls)", () => {
    const state = mapJetSkiBooking({ packageId: "pkg-1", packageQuantity: 2, adults: 3 });
    render(
      <BookingEditorRouter
        packageType="JETSKI"
        state={state}
        packages={SAMPLE_PACKAGES}
        atvDurationOptions={ATV_DURATIONS}
        currency="THB"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByTestId("jetski-booking-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("atv-booking-editor")).not.toBeInTheDocument();
  });

  it("renders ONLY BuggyBookingEditor for BUGGY (no ATV or Jet Ski controls)", () => {
    const state = mapBuggyBooking({ packageId: "pkg-1", metadata: { buggyPricingSnapshot: { buggyQuantity: 1, riderQuantity: 1, adultPassengerQuantity: 1, childPassengerQuantity: 0 } } });
    render(
      <BookingEditorRouter
        packageType="BUGGY"
        state={state}
        packages={SAMPLE_PACKAGES}
        atvDurationOptions={ATV_DURATIONS}
        currency="THB"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByTestId("buggy-booking-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("atv-booking-editor")).not.toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-editor")).not.toBeInTheDocument();
  });

  it("renders ONLY AquaThrillBookingEditor for AQUATHRILL", () => {
    const state = mapAquaThrillBooking({ packageId: "pkg-1", metadata: { aquaThrillSnapshot: { boatOptionId: "pkg-1", passengers: 4 } } });
    render(
      <BookingEditorRouter
        packageType="AQUATHRILL"
        state={state}
        packages={SAMPLE_PACKAGES}
        atvDurationOptions={[]}
        currency="THB"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByTestId("aquathrill-booking-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-editor")).not.toBeInTheDocument();
  });

  it("renders ONLY SireyElephantsBookingEditor for SIREY_ELEPHANTS", () => {
    const state = mapSireyElephantsBooking({ packageId: "pkg-1", metadata: { sireyElephantsSnapshot: { programId: "pkg-1", adultQuantity: 2, childQuantity: 1, infantQuantity: 0, photographySelected: true } } });
    render(
      <BookingEditorRouter
        packageType="SIREY_ELEPHANTS"
        state={state}
        packages={SAMPLE_PACKAGES}
        atvDurationOptions={[]}
        currency="THB"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByTestId("sirey-elephants-booking-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("atv-booking-editor")).not.toBeInTheDocument();
  });

  it("renders ONLY TourPackageBookingEditor for TOUR_PACKAGE", () => {
    const state = mapTourPackageBooking({ adults: 2, children: 1, infants: 0 });
    render(
      <BookingEditorRouter
        packageType="TOUR_PACKAGE"
        state={state}
        packages={[]}
        atvDurationOptions={[]}
        currency="THB"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByTestId("tour-package-booking-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-editor")).not.toBeInTheDocument();
  });

  it("renders explicit unsupported fallback for UNKNOWN or mismatched state (never leaks another editor)", () => {
    const jetskiState = mapJetSkiBooking({ packageId: "pkg-1", packageQuantity: 1, adults: 1 });
    render(
      <BookingEditorRouter
        packageType="UNKNOWN"
        state={jetskiState}
        packages={SAMPLE_PACKAGES}
        atvDurationOptions={ATV_DURATIONS}
        currency="THB"
        onChange={vi.fn()}
      />
    );
    expect(screen.getByTestId("unsupported-package-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-editor")).not.toBeInTheDocument();
    expect(screen.queryByTestId("atv-booking-editor")).not.toBeInTheDocument();
  });
});
