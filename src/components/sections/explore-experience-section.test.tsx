import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ExploreExperienceSection } from "./explore-experience-section";

const mockUseGetHomepageExperienceSectionQuery = vi.fn();

vi.mock("@/features/destinations/api/destinations-api", () => ({
  useGetHomepageExperienceSectionQuery: () =>
    mockUseGetHomepageExperienceSectionQuery(),
}));

describe("ExploreExperienceSection component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders dynamic section content and homepage categories linking to /tour-destination/[slug]", () => {
    mockUseGetHomepageExperienceSectionQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        section: {
          eyebrow: "EXPLORE BY EXPERIENCE",
          heading: "Find Your Phuket Experience",
          description: "Custom dynamic description",
        },
        categories: [
          {
            id: "cat-1",
            slug: "island-tours",
            name: "Island Tours",
            title: "Islands Tours",
            description: "Explore Phuket islands",
            image: "/images/experiences/islands-tours.png",
            destinationId: "dest-1",
            destinationName: "Phi Phi Islands",
            destinationSlug: "phi-phi-islands",
            href: "/tour-destination/phi-phi-islands",
          },
          {
            id: "cat-2",
            slug: "jet-ski",
            name: "Jet Ski",
            title: "Jet Ski Adventures",
            description: "Thrilling coastline rides",
            image: "/images/experiences/jet-ski-tours.jpg",
            destinationId: "dest-2",
            destinationName: "Jet Ski Phuket",
            destinationSlug: "jet-ski-phuket",
            href: "/tour-destination/jet-ski-phuket",
          },
        ],
      },
    });

    render(<ExploreExperienceSection />);

    expect(screen.getByText("Custom dynamic description")).toBeInTheDocument();
    expect(screen.getByText("Islands Tours")).toBeInTheDocument();
    expect(screen.getByText("Jet Ski Adventures")).toBeInTheDocument();

    const link1 = screen.getByRole("link", { name: /explore islands tours/i });
    expect(link1).toHaveAttribute("href", "/tour-destination/phi-phi-islands");

    const link2 = screen.getByRole("link", { name: /explore jet ski adventures/i });
    expect(link2).toHaveAttribute("href", "/tour-destination/jet-ski-phuket");
  });

  it("renders empty state when no homepage categories are configured", () => {
    mockUseGetHomepageExperienceSectionQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        section: {
          eyebrow: "EXPLORE BY EXPERIENCE",
          heading: "Find Your Phuket Experience",
          description: "Explore Phuket.",
        },
        categories: [],
      },
    });

    render(<ExploreExperienceSection />);

    expect(
      screen.getByText(/explore our phuket destinations and experiences/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse all destinations/i })).toHaveAttribute(
      "href",
      "/destinations"
    );
  });

  it.each([1, 2, 5, 6, 8, 11])(
    "renders all %i categories without a 5-category cap using 2+3+3 desktop grid rules",
    (count) => {
      const categories = Array.from({ length: count }, (_, idx) => ({
        id: `cat-${idx + 1}`,
        slug: `cat-${idx + 1}`,
        name: `Category ${idx + 1}`,
        title: `Category ${idx + 1}`,
        description: `Description ${idx + 1}`,
        image: "/images/experiences/islands-tours.png",
        destinationId: `dest-${idx + 1}`,
        destinationName: `Destination ${idx + 1}`,
        destinationSlug: `dest-${idx + 1}`,
        href: `/tour-destination/dest-${idx + 1}`,
      }));

      mockUseGetHomepageExperienceSectionQuery.mockReturnValue({
        isLoading: false,
        isError: false,
        data: {
          section: {
            eyebrow: "EXPLORE BY EXPERIENCE",
            heading: "Find Your Phuket Experience",
            description: "Explore Phuket.",
          },
          categories,
        },
      });

      render(<ExploreExperienceSection />);

      const links = screen.getAllByRole("link", { name: /^explore category /i });
      expect(links).toHaveLength(count);
      links.forEach((link, idx) => {
        if (idx < 2) {
          expect(link.className).toContain("lg:col-span-3");
        } else {
          expect(link.className).toContain("lg:col-span-2");
        }
      });
    }
  );
});
