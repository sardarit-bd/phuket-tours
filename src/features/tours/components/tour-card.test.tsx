import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourCard } from "./tour-card";
import { Tour } from "../types/tour";
import { mockTours } from "../data/tours-data";

describe("TourCard component", () => {
  // Use a curated tour with badge and reviews (Similan Islands Day Trip, ID 802)
  const curatedTour = mockTours.find((t) => t.id === "802") || mockTours[0];
  // Use a placeholder client tour without reviews or badges (Siam Niramit Show Silver, ID 792)
  const placeholderTour = mockTours.find((t) => t.id === "792") || mockTours[0];

  it("renders tour title, duration, destination, rating, review count, and price for curated tours", () => {
    render(<TourCard tour={curatedTour} />);

    expect(screen.getByText(curatedTour.title)).toBeInTheDocument();
    expect(screen.getByText(curatedTour.duration)).toBeInTheDocument();
    expect(screen.getByText(curatedTour.destination)).toBeInTheDocument();
    expect(screen.getByText("4.9")).toBeInTheDocument();
    expect(screen.getByText("(892 reviews)")).toBeInTheDocument();
    expect(screen.getByText("From")).toBeInTheDocument();
    // Price is formatted via formatPrice; for "$" currency (mock data)
    // the fallback renders "$ 120" — verify the amount is present
    expect(screen.getByText(/120/)).toBeInTheDocument();
    expect(screen.getByText(/from/i)).toBeInTheDocument();
  });

  it("renders the badge if present", () => {
    render(<TourCard tour={curatedTour} />);
    expect(screen.getByText("Bestseller")).toBeInTheDocument();
  });

  it("renders the View Tour CTA with correct link", () => {
    render(<TourCard tour={curatedTour} />);
    const link = screen.getByRole("link", {
      name: new RegExp(`view tour details for ${curatedTour.title}`, "i"),
    });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", `/tours/${curatedTour.id}`);
  });

  it("calls onToggleFavorite when the favorite heart button is clicked", () => {
    const handleToggle = vi.fn();
    render(
      <TourCard
        tour={curatedTour}
        isFavorite={false}
        onToggleFavorite={handleToggle}
      />
    );

    const favoriteButton = screen.getByRole("button", {
      name: new RegExp(`add ${curatedTour.title} to favorites`, "i"),
    });
    fireEvent.click(favoriteButton);

    expect(handleToggle).toHaveBeenCalledWith(curatedTour.id);
  });

  it("does not render unverified review stars for placeholder client tours", () => {
    render(<TourCard tour={placeholderTour} />);

    expect(screen.getByText(placeholderTour.title)).toBeInTheDocument();
    // Reviews are undefined for placeholder tours to avoid presenting invented data
    expect(screen.queryByText(/reviews\)/i)).not.toBeInTheDocument();
  });

  it("displays 'Price unavailable' in a compact style when hasPrice is false", () => {
    const tourNoPrice: Tour = {
      ...curatedTour,
      price: { amount: 0, currency: "USD", hasPrice: false },
    };
    render(<TourCard tour={tourNoPrice} />);

    // "Price unavailable" text is present
    expect(screen.getByText("Price unavailable")).toBeInTheDocument();
    // It should use a smaller font than the regular price display
    const priceEl = screen.getByText("Price unavailable");
    expect(priceEl).toHaveClass("text-sm");
    expect(priceEl).toHaveClass("font-semibold");
    expect(priceEl).toHaveClass("text-[#8A9A9C]");
  });

  it("does not display 'Price unavailable' for valid-priced tours", () => {
    render(<TourCard tour={curatedTour} />);
    // curatedTour has a valid price (120) — "Price unavailable" should not appear
    expect(screen.queryByText("Price unavailable")).not.toBeInTheDocument();
  });

  it("displays 'Free' for zero-amount tours with hasPrice true", () => {
    const freeTour: Tour = {
      ...curatedTour,
      price: { amount: 0, currency: "USD", hasPrice: true },
    };
    render(<TourCard tour={freeTour} />);
    expect(screen.getByText("Free")).toBeInTheDocument();
  });

  it("renders full unwrapped destination, multi-line title, and vertically stacked discounted price", () => {
    const discountedTour: Tour = {
      ...curatedTour,
      title: "Phi Phi Islands & Maya Bay Premium Full-Day Speedboat Adventure",
      destination: "Phi Phi Islands & Krabi",
      price: {
        amount: 9000,
        originalAmount: 10000,
        currency: "THB",
        hasPrice: true,
      },
    };
    render(<TourCard tour={discountedTour} />);

    const destinationEl = screen.getByText("Phi Phi Islands & Krabi");
    expect(destinationEl).not.toHaveClass("truncate");

    const titleHeading = screen.getByRole("heading", { level: 3 });
    expect(titleHeading).not.toHaveClass("line-clamp-1");
    expect(titleHeading).toHaveTextContent(discountedTour.title);

    const priceStack = screen.getByTestId("tour-card-price-stack");
    expect(priceStack).toHaveClass("flex-col");
    expect(screen.getByText(/10,000/)).toHaveClass("line-through");
    expect(screen.getByText(/9,000/)).toHaveClass("font-bold");
  });

  it("displays explicit duration units distinguishing hours from days without converting existing values", () => {
    const hoursTour: Tour = {
      ...curatedTour,
      duration: "3-4",
      durationCategory: "half-day",
    };
    const { rerender } = render(<TourCard tour={hoursTour} />);
    expect(screen.getByText("3–4 Hours")).toBeInTheDocument();

    const daysTour: Tour = {
      ...curatedTour,
      duration: "3-4",
      durationCategory: "multi-day",
    };
    rerender(<TourCard tour={daysTour} />);
    expect(screen.getByText("3–4 Days")).toBeInTheDocument();

    const explicitTour: Tour = {
      ...curatedTour,
      duration: "45 Mins – 2.5 Hours",
      durationCategory: "half-day",
    };
    rerender(<TourCard tour={explicitTour} />);
    expect(screen.getByText("45 Mins – 2.5 Hours")).toBeInTheDocument();
  });

  describe("Jet Ski & package-specific pricing cards", () => {
    const baseJetskiTour: Tour = {
      ...curatedTour,
      id: "jetski-1",
      title: "7 Islands Jet Ski Tour Phuket",
      editorType: "JETSKI",
      pricingType: "PER_PACKAGE",
      price: { amount: 9999, currency: "THB", hasPrice: true },
      metadata: { editorType: "JETSKI" },
      packages: [
        {
          id: "m1",
          name: "Yamaha 1100",
          durationMinutes: 180,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 5000,
          currency: "THB",
          isActive: true,
          sortOrder: 0,
        },
        {
          id: "m2",
          name: "Yamaha 1800cc",
          durationMinutes: 180,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 6000,
          currency: "THB",
          isActive: true,
          sortOrder: 1,
        },
        {
          id: "m3",
          name: "Seadoo GTX 1650",
          durationMinutes: 180,
          minPax: 1,
          maxCapacity: 2,
          sellingPrice: 7000,
          currency: "THB",
          isActive: true,
          sortOrder: 2,
        },
      ],
    };

    it("displays minimum active model price, Per Jet Ski, rider capacity, and active option count for Jet Ski cards", () => {
      render(<TourCard tour={baseJetskiTour} />);

      expect(screen.getByText("From")).toBeInTheDocument();
      expect(screen.getByText(/THB\s*5,000/)).toBeInTheDocument();
      expect(screen.getByTestId("tour-card-jetski-unit-meta")).toHaveTextContent(
        "Per Jet Ski · Up to 2 Riders"
      );
      expect(screen.getByTestId("tour-card-jetski-options-badge")).toHaveTextContent(
        "3 Jet Ski options available"
      );
      // Never shows ATV metadata
      expect(screen.queryByTestId("tour-card-atv-driver-meta")).not.toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-atv-passenger-meta")).not.toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-atv-durations-badge")).not.toBeInTheDocument();
    });

    it("excludes inactive Jet Ski models and unrelated base prices from price, rider capacity, and option count", () => {
      const mixedTour: Tour = {
        ...baseJetskiTour,
        price: { amount: 1200, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "inactive-cheap",
            name: "Disabled Model",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 3,
            sellingPrice: 3000,
            currency: "THB",
            isActive: false,
            sortOrder: 0,
          },
          {
            id: "active-1",
            name: "Yamaha 1800cc",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 6000,
            currency: "THB",
            isActive: true,
            sortOrder: 1,
          },
          {
            id: "active-2",
            name: "Seadoo GTX",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 7500,
            currency: "THB",
            isActive: true,
            sortOrder: 2,
          },
        ],
      };

      render(<TourCard tour={mixedTour} />);

      expect(screen.getByText(/THB\s*6,000/)).toBeInTheDocument();
      expect(screen.queryByText(/3,000/)).not.toBeInTheDocument();
      expect(screen.queryByText(/1,200/)).not.toBeInTheDocument();
      expect(screen.getByTestId("tour-card-jetski-unit-meta")).toHaveTextContent(
        "Per Jet Ski · Up to 2 Riders"
      );
      expect(screen.getByTestId("tour-card-jetski-options-badge")).toHaveTextContent(
        "2 Jet Ski options available"
      );
    });

    it("uses singular grammar for 1 rider and 1 active model, and omits rider capacity when unavailable", () => {
      const singleRiderTour: Tour = {
        ...baseJetskiTour,
        packages: [
          {
            id: "solo",
            name: "Solo Jet Ski",
            durationMinutes: 60,
            minPax: 1,
            maxCapacity: 1,
            sellingPrice: 4500,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      };
      const { rerender } = render(<TourCard tour={singleRiderTour} />);
      expect(screen.getByText(/THB\s*4,500/)).toBeInTheDocument();
      expect(screen.getByTestId("tour-card-jetski-unit-meta")).toHaveTextContent(
        "Per Jet Ski · Up to 1 Rider"
      );
      expect(screen.getByTestId("tour-card-jetski-options-badge")).toHaveTextContent(
        "1 Jet Ski option available"
      );

      const noCapacityTour: Tour = {
        ...baseJetskiTour,
        packages: [
          {
            id: "nocap",
            name: "Standard Jet Ski",
            durationMinutes: 60,
            minPax: 1,
            maxCapacity: 0,
            sellingPrice: 5500,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      };
      rerender(<TourCard tour={noCapacityTour} />);
      expect(screen.getByTestId("tour-card-jetski-unit-meta")).toHaveTextContent("Per Jet Ski");
      expect(screen.getByTestId("tour-card-jetski-unit-meta").textContent).not.toContain("Rider");
    });

    it("shows 'Price unavailable' instead of misleading zero/Free when all Jet Ski models are inactive or zero-priced", () => {
      const unavailableJetski: Tour = {
        ...baseJetskiTour,
        price: { amount: 5000, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "inactive-1",
            name: "Inactive Model",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 5000,
            currency: "THB",
            isActive: false,
            sortOrder: 0,
          },
          {
            id: "zero-1",
            name: "Incomplete Model",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 0,
            currency: "THB",
            isActive: true,
            sortOrder: 1,
          },
        ],
      };

      render(<TourCard tour={unavailableJetski} />);

      expect(screen.getByText("Price unavailable")).toBeInTheDocument();
      expect(screen.queryByText("Free")).not.toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-jetski-unit-meta")).not.toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-jetski-options-badge")).not.toBeInTheDocument();
    });

    it("keeps ATV cards strictly ATV-specific and never leaks Jet Ski metadata onto ATV or other package cards", () => {
      const atvTour: Tour = {
        ...curatedTour,
        id: "atv-1",
        title: "Phuket Jungle ATV",
        editorType: "ATV",
        price: { amount: 1200, currency: "THB", hasPrice: true },
        metadata: {
          editorType: "ATV",
          atvPricingConfig: {
            durationOptions: [
              {
                id: "d-30",
                durationValue: 30,
                durationUnit: "MINUTES",
                label: "30 Minutes",
                driverPrice: 1200,
                passengerPrice: 900,
                isActive: true,
              },
              {
                id: "d-60",
                durationValue: 60,
                durationUnit: "MINUTES",
                label: "60 Minutes",
                driverPrice: 1800,
                passengerPrice: 1300,
                isActive: true,
              },
            ],
          },
        },
      };

      const { rerender } = render(<TourCard tour={atvTour} />);
      expect(screen.getByText(/THB\s*1,200/)).toBeInTheDocument();
      expect(screen.getByTestId("tour-card-atv-driver-meta")).toHaveTextContent(
        "Driver · 30 Minutes"
      );
      expect(screen.getByTestId("tour-card-atv-passenger-meta")).toHaveTextContent(
        /Passenger from THB\s*900/
      );
      expect(screen.getByTestId("tour-card-atv-durations-badge")).toHaveTextContent(
        "2 duration options available"
      );
      expect(screen.queryByTestId("tour-card-jetski-unit-meta")).not.toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-jetski-options-badge")).not.toBeInTheDocument();

      // Non-Jet Ski, non-ATV (e.g. Aquathrill) shows neither ATV nor Jet Ski card metadata
      const aquathrillTour: Tour = {
        ...curatedTour,
        id: "aq-1",
        title: "Private Speedboat Charter",
        editorType: "AQUATHRILL",
        pricingType: "PER_PACKAGE",
        price: { amount: 18000, currency: "THB", hasPrice: true },
        metadata: { editorType: "AQUATHRILL" },
        packages: baseJetskiTour.packages,
      };
      rerender(<TourCard tour={aquathrillTour} />);
      expect(screen.getByText(/THB\s*18,000/)).toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-jetski-unit-meta")).not.toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-jetski-options-badge")).not.toBeInTheDocument();
      expect(screen.queryByTestId("tour-card-atv-driver-meta")).not.toBeInTheDocument();
    });

    it("omits the separate clock icon and static duration label on ATV cards while keeping pricing and duration options indicator", () => {
      const atvTour: Tour = {
        ...curatedTour,
        id: "atv-no-clock",
        title: "Phuket ATV Adventure",
        duration: "1 Hour",
        durationCategory: "half-day",
        editorType: "ATV",
        price: { amount: 1200, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "legacy-atv-pkg",
            name: "ATV",
            durationMinutes: 60,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 1200,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
        metadata: {
          editorType: "ATV",
          atvPricingConfig: {
            durationOptions: [
              { id: "d-30", durationValue: 30, durationUnit: "MINUTES", label: "30 Minutes", driverPrice: 1200, passengerPrice: 900, isActive: true },
              { id: "d-60", durationValue: 60, durationUnit: "MINUTES", label: "60 Minutes", driverPrice: 1800, passengerPrice: 1300, isActive: true },
              { id: "d-90", durationValue: 1.5, durationUnit: "HOURS", label: "1.5 Hours", driverPrice: 2200, passengerPrice: 1600, isActive: true },
              { id: "d-120", durationValue: 2, durationUnit: "HOURS", label: "2 Hours", driverPrice: 2500, passengerPrice: 2200, isActive: true },
            ],
          },
        },
      };

      const { container } = render(<TourCard tour={atvTour} />);

      expect(screen.queryByText("1 Hour")).not.toBeInTheDocument();
      expect(screen.queryByText("30 Min – 2 Hours")).not.toBeInTheDocument();
      expect(container.querySelector(".lucide-clock")).not.toBeInTheDocument();
      expect(screen.getByText("Phuket ATV Adventure")).toBeInTheDocument();
      expect(screen.getByText(/THB\s*1,200/)).toBeInTheDocument();
      expect(screen.getByTestId("tour-card-atv-driver-meta")).toHaveTextContent("Driver · 30 Minutes");
      expect(screen.getByTestId("tour-card-atv-passenger-meta")).toHaveTextContent(/Passenger from THB\s*900/);
      expect(screen.getByTestId("tour-card-atv-durations-badge")).toHaveTextContent("4 duration options available");
    });

    it("displays authoritative Step 3 Buggy option pricing without 'Free' fallback or legacy passenger override", () => {
      const buggyTour: Tour = {
        ...curatedTour,
        id: "buggy-opt-card",
        title: "Phuket Jungle Buggy",
        duration: "",
        editorType: "BUGGY",
        price: { amount: 0, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "b-1",
            name: "Test",
            boatSize: "600cc",
            durationMinutes: 60,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 1500,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
          {
            id: "b-2",
            name: "2 Hour Adventure",
            boatSize: "600cc",
            durationMinutes: 120,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 2500,
            currency: "THB",
            isActive: true,
            sortOrder: 1,
          },
          {
            id: "b-3-inactive",
            name: "Inactive Option",
            durationMinutes: 30,
            minPax: 1,
            maxCapacity: 4,
            sellingPrice: 900,
            currency: "THB",
            isActive: false,
            sortOrder: 2,
          },
        ],
        metadata: {
          editorType: "BUGGY",
          buggyPricingConfig: {
            riderPrice: 1497,
            adultPassengerPrice: 300,
            childPassengerPrice: 0,
          },
        },
      };

      render(<TourCard tour={buggyTour} />);

      expect(screen.queryByText("Free")).not.toBeInTheDocument();
      expect(screen.getByText(/THB\s*1,500/)).toBeInTheDocument();
      expect(screen.queryByText(/900/)).not.toBeInTheDocument();
      expect(screen.queryByText(/1,497/)).not.toBeInTheDocument();
      expect(screen.getByText(/1 Hour/)).toBeInTheDocument();
      expect(screen.getByTestId("tour-card-buggy-unit-meta")).toHaveTextContent(
        "Per Buggy · Up to 2 Guests"
      );
      expect(screen.getByTestId("tour-card-buggy-options-badge")).toHaveTextContent(
        "2 Buggy options available"
      );
    });
  });
});
