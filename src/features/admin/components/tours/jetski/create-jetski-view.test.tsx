import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CreateJetskiView } from "./create-jetski-view";
import * as adminApiModule from "@/features/admin/api/admin-api";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/dashboard/admin/tours/create-jetski",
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

describe("CreateJetskiView Multi-Step Wizard", () => {
  const mockCreate = vi.fn();
  const mockUpdate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { id: "jetski-created-123" } }),
    });
    mockUpdate.mockReturnValue({
      unwrap: () => Promise.resolve({ data: { id: "jetski-updated-123" } }),
    });
    vi.mocked(adminApiModule.useCreateAdminServiceMutation).mockReturnValue([
      mockCreate as any,
      { isLoading: false } as any,
    ]);
    vi.mocked(adminApiModule.useUpdateAdminServiceMutation).mockReturnValue([
      mockUpdate as any,
      { isLoading: false } as any,
    ]);
  });

  it("navigates directly to Tours Management and does not link to Select Tour Type", () => {
    render(<CreateJetskiView />);

    const backLink = screen.getByRole("link", { name: /Back to Tours Management/i });
    expect(backLink).toBeInTheDocument();
    expect(backLink).toHaveAttribute("href", "/dashboard/admin/tours");

    expect(screen.queryByText(/Back to Tour Type Selection/i)).not.toBeInTheDocument();
  });

  it("renders all initial Jet Ski models (Yamaha 1100, Sea-Doo 1630, Yamaha 1800)", () => {
    render(<CreateJetskiView />);

    // Navigate to step 2
    const nextBtn = screen.getByRole("button", { name: /Next Step/i });
    fireEvent.click(nextBtn);

    expect(screen.getByText("2. Jet Ski Models & Packages")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Yamaha 1100 Single/Double Cruiser")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Sea-Doo 1630 High Performance Safari")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Yamaha 1800 Supercharged Power Ski")).toBeInTheDocument();
  });

  it("allows adding and removing Jet Ski models with custom specs", () => {
    render(<CreateJetskiView />);

    // Go to step 2
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));

    const addBtn = screen.getByTestId("add-jetski-model-btn");
    fireEvent.click(addBtn);

    expect(screen.getByDisplayValue("New Jet Ski Option")).toBeInTheDocument();

    const removeButtons = screen.getAllByRole("button", { name: /Remove/i });
    fireEvent.click(removeButtons[0]);

    expect(screen.queryByDisplayValue("Yamaha 1100 Single/Double Cruiser")).not.toBeInTheDocument();
  });

  it("navigates through all 8 steps and submits Jet Ski tour atomically", async () => {
    render(<CreateJetskiView />);

    // Step 1 -> 2
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    expect(screen.getByText("2. Jet Ski Models & Packages")).toBeInTheDocument();

    // Step 2 -> 3
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    expect(screen.getByText("3. Pricing, Fuel & Inclusions")).toBeInTheDocument();

    // Step 3 -> 4
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    expect(screen.getByText("4. Departure Sessions & Pickup")).toBeInTheDocument();

    // Step 4 -> 5
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    expect(screen.getByText("5. Tour Itinerary & Course Stops")).toBeInTheDocument();

    // Step 5 -> 6
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    expect(screen.getByText("6. Availability & Capacity Overrides")).toBeInTheDocument();

    // Step 6 -> 7
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    expect(screen.getByText("7. Tour Photos & Action Gallery")).toBeInTheDocument();

    // Step 7 -> 8 (Review)
    fireEvent.click(screen.getByRole("button", { name: /Next Step/i }));
    expect(screen.getByTestId("jetski-review-step")).toBeInTheDocument();
    expect(screen.getByTestId("review-validation-clean")).toBeInTheDocument();

    // Publish Tour
    const publishBtn = screen.getByTestId("aquathrill-publish-btn");
    fireEvent.click(publishBtn);

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });

    const callPayload = mockCreate.mock.calls[0][0];
    expect(callPayload.name).toBe("Phuket Coastal Jet Ski Safari Adventure");
    expect(callPayload.pricingType).toBe("PER_PACKAGE");
    expect(callPayload.status).toBe("PUBLISHED");
    expect(callPayload.metadata.editorType).toBe("JETSKI");
    expect(callPayload.packages.length).toBeGreaterThanOrEqual(1);
    expect(callPayload.timeSlots.length).toBeGreaterThanOrEqual(1);

    expect(mockPush).toHaveBeenCalledWith("/dashboard/admin/tours");
  });
});
