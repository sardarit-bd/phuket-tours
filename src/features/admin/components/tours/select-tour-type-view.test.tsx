import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SelectTourTypeView, TOUR_TYPE_CARDS } from "./select-tour-type-view";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/dashboard/admin/tours/create",
}));

describe("SelectTourTypeView Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders page title, subtitle, and all four tour types", () => {
    render(<SelectTourTypeView />);

    expect(screen.getByTestId("select-tour-type-page")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Select Tour Type" })).toBeInTheDocument();

    expect(screen.getByText("Tour Package")).toBeInTheDocument();
    expect(screen.getByText("AquaThrill")).toBeInTheDocument();
    expect(screen.getByText("Jetski Package")).toBeInTheDocument();
    expect(screen.getByText("Sirey Elephants Package")).toBeInTheDocument();
  });

  it("navigates to Standard Tour creator when Tour Package card is selected", () => {
    render(<SelectTourTypeView />);

    const standardCard = screen.getByTestId("select-tour-type-standard");
    fireEvent.click(standardCard);

    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours/create-standard");
  });

  it("navigates to AquaThrill creator when AquaThrill card is selected", () => {
    render(<SelectTourTypeView />);

    const aquaCard = screen.getByTestId("select-tour-type-aquathrill");
    fireEvent.click(aquaCard);

    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours/create-aquathrill");
  });

  it("navigates to Jetski creator when Jetski Package card is selected", () => {
    render(<SelectTourTypeView />);

    const jetskiCard = screen.getByTestId("select-tour-type-jetski");
    fireEvent.click(jetskiCard);

    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours/create-jetski");
  });

  it("navigates to Sirey Elephants creator when Sirey Elephants card is selected", () => {
    render(<SelectTourTypeView />);

    const elephantCard = screen.getByTestId("select-tour-type-sirey-elephants");
    fireEvent.click(elephantCard);

    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours/create-sirey-elephants");
  });
});
