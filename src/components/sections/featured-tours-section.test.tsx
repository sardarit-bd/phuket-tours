import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { FeaturedToursSection } from "./featured-tours-section";

const mockUseGetToursQuery = vi.fn();

vi.mock("@/features/tours/api/tours-api", () => ({
  useGetToursQuery: (...args: unknown[]) => mockUseGetToursQuery(...args),
}));

describe("FeaturedToursSection component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries only featured tours and renders live cards linking to /tours/[id]", () => {
    mockUseGetToursQuery.mockReturnValue({
      isLoading: false,
      data: {
        data: [
          {
            id: "tour-1",
            title: "Phi Phi Island Speedboat Tour",
            categoryName: "Island Hopping",
            duration: "Full Day",
            images: ["/images/phi-phi.jpg"],
            featuredImage: "/images/phi-phi.jpg",
            price: { amount: 2500, currency: "THB" },
            isFeatured: true,
          },
          {
            id: "tour-2",
            title: "Similan Islands Snorkelling",
            categoryName: "Snorkelling",
            duration: "Full Day",
            images: ["/images/similan.jpg"],
            featuredImage: "/images/similan.jpg",
            price: { amount: 3200, currency: "THB" },
            isFeatured: true,
          },
        ],
      },
    });

    render(<FeaturedToursSection />);

    expect(mockUseGetToursQuery).toHaveBeenCalledWith({
      isFeatured: true,
      limit: 50,
    });
    expect(screen.getByText(/featured tours/i)).toBeInTheDocument();
    expect(screen.getByText("Phi Phi Island Speedboat Tour")).toBeInTheDocument();
    expect(screen.getByText("Similan Islands Snorkelling")).toBeInTheDocument();

    const link1 = screen.getByRole("link", {
      name: /view tour details for phi phi island speedboat tour/i,
    });
    expect(link1).toHaveAttribute("href", "/tours/tour-1");

    const link2 = screen.getByRole("link", {
      name: /view tour details for similan islands snorkelling/i,
    });
    expect(link2).toHaveAttribute("href", "/tours/tour-2");
  });

  it("renders empty state when no featured tours exist", () => {
    mockUseGetToursQuery.mockReturnValue({
      isLoading: false,
      data: { data: [] },
    });

    render(<FeaturedToursSection />);

    expect(
      screen.getByText(/no featured tours are currently highlighted/i)
    ).toBeInTheDocument();
  });
});
