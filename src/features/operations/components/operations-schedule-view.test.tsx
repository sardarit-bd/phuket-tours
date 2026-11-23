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
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    },
    totalGroups: 2,
    totalBookings: 2,
    totalPassengers: 5,
    groups: [
      {
        travelDate: "2026-11-25",
        serviceId: "srv-phi-phi",
        serviceTitle: "Phi Phi Early Bird Tour",
        serviceImage: "https://example.com/phi-phi.png",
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
      {
        travelDate: "2026-11-25",
        serviceId: "srv-james-bond",
        serviceTitle: "James Bond Island Cruise",
        serviceImage: null,
        departureTime: "09:30 AM",
        totalBookings: 1,
        totalAdults: 2,
        totalChildren: 1,
        totalInfants: 0,
        totalPassengers: 3,
        capacity: 25,
        remainingCapacity: 22,
        pickupLocations: ["Kata Beach Resort"],
        bookings: [
          {
            id: "b-test-2",
            bookingRef: "BK-9900",
            customerName: "Alice Wonderland",
            customerPhone: "+66817776666",
            adults: 2,
            children: 1,
            infants: 0,
            totalGuests: 3,
            pickupLocation: "Kata Beach Resort",
            specialInstructions: "Vegetarian meal",
            status: "CONFIRMED",
            fulfillmentStatus: "IN_PROGRESS",
            travelDate: "2026-11-25",
            departureTime: "09:30 AM",
          },
        ],
      },
    ],
  },
};

describe("OperationsScheduleView — Calendar-First Implementation", () => {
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

  it("renders page title, description, view switcher and calendar controls", () => {
    renderView("staff");

    expect(screen.getByTestId("schedule-page-title")).toHaveTextContent("Tour Schedule");
    expect(
      screen.getByText("View your bookings by date. Click a date to see scheduled tours and guest details.")
    ).toBeInTheDocument();
    expect(screen.getByTestId("view-mode-month-btn")).toBeInTheDocument();
    expect(screen.getByTestId("view-mode-week-btn")).toBeInTheDocument();
    expect(screen.getByTestId("view-mode-list-btn")).toBeInTheDocument();
    expect(screen.getByTestId("calendar-today-btn")).toBeInTheDocument();
    expect(screen.getByTestId("calendar-refresh-btn")).toBeInTheDocument();
  });

  it("renders the monthly calendar grid and displays tour badge on date with tours", () => {
    renderView("staff");

    expect(screen.getByTestId("month-calendar-view")).toBeInTheDocument();

    // Check date cell for Nov 25, 2026
    const nov25Cell = screen.getByTestId("calendar-day-2026-11-25");
    expect(nov25Cell).toBeInTheDocument();
    expect(nov25Cell).toHaveTextContent("2 Tours");
    expect(nov25Cell).toHaveTextContent("5p");
  });

  it("navigates months when previous and next buttons are clicked", () => {
    renderView("staff");

    const prevMonthBtn = screen.getByTestId("calendar-prev-month-btn");
    const nextMonthBtn = screen.getByTestId("calendar-next-month-btn");

    fireEvent.click(prevMonthBtn);
    // Should trigger getOperationsScheduleQuery with the new month range
    expect(adminApiModule.useGetOperationsScheduleQuery).toHaveBeenCalled();

    fireEvent.click(nextMonthBtn);
    expect(adminApiModule.useGetOperationsScheduleQuery).toHaveBeenCalled();
  });

  it("updates selected date and renders matching daily tour cards with customer details", () => {
    renderView("staff");

    // Click on Nov 25, 2026 cell
    const nov25Cell = screen.getByTestId("calendar-day-2026-11-25");
    fireEvent.click(nov25Cell);

    // Summary heading shows date
    expect(screen.getByTestId("summary-total-tours")).toHaveTextContent("2");
    expect(screen.getByTestId("summary-total-bookings")).toHaveTextContent("2");
    expect(screen.getByTestId("summary-total-guests")).toHaveTextContent("5");

    // Both tours appear
    expect(screen.getByText("Phi Phi Early Bird Tour")).toBeInTheDocument();
    expect(screen.getByText("James Bond Island Cruise")).toBeInTheDocument();
  });

  it("opens Screen 2 (Tour Details) when View Details is clicked, and can return to Schedule", () => {
    renderView("staff");

    // Click Nov 25
    fireEvent.click(screen.getByTestId("calendar-day-2026-11-25"));

    // Click View Details on Phi Phi tour
    const viewDetailsBtn = screen.getByTestId("view-tour-details-btn-srv-phi-phi");
    fireEvent.click(viewDetailsBtn);

    // Screen 2 is visible
    expect(screen.getByTestId("tour-details-operations-view")).toBeInTheDocument();
    expect(screen.getByTestId("tour-header-title")).toHaveTextContent("Phi Phi Early Bird Tour");
    expect(screen.getByTestId("tour-details-breadcrumbs")).toBeInTheDocument();
    expect(screen.getByText("Carl Simpson")).toBeInTheDocument();
    expect(screen.getByText("BK-7788")).toBeInTheDocument();

    // Tabs are clickable
    const detailsTab = screen.getByTestId("tab-details");
    fireEvent.click(detailsTab);
    expect(screen.getByTestId("tab-content-details")).toBeInTheDocument();

    const transportTab = screen.getByTestId("tab-transport");
    fireEvent.click(transportTab);
    expect(screen.getByTestId("tab-content-transport")).toBeInTheDocument();

    const notesTab = screen.getByTestId("tab-notes");
    fireEvent.click(notesTab);
    expect(screen.getByTestId("tab-content-notes")).toBeInTheDocument();
    expect(screen.getByText("VIP seating request")).toBeInTheDocument();

    // Click Back to Schedule
    const backBtn = screen.getByTestId("back-to-schedule-btn");
    fireEvent.click(backBtn);

    // Returns to Screen 1
    expect(screen.getByTestId("month-calendar-view")).toBeInTheDocument();
  });

  it("allows updating individual booking fulfillment in Tour Details", async () => {
    renderView("staff");

    // Click Nov 25 and open details
    fireEvent.click(screen.getByTestId("calendar-day-2026-11-25"));
    fireEvent.click(screen.getByTestId("view-tour-details-btn-srv-phi-phi"));

    const startBookingBtn = screen.getByTestId("start-booking-btn-b-test-1");
    fireEvent.click(startBookingBtn);

    await waitFor(() => {
      expect(mockUpdateStaffFulfillment).toHaveBeenCalledWith({
        bookingId: "b-test-1",
        fulfillmentStatus: "IN_PROGRESS",
        notes: "Operational status updated to IN_PROGRESS from staff schedule view",
      });
    });
  });

  it("opens Daily Manifest modal when print button is clicked", () => {
    renderView("staff");

    // Click Nov 25
    fireEvent.click(screen.getByTestId("calendar-day-2026-11-25"));

    const printBtn = screen.getByTestId("print-daily-manifest-btn");
    fireEvent.click(printBtn);

    expect(screen.getByText("PhuketTours Daily Manifest")).toBeInTheDocument();
  });
});
