import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { ToursPageContent } from "./tours-page-content";

const mockUseSearchParams = vi.fn();
const mockUseGetToursQuery = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockUseSearchParams(),
}));

vi.mock("../api/tours-api", () => ({
  useGetToursQuery: (...args: unknown[]) => mockUseGetToursQuery(...args),
}));

describe("Public Category URL Filtering (/tours?category=...)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseGetToursQuery.mockReturnValue({
      data: {
        data: [],
        total: 0,
        page: 1,
        totalPages: 1,
        limit: 12,
        totalPublishedCount: 0,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
  });

  it("preselects category from URL query parameter and queries matching tours", () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams("category=jet-ski"));

    render(<ToursPageContent />);

    expect(mockUseGetToursQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "jet-ski",
        page: 1,
      })
    );
  });

  it("defaults to 'all' when no category query parameter is present", () => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams(""));

    render(<ToursPageContent />);

    expect(mockUseGetToursQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "all",
      })
    );
  });
});
