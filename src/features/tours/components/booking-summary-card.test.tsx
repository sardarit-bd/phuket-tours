import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { BookingSummaryCard } from "./booking-summary-card";
import { Tour } from "../types/tour";
import { makeStore, type AppStore } from "@/store";
import { setCredentials } from "@/features/auth/slices/auth-slice";

// Mock next/image
vi.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) =>
    React.createElement("img", {
      src: props.src,
      alt: props.alt,
      "data-testid": "card-img",
    }),
}));

const mockReferralState = {
  isValidReferral: false,
  referralCode: undefined as string | undefined,
  isValidating: false,
};

vi.mock("@/features/affiliate/hooks/use-affiliate-referral", () => ({
  useAffiliateReferral: () => mockReferralState,
}));

function makeTour(overrides: Partial<Tour> = {}): Tour {
  return {
    id: "t1",
    slug: "t1",
    title: "Test Tour",
    description: "desc",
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

function renderWithStore(ui: React.ReactElement, initialStore?: AppStore) {
  const store = initialStore || makeStore();
  return {
    ...render(<Provider store={store}>{ui}</Provider>),
    store,
  };
}

describe("BookingSummaryCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockReferralState.isValidReferral = false;
    mockReferralState.referralCode = undefined;
    mockReferralState.isValidating = false;
  });

  it("displays the starting (adult base) price and per-person label", () => {
    renderWithStore(<BookingSummaryCard tour={makeTour()} />);
    expect(screen.getByText("$120")).toBeInTheDocument();
    expect(screen.getByText("per person")).toBeInTheDocument();
  });

  it("shows struck-through original price and discount savings when discounted", () => {
    const tour = makeTour({
      price: { amount: 90, originalAmount: 120, currency: "USD", hasPrice: true },
    });
    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.getByText("$120")).toBeInTheDocument();
    expect(screen.getByText("$90")).toBeInTheDocument();
    expect(screen.getByText(/Save/i)).toBeInTheDocument();
  });

  it("renders 'Free' for an explicit zero price", () => {
    const tour = makeTour({ price: { amount: 0, currency: "USD", hasPrice: true } });
    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.queryByText("Contact for pricing")).toBeNull();
  });

  it("shows a subtle 'Contact for pricing' note when no valid price exists", () => {
    const tour = makeTour({ price: { amount: 0, currency: "USD", hasPrice: false } });
    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.getByText("Contact for pricing")).toBeInTheDocument();
  });

  it("does not treat a zero as missing when hasPrice is true (free is valid)", () => {
    const tour = makeTour({ price: { amount: 0, currency: "THB", hasPrice: true } });
    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.getByText("Free")).toBeInTheDocument();
  });

  it("links the Book Now CTA to sign-in with checkout redirect when unauthenticated and no referral", () => {
    renderWithStore(<BookingSummaryCard tour={makeTour()} />);
    const cta = screen.getByRole("link", { name: /book now/i });
    expect(cta).toHaveAttribute(
      "href",
      `/sign-in?redirect=${encodeURIComponent("/checkout?tourId=t1")}`
    );
  });

  it("links the Book Now CTA directly to checkout with referral code when visitor has valid affiliate referral", () => {
    mockReferralState.isValidReferral = true;
    mockReferralState.referralCode = "AFFB5XAWS";

    renderWithStore(<BookingSummaryCard tour={makeTour()} />);
    const cta = screen.getByRole("link", { name: /book now/i });
    expect(cta).toHaveAttribute(
      "href",
      "/checkout?tourId=t1&ref=AFFB5XAWS"
    );
    expect(cta).not.toHaveAttribute("href", expect.stringContaining("/sign-in"));
  });

  it("links the Book Now CTA directly to checkout (not dashboard) when authenticated", () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        id: "u1",
        email: "guest@example.com",
        name: "Guest User",
        role: "customer",
      })
    );

    renderWithStore(<BookingSummaryCard tour={makeTour()} />, store);
    const cta = screen.getByRole("link", { name: /book now/i });
    expect(cta).toHaveAttribute("href", "/checkout?tourId=t1");
    expect(cta).not.toHaveAttribute("href", expect.stringContaining("/dashboard"));
    expect(cta).not.toHaveAttribute("href", expect.stringContaining("/sign-in"));
  });

  it("renders package pricing tiers with 'Free of charge' for zero-valued tiers", () => {
    const tour = makeTour({
      pricingTiers: [
        { tierName: "Adult", price: 120 },
        { tierName: "Child (4-11)", price: 80 },
        { tierName: "Infant (0-3)", price: 0 },
      ],
    });
    renderWithStore(<BookingSummaryCard tour={tour} />);

    expect(screen.getByText("Adult")).toBeInTheDocument();
    expect(screen.getAllByText("$120").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Child (4-11)")).toBeInTheDocument();
    expect(screen.getByText("$80")).toBeInTheDocument();
    expect(screen.getByText("Infant (0-3)")).toBeInTheDocument();
    expect(screen.getByText("Free of charge")).toBeInTheDocument();
  });

  it("omits the package pricing block when no tiers exist", () => {
    const tour = makeTour({ pricingTiers: [] });
    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.queryByText("Package Pricing")).toBeNull();
  });

  it("shows 'Up to N guests' when groupSize is set", () => {
    const tour = makeTour({ groupSize: "12" });
    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.getByText(/Up to 12 guests/i)).toBeInTheDocument();
  });

  it("renders 'per boat / charter' and available boat tiers when pricingType is PER_PACKAGE", () => {
    const tour = makeTour({
      pricingType: "PER_PACKAGE",
      packages: [
        { id: "p1", name: "Speedboat 35ft", sellingPrice: 25000, durationMinutes: 480, maxCapacity: 15, minPax: 1, currency: "USD", isActive: true, sortOrder: 0 },
        { id: "p2", name: "Catamaran 45ft", sellingPrice: 45000, durationMinutes: 480, maxCapacity: 30, minPax: 1, currency: "USD", isActive: true, sortOrder: 1 },
      ],
    });
    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.getByText("per boat / charter")).toBeInTheDocument();
    expect(screen.getByText("Available boat tiers")).toBeInTheDocument();
    expect(screen.getByText("Speedboat 35ft")).toBeInTheDocument();
    expect(screen.getByText("Catamaran 45ft")).toBeInTheDocument();
  });

  it("omits redundant duration from Jet Ski pricing summary card and Jet Ski option rows while keeping price, label, and CTA", () => {
    const tour = makeTour({
      editorType: "JETSKI",
      duration: "4 Hours",
      pricingType: "PER_PACKAGE",
      price: { amount: 5000, currency: "THB", hasPrice: true },
      scheduleDetails: { isDaily: true },
      packages: [
        { id: "js1", name: "Yamaha 1100cc", sellingPrice: 5000, durationMinutes: 240, maxCapacity: 2, minPax: 1, currency: "THB", isActive: true, sortOrder: 0 },
        { id: "js2", name: "Yamaha 1800cc", sellingPrice: 6500, durationMinutes: 240, maxCapacity: 2, maxWeightKg: 200, minPax: 1, currency: "THB", isActive: true, sortOrder: 1 },
      ],
    });

    renderWithStore(<BookingSummaryCard tour={tour} />);
    expect(screen.getAllByText("THB 5,000").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("per Jet Ski")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /book now/i })).toBeInTheDocument();
    expect(screen.getByText("Available daily")).toBeInTheDocument();

    // Redundant duration must NOT appear in the pricing summary card or model rows
    expect(screen.queryByTestId("booking-summary-duration")).toBeNull();
    expect(screen.queryByText(/4 Hours/)).toBeNull();
    expect(screen.queryByText(/240/)).toBeNull();
    expect(screen.getByText(/Max 200 kg/)).toBeInTheDocument();
  });

  it("hides duplicate top price block and static duration for ATV tours, renders interactive duration options, and passes selected durationOptionId in Book Now href", () => {
    const tour = makeTour({
      id: "d70efa24-6ac8-4078-b5bd-828aff43248a",
      title: "ATV",
      editorType: "ATV",
      duration: "1 Hour",
      pricingType: "PER_PACKAGE",
      price: { amount: 1200, currency: "THB", hasPrice: true },
      metadata: {
        editorType: "ATV",
        atvPricingConfig: {
          atvCharterPrice: 1800,
          adultPrice: 1300,
          childPrice: 1100,
          durationOptions: [
            { id: "atv-duration-30m", durationValue: 30, durationUnit: "MINUTES", label: "30 Minutes", driverPrice: 1200, passengerPrice: 900, routeDescription: "Sea View + Jungle", isActive: true },
            { id: "atv-duration-60m", durationValue: 60, durationUnit: "MINUTES", label: "60 Minutes", driverPrice: 1800, passengerPrice: 1300, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
            { id: "atv-duration-90m", durationValue: 1.5, durationUnit: "HOURS", label: "1.5 Hours", driverPrice: 2200, passengerPrice: 1600, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
            { id: "atv-duration-120m", durationValue: 2, durationUnit: "HOURS", label: "2 Hours", driverPrice: 2500, passengerPrice: 2200, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
          ],
        },
      },
    });

    renderWithStore(<BookingSummaryCard tour={tour} />);

    // No duplicate top price block or static 1 Hour duration label
    expect(screen.queryByTestId("booking-summary-price-block")).toBeNull();
    expect(screen.queryByTestId("booking-summary-duration")).toBeNull();
    expect(screen.queryByText(/per ATV/i)).toBeNull();
    expect(screen.queryByText(/Passenger from/i)).toBeNull();

    // All 4 options visible and first option selected by default
    expect(screen.getByTestId("atv-summary-option-atv-duration-30m")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("atv-summary-option-atv-duration-60m")).toBeInTheDocument();
    expect(screen.getByTestId("atv-summary-option-atv-duration-90m")).toBeInTheDocument();
    expect(screen.getByTestId("atv-summary-option-atv-duration-120m")).toBeInTheDocument();

    const bookNow = screen.getByTestId("booking-summary-book-now");
    expect(decodeURIComponent(bookNow.getAttribute("href") || "")).toContain("durationOptionId=atv-duration-30m");

    // Selecting 60 Minutes updates highlight and Book Now href
    fireEvent.click(screen.getByTestId("atv-summary-option-atv-duration-60m"));
    expect(screen.getByTestId("atv-summary-option-atv-duration-60m")).toHaveAttribute("aria-pressed", "true");
    expect(decodeURIComponent(bookNow.getAttribute("href") || "")).toContain("durationOptionId=atv-duration-60m");
  });

  it("renders options -> starting price -> Book Now -> availability in consistent order for Jet Ski and General Tour", () => {
    const jetskiTour = makeTour({
      editorType: "JETSKI",
      pricingType: "PER_PACKAGE",
      price: { amount: 5000, currency: "THB", hasPrice: true, perPersonLabel: "per Jet Ski" },
      scheduleDetails: { isDaily: true, daysOfWeek: [] },
      packages: [
        {
          id: "js-1",
          name: "Yamaha VX 1100",
          sellingPrice: 5000,
          currency: "THB",
          durationMinutes: 240,
          minPax: 1,
          maxCapacity: 2,
          sortOrder: 0,
          isActive: true,
        },
      ],
    });
    const { unmount } = renderWithStore(<BookingSummaryCard tour={jetskiTour} />);
    const optionsEl = screen.getByTestId("charter-packages-list");
    const priceEl = screen.getByTestId("booking-summary-price-block");
    const ctaEl = screen.getByTestId("booking-summary-book-now");
    const factsEl = screen.getByTestId("booking-summary-quick-facts");

    expect(Boolean(optionsEl.compareDocumentPosition(priceEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(priceEl.compareDocumentPosition(ctaEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(ctaEl.compareDocumentPosition(factsEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    unmount();

    const generalTour = makeTour({
      editorType: "TOUR_PACKAGE",
      pricingType: "PER_PERSON",
      price: { amount: 1800, currency: "THB", hasPrice: true, perPersonLabel: "per person" },
      scheduleDetails: { isDaily: true, daysOfWeek: [] },
      pricingTiers: [
        { tierName: "Adult", price: 1800 },
        { tierName: "Child", price: 1200 },
      ],
    });
    renderWithStore(<BookingSummaryCard tour={generalTour} />);
    const tiersEl = screen.getByTestId("tour-package-pricing-tiers");
    const gtPriceEl = screen.getByTestId("booking-summary-price-block");
    const gtCtaEl = screen.getByTestId("booking-summary-book-now");
    const gtFactsEl = screen.getByTestId("booking-summary-quick-facts");

    expect(Boolean(tiersEl.compareDocumentPosition(gtPriceEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(gtPriceEl.compareDocumentPosition(gtCtaEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(gtCtaEl.compareDocumentPosition(gtFactsEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  });
});
