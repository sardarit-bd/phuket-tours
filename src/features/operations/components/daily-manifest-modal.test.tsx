import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { DailyManifestModal } from "./daily-manifest-modal";
import type { OperationsScheduleGroup } from "../types/operations";

const mockGroups: OperationsScheduleGroup[] = [
  {
    travelDate: "2026-11-25",
    serviceId: "tour-1",
    serviceTitle: "Phi Phi Island Luxury Speedboat",
    departureTime: "08:30 AM",
    totalBookings: 2,
    totalAdults: 3,
    totalChildren: 1,
    totalInfants: 0,
    totalPassengers: 4,
    capacity: 25,
    remainingCapacity: 21,
    pickupLocations: ["Patong Merlin Hotel", "Kata Palm Resort"],
    bookings: [
      {
        id: "b-1",
        bookingRef: "BK-1001",
        customerName: "Alice Wonderland",
        customerPhone: "+66812345678",
        customerEmail: "alice@example.com",
        adults: 2,
        children: 0,
        infants: 0,
        totalGuests: 2,
        pickupLocation: "Patong Merlin Hotel",
        specialInstructions: "Vegetarian lunch required",
        status: "CONFIRMED",
        fulfillmentStatus: "NOT_STARTED",
        travelDate: "2026-11-25",
        departureTime: "08:30 AM",
      },
      {
        id: "b-2",
        bookingRef: "BK-1002",
        customerName: "Bob Builder",
        customerPhone: "+66898765432",
        customerEmail: "bob@example.com",
        adults: 1,
        children: 1,
        infants: 0,
        totalGuests: 2,
        pickupLocation: "Kata Palm Resort",
        specialInstructions: null,
        status: "CONFIRMED",
        fulfillmentStatus: "IN_PROGRESS",
        travelDate: "2026-11-25",
        departureTime: "08:30 AM",
      },
    ],
  },
];

describe("DailyManifestModal", () => {
  it("renders daily manifest details without retail pricing or payment numbers", () => {
    render(
      <DailyManifestModal
        isOpen={true}
        onClose={vi.fn()}
        date="2026-11-25"
        groups={mockGroups}
      />
    );

    // Verifies header & metadata
    expect(screen.getByText("PhuketTours Daily Manifest")).toBeInTheDocument();
    expect(screen.getByText("Phi Phi Island Luxury Speedboat")).toBeInTheDocument();
    expect(screen.getByText(/Departure: 08:30 AM/i)).toBeInTheDocument();

    // Verifies passenger and booking details
    expect(screen.getByText("BK-1001")).toBeInTheDocument();
    expect(screen.getByText("Alice Wonderland")).toBeInTheDocument();
    expect(screen.getByText("Patong Merlin Hotel")).toBeInTheDocument();
    expect(screen.getByText("Vegetarian lunch required")).toBeInTheDocument();

    expect(screen.getByText("BK-1002")).toBeInTheDocument();
    expect(screen.getByText("Bob Builder")).toBeInTheDocument();

    // Verifies financial details are strictly excluded
    expect(screen.queryByText(/THB/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/USD/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Price/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Discount/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Payment/i)).not.toBeInTheDocument();
  });

  it("triggers window.print when print button is clicked", () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    render(
      <DailyManifestModal
        isOpen={true}
        onClose={vi.fn()}
        date="2026-11-25"
        groups={mockGroups}
      />
    );

    const printButton = screen.getByRole("button", { name: /Print Manifest/i });
    fireEvent.click(printButton);

    expect(printSpy).toHaveBeenCalled();
    printSpy.mockRestore();
  });
});
