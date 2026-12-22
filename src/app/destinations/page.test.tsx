import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import DestinationsPage from "./page";
import { StoreProvider } from "@/store/provider";
import { mainNav } from "@/config/navigation";
import type { PublicDestination } from "@/features/destinations/types/destination";

const mockPublishedDestinations: PublicDestination[] = [
  {
    id: "dest-1",
    name: "Phi Phi Islands",
    slug: "phi-phi-islands",
    description: "Turquoise lagoons, limestone cliffs, and vibrant coral reefs.",
    seoTitle: "Phi Phi Islands Tours",
    metaDescription: "Explore Phi Phi Islands tours",
    heroImage: "https://res.cloudinary.com/demo/image/upload/phi-phi.jpg",
    isPublished: true,
    tourIds: ["t1", "t2", "t3"],
    tourCount: 3,
    publishedTourCount: 3,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "dest-2",
    name: "James Bond Island",
    slug: "james-bond-island",
    description: "Iconic Phang Nga Bay sea caves and emerald waters.",
    seoTitle: "James Bond Island Tours",
    metaDescription: "Explore James Bond Island tours",
    heroImage: "https://res.cloudinary.com/demo/image/upload/james-bond.jpg",
    isPublished: true,
    tourIds: ["t4"],
    tourCount: 1,
    publishedTourCount: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "dest-3",
    name: "Similan Islands",
    slug: "similan-islands",
    description: "",
    seoTitle: "Similan Islands Tours",
    metaDescription: "Explore Similan Islands tours",
    heroImage: "",
    isPublished: true,
    tourIds: ["t5", "t6"],
    tourCount: 2,
    publishedTourCount: 2,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

const mockDraftDestination: PublicDestination = {
  id: "dest-draft",
  name: "Hidden Draft Cove",
  slug: "hidden-draft-cove",
  description: "Should never appear publicly.",
  seoTitle: "",
  metaDescription: "",
  heroImage: "",
  isPublished: false,
  tourIds: ["t9"],
  tourCount: 1,
  publishedTourCount: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

const mockRefetch = vi.fn();
const mockUseGetPublicDestinationsQuery = vi.fn();

vi.mock("@/features/destinations/api/destinations-api", () => ({
  useGetPublicDestinationsQuery: () => mockUseGetPublicDestinationsQuery(),
}));

describe("DestinationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseGetPublicDestinationsQuery.mockReturnValue({
      data: [...mockPublishedDestinations, mockDraftDestination],
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    });
  });

  it("renders all published destinations and hides draft/unpublished destinations", () => {
    render(
      <StoreProvider>
        <DestinationsPage />
      </StoreProvider>
    );

    expect(screen.getByText("Phi Phi Islands")).toBeInTheDocument();
    expect(screen.getByText("James Bond Island")).toBeInTheDocument();
    expect(screen.getByText("Similan Islands")).toBeInTheDocument();
    expect(screen.queryByText("Hidden Draft Cove")).not.toBeInTheDocument();

    // Descriptions & published tour counts
    expect(
      screen.getByText(
        "Turquoise lagoons, limestone cliffs, and vibrant coral reefs."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("3 Tours")).toBeInTheDocument();
    expect(screen.getByText("1 Tour")).toBeInTheDocument();
    expect(screen.getByText("2 Tours")).toBeInTheDocument();

    // Explore Destination CTAs
    expect(screen.getAllByText("Explore Destination")).toHaveLength(3);
  });

  it("links each destination card to its existing SEO URL /tour-destination/[slug]", () => {
    render(
      <StoreProvider>
        <DestinationsPage />
      </StoreProvider>
    );

    expect(
      screen.getByTestId("destination-card-phi-phi-islands")
    ).toHaveAttribute("href", "/tour-destination/phi-phi-islands");
    expect(
      screen.getByTestId("destination-card-james-bond-island")
    ).toHaveAttribute("href", "/tour-destination/james-bond-island");
    expect(
      screen.getByTestId("destination-card-similan-islands")
    ).toHaveAttribute("href", "/tour-destination/similan-islands");
  });

  it("renders loading skeleton state", () => {
    mockUseGetPublicDestinationsQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: mockRefetch,
    });

    render(
      <StoreProvider>
        <DestinationsPage />
      </StoreProvider>
    );

    expect(screen.getByTestId("destinations-loading")).toBeInTheDocument();
  });

  it("renders empty state when no published destinations exist", () => {
    mockUseGetPublicDestinationsQuery.mockReturnValue({
      data: [mockDraftDestination],
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    });

    render(
      <StoreProvider>
        <DestinationsPage />
      </StoreProvider>
    );

    expect(screen.getByTestId("destinations-empty")).toBeInTheDocument();
    expect(screen.getByText("No destinations available yet")).toBeInTheDocument();
  });

  it("renders error state and retries on click", () => {
    mockUseGetPublicDestinationsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
    });

    render(
      <StoreProvider>
        <DestinationsPage />
      </StoreProvider>
    );

    expect(screen.getByText("Unable to load destinations")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry Loading/i }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it("includes Destinations in mainNav linking to /destinations", () => {
    expect(mainNav).toContainEqual({
      title: "Destinations",
      href: "/destinations",
    });
  });
});
