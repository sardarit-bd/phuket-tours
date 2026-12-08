import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { mapServiceToTour } from "../api/tours-api";
import { deriveCategoryFilterGroup } from "./tours-page-content";
import { TourFiltersSidebar } from "./tour-filters-sidebar";
import { initialFilterState } from "../hooks/use-tour-filters";
import type { ServiceRecord } from "../types/tour";

function makeServiceRecord(overrides: Partial<ServiceRecord> = {}): ServiceRecord {
  return {
    id: overrides.id ?? "svc-1",
    name: overrides.name ?? "7 Islands Jet Ski Tour Phuket",
    description: "Test tour",
    type: "TOUR",
    status: "PUBLISHED",
    providerName: null,
    providerId: null,
    metadata: overrides.metadata ?? { editorType: "JETSKI" },
    createdAt: "2026-12-08T00:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
    pricingSummary: {
      currency: "THB",
      basePrice: 5000,
      discountedPrice: null,
      taxRate: 0,
      validFrom: null,
      validTo: null,
    },
    ...overrides,
  };
}

describe("Tour Category fallback & facet authority regressions", () => {
  it("1. missing category metadata never produces 'island-tours' while preserving legitimate mappings", () => {
    const unassigned = mapServiceToTour(
      makeServiceRecord({
        id: "svc-unassigned",
        name: "Phi Phi – Bamboo Islands",
        metadata: { editorType: "TOUR_PACKAGE" },
      })
    );

    expect(unassigned.categoryId).toBe("");
    expect(unassigned.tourType).toBe("");
    expect(unassigned.categoryName).toBeUndefined();

    const assigned = mapServiceToTour(
      makeServiceRecord({
        id: "svc-assigned",
        name: "Similan Islands Trip",
        metadata: {
          editorType: "TOUR_PACKAGE",
          categoryId: "island-tours",
          categoryName: "Island Tours",
          tourType: "island-tours",
        },
      })
    );

    expect(assigned.categoryId).toBe("island-tours");
    expect(assigned.tourType).toBe("island-tours");
    expect(assigned.categoryName).toBe("Island Tours");
  });

  it("2. backend categories: [] is authoritative and hides the Categories filter group", () => {
    const toursWithLegacy = [
      mapServiceToTour(
        makeServiceRecord({
          id: "svc-1",
          metadata: { editorType: "TOUR_PACKAGE", categoryId: "island-tours" },
        })
      ),
    ];

    const group = deriveCategoryFilterGroup(toursWithLegacy, []);
    expect(group).toBeNull();

    render(
      <TourFiltersSidebar
        filters={initialFilterState}
        toggleDestination={vi.fn()}
        toggleTourType={vi.fn()}
        toggleDuration={vi.fn()}
        setPriceRange={vi.fn()}
        clearAllFilters={vi.fn()}
        categoryGroup={group}
      />
    );

    expect(screen.queryByText("Categories")).not.toBeInTheDocument();
    expect(screen.queryByText(/Island Tours/i)).not.toBeInTheDocument();
    expect(screen.getByText("Price Range")).toBeInTheDocument();
  });

  it("3. nine unassigned tours never produce 'Island Tours (9)' with empty or undefined facets", () => {
    const nineUnassignedTours = Array.from({ length: 9 }, (_, i) =>
      mapServiceToTour(
        makeServiceRecord({
          id: `prod-svc-${i + 1}`,
          name: `Unassigned Tour ${i + 1}`,
          metadata: {
            editorType: i % 2 === 0 ? "JETSKI" : "TOUR_PACKAGE",
            categories: null,
            categoryIds: null,
            tourType: null,
            category: null,
            categoryId: null,
          },
        })
      )
    );

    expect(deriveCategoryFilterGroup(nineUnassignedTours, [])).toBeNull();
    expect(deriveCategoryFilterGroup(nineUnassignedTours, undefined)).toBeNull();
  });

  it("4. explicitly assigned 'Island Tours' appears with the exact matching count", () => {
    const backendFacets = [{ id: "island-tours", label: "Island Tours", count: 2 }];
    const group = deriveCategoryFilterGroup([], backendFacets);

    expect(group).toEqual({
      id: "category",
      title: "Categories",
      options: [{ id: "island-tours", label: "Island Tours", count: 2 }],
    });

    render(
      <TourFiltersSidebar
        filters={initialFilterState}
        toggleDestination={vi.fn()}
        toggleTourType={vi.fn()}
        toggleDuration={vi.fn()}
        setPriceRange={vi.fn()}
        clearAllFilters={vi.fn()}
        categoryGroup={group}
      />
    );

    expect(screen.getByText("Categories")).toBeInTheDocument();
    expect(screen.getByText("Island Tours")).toBeInTheDocument();
    expect(screen.getByText("(2)")).toBeInTheDocument();
  });

  it("5. multiple categories and combined category/price filtering continue working", () => {
    const toggleTourType = vi.fn();
    const setPriceRange = vi.fn();
    const group = deriveCategoryFilterGroup([], [
      { id: "island-tours", label: "Island Tours", count: 2 },
      { id: "adventure", label: "Adventure", count: 3 },
      { id: "zero-count", label: "Empty Category", count: 0 },
    ]);

    expect(group?.options.map((o) => o.id)).toEqual(["island-tours", "adventure"]);

    render(
      <TourFiltersSidebar
        filters={{
          ...initialFilterState,
          tourTypes: ["island-tours"],
          minPrice: 1000,
          maxPrice: 5000,
        }}
        toggleDestination={vi.fn()}
        toggleTourType={toggleTourType}
        toggleDuration={vi.fn()}
        setPriceRange={setPriceRange}
        clearAllFilters={vi.fn()}
        categoryGroup={group}
        dynamicMaxPrice={10000}
      />
    );

    const islandCheckbox = screen.getByRole("checkbox", { name: /island tours/i });
    const adventureCheckbox = screen.getByRole("checkbox", { name: /adventure/i });

    expect(islandCheckbox).toBeChecked();
    expect(adventureCheckbox).not.toBeChecked();
    expect(screen.queryByText("Empty Category")).not.toBeInTheDocument();

    fireEvent.click(adventureCheckbox);
    expect(toggleTourType).toHaveBeenCalledWith("adventure");
    expect(screen.getByText("Price Range")).toBeInTheDocument();
  });
});
