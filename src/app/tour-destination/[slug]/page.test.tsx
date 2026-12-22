import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const mockNotFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => mockNotFound(),
}));

import TourDestinationPage, { generateMetadata } from "./page";

const publishedDestinationPayload = {
  success: true,
  data: {
    id: "dest-1",
    name: "Jet Ski Phuket",
    slug: "jet-ski-phuket",
    description: "Guided jet ski adventures across Phuket's islands.",
    seoTitle: "Jet Ski Phuket Tours | Best Island Adventures",
    metaDescription: "Book guided jet ski tours in Phuket with hotel transfer.",
    heroImage: "https://cdn.example.com/jetski-hero.jpg",
    isPublished: true,
    tourIds: ["tour-1"],
    tourCount: 1,
    publishedTourCount: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    tours: [
      {
        id: "tour-1",
        name: "5-Island Jet Ski Adventure",
        description: "Ride across 5 tropical islands.",
        type: "TOUR",
        status: "PUBLISHED",
        pricingType: "PER_PACKAGE",
        metadata: {
          destination: "Phuket",
          duration: "4 Hours",
          images: ["https://cdn.example.com/tour-1.jpg"],
        },
        pricing: [{ basePrice: 4500, currency: "THB" }],
        packages: [],
      },
    ],
  },
};

describe("TourDestinationPage & generateMetadata", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_APP_URL = "https://phuket.sardarit.cloud";
  });

  it("generates SEO metadata, canonical URL, and Open Graph tags for published destination", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => publishedDestinationPayload,
      })
    );

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "jet-ski-phuket" }),
    });

    expect(metadata.title).toBe("Jet Ski Phuket Tours | Best Island Adventures");
    expect(metadata.description).toBe(
      "Book guided jet ski tours in Phuket with hotel transfer."
    );
    expect(String(metadata.alternates?.canonical)).toContain(
      "/tour-destination/jet-ski-phuket/"
    );
    expect(metadata.openGraph?.title).toBe(
      "Jet Ski Phuket Tours | Best Island Adventures"
    );
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("returns noindex metadata when destination is not found", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404 })
    );

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "missing-slug" }),
    });

    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("renders destination hero, tours, View Details, Book Now, and WhatsApp share", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => publishedDestinationPayload,
      })
    );

    const element = await TourDestinationPage({
      params: Promise.resolve({ slug: "jet-ski-phuket" }),
    });
    render(element);

    expect(screen.getByTestId("destination-title")).toHaveTextContent(
      "Jet Ski Phuket"
    );
    expect(screen.getByTestId("back-to-destinations-link")).toHaveAttribute(
      "href",
      "/destinations"
    );
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(breadcrumb).toHaveTextContent("Home");
    expect(breadcrumb).toHaveTextContent("Destinations");
    expect(breadcrumb).toHaveTextContent("Jet Ski Phuket");
    expect(
      breadcrumb.querySelector('a[href="/destinations"]')
    ).toBeInTheDocument();
    expect(screen.getByTestId("destination-description")).toHaveTextContent(
      "Guided jet ski adventures across Phuket's islands."
    );
    expect(screen.getByTestId("destination-whatsapp-share")).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/?text=")
    );

    const viewDetailsLink = screen.getByTestId("tour-card-view-details-tour-1");
    expect(viewDetailsLink).toHaveAttribute(
      "href",
      "/tours/tour-1?fromDestination=jet-ski-phuket&destinationName=Jet%20Ski%20Phuket"
    );
    expect(
      screen.queryByTestId("tour-card-book-now-tour-1")
    ).not.toBeInTheDocument();
  });

  it("calls notFound() for missing or unpublished destinations", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404 })
    );

    await expect(
      TourDestinationPage({
        params: Promise.resolve({ slug: "unpublished-slug" }),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });
});
