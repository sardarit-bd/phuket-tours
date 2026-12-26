import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import TourDetailsPage from "./tour-details-client";
import type { Tour } from "@/features/tours/types/tour";
import { makeStore, type AppStore } from "@/store";

// ── Fixtures ──────────────────────────────────────────────────────────────
const mockTour: Tour = {
  id: "t1",
  slug: "t1",
  title: "Phi Phi Islands Tour",
  subtitle: "A premium island experience",
  description: "Explore the stunning Phi Phi Islands.",
  categoryId: "island-tours",
  categoryName: "Island Tours",
  images: [
    "https://img/1.jpg",
    "https://img/2.jpg",
    "https://img/3.jpg",
    "https://img/4.jpg",
    "https://img/5.jpg",
    "https://img/6.jpg",
  ],
  featuredImage: "https://img/cover.jpg",
  duration: "Full Day",
  durationCategory: "full-day",
  destination: "Phi Phi Islands",
  destinationCategory: "phi-phi-islands",
  tourType: "island-tours",
  groupSize: "20",
  providerName: "ABC Tours",
  price: {
    amount: 99,
    currency: "USD",
    originalAmount: 120,
    discountPercentage: 18,
    hasPrice: true,
  },
  highlights: ["Snorkeling", "Longtail boat"],
  included: ["Hotel pickup", "Lunch"],
  excluded: ["Travel insurance"],
  itinerary: [
    { day: 1, time: "07:00", title: "Departure", description: "Pickup" },
  ],
  scheduleDetails: { isDaily: true, timeSlots: ["07:00"] },
};

let mockState: { data?: Tour; isLoading: boolean; isError: boolean };
const { useGetTourByIdQuery } = vi.hoisted(() => ({
  useGetTourByIdQuery: vi.fn(),
}));

vi.mock("@/features/tours/api/tours-api", () => ({
  useGetTourByIdQuery,
}));

vi.mock("next/image", () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("react");
  return {
    __esModule: true,
    default: (props: any) =>
      mod.createElement("img", {
        src: props.src,
        alt: props.alt,
        "data-testid": "page-img",
      }),
  };
});

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "t1" }),
  usePathname: () => "/tours/t1",
  useSearchParams: () => new URLSearchParams(),
}));

describe("TourDetailsPage", () => {
  const setMock = (override: Partial<typeof mockState>) => {
    mockState = { data: mockTour, isLoading: false, isError: false, ...override };
    useGetTourByIdQuery.mockImplementation(() => ({
      data: mockState.data,
      isLoading: mockState.isLoading,
      isError: mockState.isError,
      refetch: vi.fn(),
    }));
  };

  let store: AppStore;

  const renderWithStore = (ui: React.ReactElement) => {
    store = makeStore();
    return render(<Provider store={store}>{ui}</Provider>);
  };

  beforeEach(() => {
    setMock({});
  });

  it("renders the tour header, gallery, booking card, and tabs", () => {
    setMock({});
    renderWithStore(<TourDetailsPage />);

    // Header
    expect(screen.getByRole("heading", { name: /Phi Phi Islands Tour/i })).toBeInTheDocument();
    expect(screen.getByText("All tours")).toBeInTheDocument();

    // Booking card shows discounted price
    expect(screen.getByText("$99")).toBeInTheDocument();
    expect(screen.getByText(/per person/)).toBeInTheDocument();

    // Tabs present: Overview, Pickup Zones, Tour Itinerary
    expect(screen.getByRole("tab", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Pickup Zones" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Tour Itinerary" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Tour Details" })).toBeNull();

    // Clicking Pickup Zones displays departure & pickup schedule content
    fireEvent.click(screen.getByRole("tab", { name: "Pickup Zones" }));
    expect(screen.getByText(/Availability & departure schedule/i)).toBeInTheDocument();

    // Clicking Tour Itinerary displays itinerary content
    fireEvent.click(screen.getByRole("tab", { name: "Tour Itinerary" }));
    expect(screen.getByText("Departure")).toBeInTheDocument();

    // Clicking Overview switches back cleanly
    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
    expect(screen.getByText("Explore the stunning Phi Phi Islands.")).toBeInTheDocument();
  });

  it("shows the starting price as a compact 'Contact for pricing' when no price", () => {
    setMock({
      data: {
        ...mockTour,
        price: { amount: 0, currency: "USD", hasPrice: false },
      },
    });
    renderWithStore(<TourDetailsPage />);
    expect(screen.getByText("Contact for pricing")).toBeInTheDocument();
  });

  it("renders the not-found state when the query errors", () => {
    setMock({ data: undefined, isError: true });
    renderWithStore(<TourDetailsPage />);
    expect(screen.getByText("Tour not found")).toBeInTheDocument();
  });

  it("shows the loading skeleton while the query is in flight", () => {
    setMock({ data: undefined, isLoading: true });
    const { container } = renderWithStore(<TourDetailsPage />);
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });
});
