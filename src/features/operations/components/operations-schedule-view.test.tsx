import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { Provider } from "react-redux";
import { makeStore } from "@/store";
import { OperationsScheduleView } from "./operations-schedule-view";
import * as adminApiModule from "@/features/admin/api/admin-api";

vi.mock("@/features/admin/api/admin-api", async () => {
  const actual = await vi.importActual<any>("@/features/admin/api/admin-api");
  return {
    ...actual,
    useGetOperationsScheduleQuery: vi.fn(),
    useUpdateStaffBookingFulfillmentStatusMutation: vi.fn(),
    useUpdateBookingFulfillmentStatusMutation: vi.fn(),
  };
});

const mockScheduleData = {
  data: {
    dateRange: {
      startDate: "2026-11-25",
      endDate: "2026-11-25",
    },
    totalGroups: 1,
    totalBookings: 1,
    totalPassengers: 2,
    groups: [
      {
        travelDate: "2026-11-25",
        serviceId: "srv-phi-phi",
        serviceTitle: "Phi Phi Early Bird Tour",
        departureTime: "07:00 AM",
        totalBookings: 1,
        totalAdults: 2,
        totalChildren: 0,
        totalInfants: 0,
        totalPassengers: 2,
        capacity: 30,
        remainingCapacity: 28,
        pickupLocations: ["Patong Merlin Resort"],
        bookings: [
          {
            id: "b-test-1",
            bookingRef: "BK-7788",
            customerName: "Carl Simpson",
            customerPhone: "+66819998888",
            adults: 2,
            children: 0,
            infants: 0,
            totalGuests: 2,
            pickupLocation: "Patong Merlin Resort",
            specialInstructions: "VIP seating request",
            status: "CONFIRMED",
            fulfillmentStatus: "NOT_STARTED",
            travelDate: "2026-11-25",
            departureTime: "07:00 AM",
          },
        ],
      },
    ],
  },
};

describe("OperationsScheduleView", () => {
  const mockRefetch = vi.fn();
  const mockUpdateStaffFulfillment = vi.fn().mockReturnValue({ unwrap: () => Promise.resolve({}) });
  const mockUpdateAdminFulfillment = vi.fn().mockReturnValue({ unwrap: () => Promise.resolve({}) });
  let store: ReturnType<typeof makeStore>;

  const renderView = (portal: "staff" | "admin" = "staff") => {
    return render(
      <Provider store={store}>
        <OperationsScheduleView portal={portal} />
      </Provider>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    store = makeStore();
    vi.mocked(adminApiModule.useGetOperationsScheduleQuery).mockReturnValue({
      data: mockScheduleData as any,
      isLoading: false,
      isFetching: false,
      refetch: mockRefetch,
    } as any);

    vi.mocked(adminApiModule.useUpdateStaffBookingFulfillmentStatusMutation).mockReturnValue([
      mockUpdateStaffFulfillment as any,
      { isLoading: false } as any,
    ]);

    vi.mocked(adminApiModule.useUpdateBookingFulfillmentStatusMutation).mockReturnValue([
      mockUpdateAdminFulfillment as any,
      { isLoading: false } as any,
    ]);
  });

  it("renders schedule headers, tour title, departure time, and passenger groups", () => {
    renderView("staff");

    expect(screen.getByText("Operations Schedule")).toBeInTheDocument();
    expect(screen.getByText("Phi Phi Early Bird Tour")).toBeInTheDocument();
    expect(screen.getByText(/07:00 AM/i)).toBeInTheDocument();
    expect(screen.getByText(/Carl Simpson/i)).toBeInTheDocument();
    expect(screen.getByText("BK-7788")).toBeInTheDocument();
    expect(screen.getByText("Patong Merlin Resort")).toBeInTheDocument();
    expect(screen.getByText(/VIP seating request/i)).toBeInTheDocument();
  });

  it("allows staff to trigger fulfillment update without assignment barriers", async () => {
    renderView("staff");

    const startButton = screen.getByRole("button", { name: "Start" });
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(mockUpdateStaffFulfillment).toHaveBeenCalledWith({
        bookingId: "b-test-1",
        fulfillmentStatus: "IN_PROGRESS",
        notes: "Operational status updated to IN_PROGRESS from staff schedule view",
      });
    });
  });

  it("opens the Daily Manifest modal when print button is clicked", () => {
    renderView("staff");

    const printButton = screen.getByRole("button", { name: /Print Daily Manifest/i });
    fireEvent.click(printButton);

    expect(screen.getByText("PhuketTours Daily Manifest")).toBeInTheDocument();
  });

  it("allows selecting past dates in custom range and queries operations schedule", async () => {
    renderView("staff");

    // Switch to Custom Range
    const customRangeButton = screen.getByRole("button", { name: "Custom Range" });
    fireEvent.click(customRangeButton);

    // Verify Custom Date Pickers render
    const fromTrigger = screen.getByTestId("schedule-from-date-trigger");
    const toTrigger = screen.getByTestId("schedule-to-date-trigger");
    expect(fromTrigger).toBeInTheDocument();
    expect(toTrigger).toBeInTheDocument();

    // Open from-date picker
    fireEvent.click(fromTrigger);

    // Nov 19, 2026 should be enabled (not disabled)
    const nov19Day = screen.getByTestId("schedule-from-date-day-2026-11-19");
    expect(nov19Day).not.toBeDisabled();

    // Select Nov 19, 2026
    fireEvent.click(nov19Day);

    // Verify useGetOperationsScheduleQuery called with updated dates
    await waitFor(() => {
      expect(adminApiModule.useGetOperationsScheduleQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: "2026-11-19",
        }),
        expect.anything()
      );
    });
  });
});
