import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CreateAquathrillView } from "./create-aquathrill-view";
import * as adminApiModule from "@/features/admin/api/admin-api";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/dashboard/admin/tours/create-aquathrill",
}));

vi.mock("@/features/admin/api/admin-media-api", () => ({
  useGetAdminMediaQuery: vi.fn(() => ({
    data: { data: { items: [], pagination: {} } },
    isLoading: false,
  })),
}));

vi.mock("@/features/admin/api/admin-api", () => ({
  useCreateAdminServiceMutation: vi.fn(),
  useUpdateAdminServiceMutation: vi.fn(),
  useGetAdminServiceByIdQuery: vi.fn(() => ({ data: undefined, isLoading: false })),
}));

describe("AquaThrill Creation Multi-Step Wizard", () => {
  const mockCreateService = vi.fn();
  const mockUpdateService = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();

    mockCreateService.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: { id: "tour-aquathrill-new-1", name: "AquaThrill Speedboat Charter" },
      }),
    });

    mockUpdateService.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: { id: "tour-aquathrill-new-1", name: "AquaThrill Speedboat Charter" },
      }),
    });

    vi.mocked(adminApiModule.useCreateAdminServiceMutation).mockReturnValue([
      mockCreateService,
      { isLoading: false } as any,
    ]);

    vi.mocked(adminApiModule.useUpdateAdminServiceMutation).mockReturnValue([
      mockUpdateService,
      { isLoading: false } as any,
    ]);
  });

  it("navigates directly to Tours Management and does not link to Select Tour Type", () => {
    render(<CreateAquathrillView />);

    const backLink = screen.getByRole("link", { name: /Back to Tours Management/i });
    expect(backLink).toBeInTheDocument();
    expect(backLink).toHaveAttribute("href", "/dashboard/admin/tours");

    expect(screen.queryByText(/Back to Tour Type Selection/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Back to Tour Type Selection/i })).not.toBeInTheDocument();
  });

  it("renders Step 1 initially and hides other step forms", () => {
    render(<CreateAquathrillView />);

    expect(screen.getByTestId("create-aquathrill-page")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-step-1-content")).toBeInTheDocument();

    // Steps 2-8 content should NOT be rendered
    expect(screen.queryByTestId("wizard-step-2-content")).not.toBeInTheDocument();
    expect(screen.queryByTestId("wizard-step-8-content")).not.toBeInTheDocument();

    // Previous button should be Cancel/Exit on step 1
    expect(screen.getByTestId("wizard-cancel-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("wizard-prev-btn")).not.toBeInTheDocument();
  });

  it("navigates from Step 1 to Step 2 when Next is clicked with valid required fields", () => {
    render(<CreateAquathrillView />);

    const nextBtn = screen.getByTestId("wizard-next-btn");
    expect(nextBtn).toBeEnabled();

    fireEvent.click(nextBtn);

    // Should now be on Step 2
    expect(screen.queryByTestId("wizard-step-1-content")).not.toBeInTheDocument();
    expect(screen.getByTestId("wizard-step-2-content")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-prev-btn")).toBeInTheDocument();
  });

  it("disables Next and explains missing requirements when required field is cleared", () => {
    render(<CreateAquathrillView />);

    // Clear tour name in step 1
    const nameInput = screen.getByTestId("tour-form-name-input");
    fireEvent.change(nameInput, { target: { value: "" } });

    const nextBtn = screen.getByTestId("wizard-next-btn");
    expect(nextBtn).toBeDisabled();

    // Clear reason banner is visible
    expect(screen.getByTestId("next-disabled-reason")).toHaveTextContent(
      "Tour name is required and must be at least 3 characters."
    );

    // Re-fill valid name
    fireEvent.change(nameInput, { target: { value: "Phuket Luxury Speedboat" } });
    expect(nextBtn).toBeEnabled();
    expect(screen.queryByTestId("next-disabled-reason")).not.toBeInTheDocument();
  });

  it("preserves state when navigating between Previous and Next steps", () => {
    render(<CreateAquathrillView />);

    // Edit tour name in Step 1
    const nameInput = screen.getByTestId("tour-form-name-input");
    fireEvent.change(nameInput, { target: { value: "Custom Edited Speedboat Tour" } });

    // Go to Step 2
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-2-content")).toBeInTheDocument();

    // Click Previous to go back to Step 1
    fireEvent.click(screen.getByTestId("wizard-prev-btn"));
    expect(screen.getByTestId("wizard-step-1-content")).toBeInTheDocument();

    // Value should still be preserved
    const reloadedNameInput = screen.getByTestId("tour-form-name-input") as HTMLInputElement;
    expect(reloadedNameInput.value).toBe("Custom Edited Speedboat Tour");
  });

  it("allows navigating through all 8 steps to Review & Publish and submits atomically", async () => {
    render(<CreateAquathrillView />);

    // Step 1 -> Step 2
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-2-content")).toBeInTheDocument();

    // Step 2 -> Step 3
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-3-content")).toBeInTheDocument();

    // Step 3 -> Step 4
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-4-content")).toBeInTheDocument();

    // Step 4 -> Step 5
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-5-content")).toBeInTheDocument();

    // Step 5 -> Step 6
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-6-content")).toBeInTheDocument();

    // Step 6 -> Step 7
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-7-content")).toBeInTheDocument();

    // Step 7 -> Step 8 (Review & Publish)
    fireEvent.click(screen.getByTestId("wizard-next-btn"));
    expect(screen.getByTestId("wizard-step-8-content")).toBeInTheDocument();
    expect(screen.getByTestId("aquathrill-review-step")).toBeInTheDocument();

    // Verify publish button is visible
    const publishBtn = screen.getByTestId("aquathrill-publish-btn");
    expect(publishBtn).toBeInTheDocument();
    expect(publishBtn).toBeEnabled();

    // Click Publish
    fireEvent.click(publishBtn);

    await waitFor(() => {
      expect(mockCreateService).toHaveBeenCalledTimes(1);
    });

    const calledPayload = mockCreateService.mock.calls[0][0];
    expect(calledPayload.status).toBe("PUBLISHED");
    expect(calledPayload.metadata.operator).toBe("AquaThrill");
    expect(calledPayload.packages.length).toBeGreaterThan(0);
    expect(calledPayload.timeSlots.length).toBeGreaterThan(0);
    expect(calledPayload.pickupZones.length).toBeGreaterThan(0);
    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours");
  });

  it("allows jumping directly to a step from the Review step", () => {
    render(<CreateAquathrillView />);

    // Step through to review (1 through 8)
    for (let i = 1; i <= 7; i++) {
      fireEvent.click(screen.getByTestId("wizard-next-btn"));
    }

    expect(screen.getByTestId("wizard-step-8-content")).toBeInTheDocument();

    // Click Edit on Speedboat Options in Review
    const editBtns = screen.getAllByRole("button", { name: /Edit/i });
    // First edit button corresponds to step 1, second to step 2
    fireEvent.click(editBtns[1]);

    // Should now jump back to step 2
    expect(screen.getByTestId("wizard-step-2-content")).toBeInTheDocument();
  });
});
