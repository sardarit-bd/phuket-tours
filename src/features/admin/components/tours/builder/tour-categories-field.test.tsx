import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const mockCreateCategory = vi.fn();
const mockDeleteCategory = vi.fn();
let mockIsCreating = false;
let mockCategories: Array<{
  id: string;
  slug: string;
  name: string;
  usageCount?: number;
  createdAt: string;
  updatedAt: string;
}> = [
  { id: "c-1", slug: "island-tours", name: "Island Tours", usageCount: 2, createdAt: "", updatedAt: "" },
  { id: "c-2", slug: "adventure", name: "Adventure", usageCount: 1, createdAt: "", updatedAt: "" },
  { id: "c-3", slug: "cultural-sightseeing", name: "Cultural & Sightseeing", usageCount: 0, createdAt: "", updatedAt: "" },
];

vi.mock("../../../api/admin-api", () => ({
  useGetAdminTourCategoriesQuery: () => ({
    data: { success: true, data: mockCategories },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateAdminTourCategoryMutation: () => [
    (args: { name: string }) => ({ unwrap: () => mockCreateCategory(args) }),
    { isLoading: mockIsCreating },
  ],
  useDeleteAdminTourCategoryMutation: () => [
    (args: { categoryId: string }) => ({ unwrap: () => mockDeleteCategory(args) }),
    { isLoading: false },
  ],
}));

import { TourCategoriesField } from "./tour-categories-field";

describe("TourCategoriesField UX", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsCreating = false;
    mockCategories = [
      { id: "c-1", slug: "island-tours", name: "Island Tours", usageCount: 2, createdAt: "", updatedAt: "" },
      { id: "c-2", slug: "adventure", name: "Adventure", usageCount: 1, createdAt: "", updatedAt: "" },
      { id: "c-3", slug: "cultural-sightseeing", name: "Cultural & Sightseeing", usageCount: 0, createdAt: "", updatedAt: "" },
    ];
  });

  it("always displays permanent '+ Create New Category' link below dropdown and never renders Create inside dropdown", () => {
    render(<TourCategoriesField metadata={{}} onChange={vi.fn()} />);

    // Visible while dropdown is closed
    const createLink = screen.getByTestId("tour-category-open-create-modal-btn");
    expect(createLink).toBeInTheDocument();
    expect(createLink.textContent).toBe("+ Create New Category");

    // Still visible while dropdown is open, and no Create option inside dropdown
    const searchInput = screen.getByTestId("tour-categories-search-input");
    fireEvent.focus(searchInput);
    fireEvent.change(searchInput, { target: { value: "Brand New Category" } });
    expect(screen.getByTestId("tour-categories-dropdown")).toBeInTheDocument();
    expect(screen.queryByTestId("tour-category-create-btn")).not.toBeInTheDocument();
    expect(screen.getByTestId("tour-category-open-create-modal-btn")).toBeInTheDocument();
  });

  it("closes dropdown after selecting an existing category, supports multi-select, and removing chip does not reopen dropdown", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TourCategoriesField metadata={{ categories: [], categoryIds: [] }} onChange={onChange} />
    );

    const input = screen.getByTestId("tour-categories-search-input");
    fireEvent.focus(input);
    expect(screen.getByTestId("tour-categories-dropdown")).toBeInTheDocument();

    // Selecting closes dropdown
    fireEvent.click(screen.getByTestId("tour-category-option-island-tours"));
    expect(onChange).toHaveBeenCalledWith({
      categories: ["island-tours"],
      categoryIds: ["c-1"],
      tourType: "island-tours",
    });
    expect(screen.queryByTestId("tour-categories-dropdown")).not.toBeInTheDocument();

    // Rerender with assigned chip and remove it -> dropdown must stay closed
    rerender(
      <TourCategoriesField
        metadata={{ categories: ["island-tours"], categoryIds: ["c-1"] }}
        onChange={onChange}
      />
    );
    fireEvent.click(screen.getByTestId("tour-category-remove-island-tours"));
    expect(screen.queryByTestId("tour-categories-dropdown")).not.toBeInTheDocument();
  });

  it("closes dropdown on outside click and Escape key", () => {
    render(<TourCategoriesField metadata={{}} onChange={vi.fn()} />);

    const input = screen.getByTestId("tour-categories-search-input");
    fireEvent.focus(input);
    expect(screen.getByTestId("tour-categories-dropdown")).toBeInTheDocument();

    // Escape closes
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("tour-categories-dropdown")).not.toBeInTheDocument();

    // Reopen and outside click closes
    fireEvent.focus(input);
    expect(screen.getByTestId("tour-categories-dropdown")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId("tour-categories-dropdown")).not.toBeInTheDocument();
  });

  it("opens Create New Category modal, validates empty/duplicates, creates via Enter or button, assigns, closes modal, and shows toast", async () => {
    const onChange = vi.fn();
    mockCreateCategory.mockResolvedValue({
      success: true,
      created: true,
      data: { id: "c-new", slug: "family-island-tours", name: "Family Island Tours", createdAt: "", updatedAt: "" },
    });

    render(<TourCategoriesField metadata={{}} onChange={onChange} />);

    // Open modal via permanent link
    fireEvent.click(screen.getByTestId("tour-category-open-create-modal-btn"));
    expect(screen.getByTestId("create-tour-category-modal")).toBeInTheDocument();
    expect(screen.getByText("Create New Category")).toBeInTheDocument();
    expect(screen.getByText("Enter a name for your new tour category.")).toBeInTheDocument();
    expect(screen.getByLabelText("Category Name")).toHaveAttribute("placeholder", "e.g. Family Island Tours");

    // Empty name validation
    fireEvent.click(screen.getByTestId("create-category-submit-btn"));
    expect(screen.getByTestId("create-category-error-msg").textContent).toContain("required");
    expect(mockCreateCategory).not.toHaveBeenCalled();

    // Case-insensitive duplicate validation
    const modalInput = screen.getByTestId("create-category-name-input");
    fireEvent.change(modalInput, { target: { value: "  island   tours  " } });
    fireEvent.click(screen.getByTestId("create-category-submit-btn"));
    expect(screen.getByTestId("create-category-error-msg").textContent).toContain("already exists");
    expect(mockCreateCategory).not.toHaveBeenCalled();

    // Valid name submitted via Enter key
    fireEvent.change(modalInput, { target: { value: "  Family   Island Tours  " } });
    fireEvent.keyDown(modalInput, { key: "Enter" });

    await waitFor(() => {
      expect(mockCreateCategory).toHaveBeenCalledWith({ name: "Family Island Tours" });
      expect(onChange).toHaveBeenCalledWith({
        categories: ["family-island-tours"],
        categoryIds: ["c-new"],
        tourType: "family-island-tours",
      });
      expect(screen.queryByTestId("create-tour-category-modal")).not.toBeInTheDocument();
      expect(screen.getByTestId("tour-category-toast")).toBeInTheDocument();
    });
  });

  it("closes Create modal on Escape when idle, and blocks closing while creation is in flight", () => {
    const { rerender } = render(<TourCategoriesField metadata={{}} onChange={vi.fn()} />);

    fireEvent.click(screen.getByTestId("tour-category-open-create-modal-btn"));
    expect(screen.getByTestId("create-tour-category-modal")).toBeInTheDocument();

    // Escape closes when not creating
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("create-tour-category-modal")).not.toBeInTheDocument();

    // Reopen and simulate isCreating = true
    fireEvent.click(screen.getByTestId("tour-category-open-create-modal-btn"));
    mockIsCreating = true;
    rerender(<TourCategoriesField metadata={{}} onChange={vi.fn()} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByTestId("create-tour-category-modal")).toBeInTheDocument();
    expect(screen.getByTestId("create-category-cancel-btn")).toBeDisabled();
    expect(screen.getByTestId("create-category-submit-btn")).toBeDisabled();
  });

  it("caps dropdown scroll height at <= 240px with 20+ categories and flips upward when space below is tight", () => {
    mockCategories = Array.from({ length: 24 }, (_, i) => ({
      id: `c-${i}`,
      slug: `category-${i + 1}`,
      name: `Category ${i + 1}`,
      createdAt: "",
      updatedAt: "",
    }));

    Object.defineProperty(window, "innerHeight", { value: 700, configurable: true });

    const { container } = render(<TourCategoriesField metadata={{}} onChange={vi.fn()} />);
    const input = screen.getByTestId("tour-categories-search-input");
    const triggerDiv = input.parentElement as HTMLElement;

    vi.spyOn(triggerDiv, "getBoundingClientRect").mockReturnValue({
      top: 600,
      bottom: 644,
      left: 100,
      right: 500,
      width: 400,
      height: 44,
      x: 100,
      y: 600,
      toJSON: () => {},
    });

    fireEvent.focus(input);

    const dropdown = screen.getByTestId("tour-categories-dropdown");
    expect(dropdown.getAttribute("data-placement")).toBe("top");

    const scroller = screen.getByTestId("tour-categories-scroll-container");
    expect(parseInt(scroller.style.maxHeight, 10)).toBeLessThanOrEqual(240);
    expect(container).toBeTruthy();
  });

  it("opens Delete Category? confirmation dialog with tour count and deletes only after explicit confirmation", async () => {
    const onChange = vi.fn();
    mockDeleteCategory.mockResolvedValue({
      success: true,
      data: { deleted: { id: "c-1", slug: "island-tours", name: "Island Tours" }, affectedToursCount: 2 },
    });

    render(
      <TourCategoriesField
        metadata={{ categories: ["island-tours", "adventure"], categoryIds: ["c-1", "c-2"] }}
        onChange={onChange}
      />
    );

    const input = screen.getByTestId("tour-categories-search-input");
    fireEvent.focus(input);

    // Click trash icon -> opens confirmation dialog without deleting yet
    fireEvent.click(screen.getByTestId("tour-category-delete-island-tours"));
    expect(mockDeleteCategory).not.toHaveBeenCalled();
    expect(screen.getByTestId("delete-tour-category-dialog")).toBeInTheDocument();
    expect(screen.getByText("Delete Category?")).toBeInTheDocument();
    expect(screen.getByTestId("delete-category-usage-count").textContent).toContain("2 tours");

    // Confirm deletion -> calls API and removes stale chip from current tour
    fireEvent.click(screen.getByTestId("delete-category-confirm-btn"));

    await waitFor(() => {
      expect(mockDeleteCategory).toHaveBeenCalledWith({ categoryId: "c-1" });
      expect(onChange).toHaveBeenCalledWith({
        categories: ["adventure"],
        categoryIds: ["c-2"],
        tourType: "adventure",
      });
      expect(screen.queryByTestId("delete-tour-category-dialog")).not.toBeInTheDocument();
    });
  });
});
