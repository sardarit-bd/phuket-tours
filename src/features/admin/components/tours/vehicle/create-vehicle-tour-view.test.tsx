import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CreateVehicleTourView } from "./create-vehicle-tour-view";

const mockPush = vi.fn();
const mockCreateService = vi.fn();
const mockUpdateService = vi.fn();
let mockQueryData: any = undefined;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/dashboard/admin/tours/edit-atv/atv-123",
}));

vi.mock("@/features/admin/api/admin-api", () => ({
  useCreateAdminServiceMutation: () => [mockCreateService, { isLoading: false }],
  useUpdateAdminServiceMutation: () => [mockUpdateService, { isLoading: false }],
  useGetAdminServiceByIdQuery: (_id: string, opts: { skip?: boolean }) => ({
    data: opts?.skip ? undefined : mockQueryData,
    isLoading: false,
  }),
}));

describe("CreateVehicleTourView — Edit Mode, Image Preservation & Availability", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateService.mockReturnValue({ unwrap: () => Promise.resolve({ data: { id: "new-atv-1" } }) });
    mockUpdateService.mockReturnValue({ unwrap: () => Promise.resolve({ data: { id: "atv-123" } }) });
    mockQueryData = {
      data: {
        id: "atv-123",
        name: "ATV Phuket — ATV 1 Hour Tour",
        description: "Original ATV description",
        status: "PUBLISHED",
        providerName: "ATV Phuket",
        pricing: [{ currency: "THB", basePrice: 1800, discountedPrice: null, taxRate: 0 }],
        packages: [
          {
            id: "pkg-1",
            name: "ATV 1 Hour Tour",
            boatSize: "200cc Automatic ATV",
            durationMinutes: 60,
            maxCapacity: 2,
            sellingPrice: 1800,
            netPrice: 1200,
            isActive: true,
          },
        ],
        timeSlots: [{ id: "slot-1", name: "Morning 08:30", departureTime: "08:30", isActive: true, sortOrder: 0 }],
        pickupZones: [
          { id: "zone-1", zoneName: "Patong", surchargeAmount: 0, surchargeUnit: "PER_BOOKING", isActive: true },
        ],
        availability: [
          { date: "2026-12-01T00:00:00.000Z", isAvailable: true, capacity: 15 },
          { date: "2026-12-02T00:00:00.000Z", isAvailable: true, capacity: 15 },
        ],
        metadata: {
          editorType: "ATV",
          slug: "atv-phuket-1-hour-tour",
          featuredImage: "https://cdn.example.com/atv-cover.jpg",
          images: [
            "https://cdn.example.com/atv-cover.jpg",
            "https://cdn.example.com/atv-trail.jpg",
          ],
          scheduleDetails: {
            isDaily: true,
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            timeSlots: ["08:30 AM"],
            operatingHours: "08:30 - 16:30",
          },
          capacity: 15,
          customExtraKey: "must-be-preserved",
        },
      },
    };
  });

  it("shows Save Changes (not Create & Publish) in Edit mode and preserves images, availability & metadata on partial edit", async () => {
    render(<CreateVehicleTourView editorType="ATV" editId="atv-123" />);

    expect(screen.getByText("Edit ATV Package")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-quick-draft-btn")).toHaveTextContent("Save Changes");

    // Click Save Changes without touching images or availability
    fireEvent.click(screen.getByTestId("wizard-quick-draft-btn"));

    await waitFor(() => {
      expect(mockUpdateService).toHaveBeenCalledTimes(1);
    });
    expect(mockCreateService).not.toHaveBeenCalled();

    const payload = mockUpdateService.mock.calls[0][0];
    expect(payload.serviceId).toBe("atv-123");
    expect(payload.status).toBe("PUBLISHED");
    expect(payload.metadata.featuredImage).toBe("https://cdn.example.com/atv-cover.jpg");
    expect(payload.metadata.images).toEqual([
      "https://cdn.example.com/atv-cover.jpg",
      "https://cdn.example.com/atv-trail.jpg",
    ]);
    expect(payload.metadata.customExtraKey).toBe("must-be-preserved");
    expect(payload.availability).toEqual([
      { date: "2026-12-01", isAvailable: true, capacity: 15 },
      { date: "2026-12-02", isAvailable: true, capacity: 15 },
    ]);
  });

  it("shows Save Draft in Create mode and calls createService (never updateService)", async () => {
    render(<CreateVehicleTourView editorType="ATV" />);

    expect(screen.getByText("Create ATV Package")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-quick-draft-btn")).toHaveTextContent("Save Draft");

    fireEvent.click(screen.getByTestId("wizard-quick-draft-btn"));

    await waitFor(() => {
      expect(mockCreateService).toHaveBeenCalledTimes(1);
    });
    expect(mockUpdateService).not.toHaveBeenCalled();
  });
});
