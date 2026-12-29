import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TravelServicesManagementView } from "./travel-services-management-view";
import type { TravelServiceRecord } from "@/features/travel-services/types/travel-service";

const mockRefetch = vi.fn();
const mockCreateService = vi.fn();
const mockUpdateService = vi.fn();
const mockDeleteService = vi.fn();
const mockUseGetAdminTravelServicesQuery = vi.fn();

vi.mock("@/features/travel-services/api/travel-services-api", () => ({
  useGetAdminTravelServicesQuery: () => mockUseGetAdminTravelServicesQuery(),
  useCreateTravelServiceMutation: () => [
    mockCreateService,
    { isLoading: false },
  ],
  useUpdateTravelServiceMutation: () => [
    mockUpdateService,
    { isLoading: false },
  ],
  useDeleteTravelServiceMutation: () => [
    mockDeleteService,
    { isLoading: false },
  ],
}));

const sampleServices: TravelServiceRecord[] = [
  {
    id: "ts-1",
    title: "Hotels & Flights",
    provider: "Trip.com",
    description: "Book hotels, flights & stays worldwide",
    href: "https://www.trip.com/t/vKM1Lhak6X2",
    icon: "hotel",
    displayOrder: 1,
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "ts-2",
    title: "Ferries & Transfers",
    provider: "12Go",
    description: "Taxis, ferries & seamless airport transit",
    href: "https://qblc-travel.12go.asia/en",
    icon: "car",
    displayOrder: 2,
    isActive: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("TravelServicesManagementView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateService.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ success: true }),
    });
    mockUpdateService.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ success: true }),
    });
    mockDeleteService.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ success: true }),
    });
    mockUseGetAdminTravelServicesQuery.mockReturnValue({
      data: { success: true, data: sampleServices },
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    });
  });

  it("renders the list of travel services with status badges and external links", () => {
    render(<TravelServicesManagementView />);

    expect(screen.getByText("Travel Services Management")).toBeInTheDocument();
    expect(screen.getByText("Hotels & Flights")).toBeInTheDocument();
    expect(screen.getByText("Trip.com")).toBeInTheDocument();
    expect(screen.getByText("Ferries & Transfers")).toBeInTheDocument();
    expect(screen.getByText("12Go")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("opens the Add Travel Service form and submits a new service", async () => {
    render(<TravelServicesManagementView />);

    fireEvent.click(screen.getByRole("button", { name: /add travel service/i }));

    fireEvent.change(screen.getByLabelText(/service name/i), {
      target: { value: "Travel Insurance" },
    });
    fireEvent.change(screen.getByLabelText(/provider name/i), {
      target: { value: "SafetyWing" },
    });
    fireEvent.change(screen.getByLabelText(/external url/i), {
      target: { value: "https://safetywing.com/nomad-insurance" },
    });
    fireEvent.change(screen.getByLabelText(/short description/i), {
      target: { value: "Medical coverage for travelers" },
    });

    // Verify CustomSelect is used instead of a native <select>
    expect(document.querySelector("select")).toBeNull();
    const iconTrigger = screen.getByRole("combobox", { name: /icon/i });
    fireEvent.click(iconTrigger);
    fireEvent.click(screen.getByRole("option", { name: /flight \/ airport/i }));

    fireEvent.click(screen.getByRole("button", { name: /create service/i }));

    await waitFor(() => {
      expect(mockCreateService).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Travel Insurance",
          provider: "SafetyWing",
          href: "https://safetywing.com/nomad-insurance",
          description: "Medical coverage for travelers",
          icon: "plane",
        })
      );
    });
  });

  it("toggles active status for an existing service", async () => {
    render(<TravelServicesManagementView />);

    const deactivateBtn = screen.getByRole("button", { name: /deactivate/i });
    fireEvent.click(deactivateBtn);

    await waitFor(() => {
      expect(mockUpdateService).toHaveBeenCalledWith({
        id: "ts-1",
        isActive: false,
      });
    });
  });

  it("reorders services using Move down button", async () => {
    render(<TravelServicesManagementView />);

    const moveDownBtn = screen.getByRole("button", {
      name: /move hotels & flights down/i,
    });
    fireEvent.click(moveDownBtn);

    await waitFor(() => {
      expect(mockUpdateService).toHaveBeenCalledWith({
        id: "ts-1",
        displayOrder: 2,
      });
    });
  });

  it("requires confirmation before deleting a service", async () => {
    render(<TravelServicesManagementView />);

    const deleteBtn = screen.getByRole("button", {
      name: /delete hotels & flights/i,
    });
    fireEvent.click(deleteBtn);

    const confirmBtn = screen.getByRole("button", { name: /confirm delete/i });
    expect(confirmBtn).toBeInTheDocument();
    expect(mockDeleteService).not.toHaveBeenCalled();

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockDeleteService).toHaveBeenCalledWith("ts-1");
    });
  });
});
