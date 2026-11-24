import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourTypeSelectorModal } from "./tour-type-selector-modal";

describe("TourTypeSelectorModal", () => {
  const mockOnClose = vi.fn();
  const mockOnSelectType = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when isOpen is false", () => {
    render(
      <TourTypeSelectorModal
        isOpen={false}
        onClose={mockOnClose}
        onSelectType={mockOnSelectType}
      />
    );

    expect(screen.queryByText("What would you like to create?")).not.toBeInTheDocument();
  });

  it("renders modal title, subtitle, and all four tour options", () => {
    render(
      <TourTypeSelectorModal
        isOpen={true}
        onClose={mockOnClose}
        onSelectType={mockOnSelectType}
      />
    );

    expect(screen.getByText("What would you like to create?")).toBeInTheDocument();
    expect(screen.getByText("Choose a tour type to get started.")).toBeInTheDocument();

    expect(screen.getByText("Tour Package")).toBeInTheDocument();
    expect(screen.getByText("AquaThrill")).toBeInTheDocument();
    expect(screen.getByText("Jetski Package")).toBeInTheDocument();
    expect(screen.getByText("Sirey Elephants Package")).toBeInTheDocument();
  });

  it("triggers onSelectType with correct type key on card click", () => {
    render(
      <TourTypeSelectorModal
        isOpen={true}
        onClose={mockOnClose}
        onSelectType={mockOnSelectType}
      />
    );

    // 1. Tour Package
    fireEvent.click(screen.getByTestId("tour-type-option-tour_package"));
    expect(mockOnSelectType).toHaveBeenCalledWith("TOUR_PACKAGE");

    // 2. AquaThrill
    fireEvent.click(screen.getByTestId("tour-type-option-aquathrill"));
    expect(mockOnSelectType).toHaveBeenCalledWith("AQUATHRILL");

    // 3. Jetski Package
    fireEvent.click(screen.getByTestId("tour-type-option-jetski"));
    expect(mockOnSelectType).toHaveBeenCalledWith("JETSKI");

    // 4. Sirey Elephants Package
    fireEvent.click(screen.getByTestId("tour-type-option-sirey_elephants"));
    expect(mockOnSelectType).toHaveBeenCalledWith("SIREY_ELEPHANTS");
  });
});
