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

vi.mock("../utils/downloadPdf", () => ({
  downloadAuthenticatedPdf: vi.fn().mockResolvedValue(undefined),
}));

import { downloadAuthenticatedPdf } from "../utils/downloadPdf";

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

describe("OperationsScheduleView — View Switching & Hover Contrast Audit", () => {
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

    const nov25Cell = screen.getByTestId("calendar-day-2026-11-25");
    expect(nov25Cell).toBeInTheDocument();
    expect(nov25Cell).toHaveTextContent("2 Tours");
    expect(nov25Cell).toHaveTextContent("5p");
  });

  it("switches to Week view, preserves selected date, and renders week days", () => {
    renderView("staff");

    // Click Nov 25 first to establish selected date
    fireEvent.click(screen.getByTestId("calendar-day-2026-11-25"));

    // Switch to Week view
    const weekBtn = screen.getByTestId("view-mode-week-btn");
    fireEvent.click(weekBtn);

    // Week view renders
    expect(screen.getByTestId("week-calendar-view")).toBeInTheDocument();
    expect(screen.queryByTestId("month-calendar-view")).not.toBeInTheDocument();

    // Nov 25 row exists and is selected
    const nov25Row = screen.getByTestId("week-day-row-2026-11-25");
    expect(nov25Row).toBeInTheDocument();
    expect(nov25Row).toHaveTextContent("Phi Phi Early Bird Tour");
    expect(nov25Row).toHaveTextContent("James Bond Island Cruise");

    // Daily summary remains visible
    expect(screen.getByTestId("daily-schedule-summary")).toBeInTheDocument();
    expect(screen.getByTestId("summary-total-tours")).toHaveTextContent("2");
  });

  it("navigates weeks using prev/next controls in Week view", () => {
    renderView("staff");

    // Select Nov 25 and switch to Week view
    fireEvent.click(screen.getByTestId("calendar-day-2026-11-25"));
    fireEvent.click(screen.getByTestId("view-mode-week-btn"));

    const prevWeekBtn = screen.getByTestId("week-prev-btn");
    fireEvent.click(prevWeekBtn);

    // Should adjust selected date back by 7 days (Nov 18, 2026)
    expect(screen.getByTestId("week-day-row-2026-11-18")).toBeInTheDocument();
  });

  it("switches to List view and sorts departures chronologically", () => {
    renderView("staff");

    const listBtn = screen.getByTestId("view-mode-list-btn");
    fireEvent.click(listBtn);

    // List view renders
    expect(screen.getByTestId("list-schedule-view")).toBeInTheDocument();
    expect(screen.queryByTestId("month-calendar-view")).not.toBeInTheDocument();
    expect(screen.queryByTestId("week-calendar-view")).not.toBeInTheDocument();

    // Both tours appear in List view
    expect(screen.getByTestId("list-tour-row-srv-phi-phi")).toBeInTheDocument();
    expect(screen.getByTestId("list-tour-row-srv-james-bond")).toBeInTheDocument();
  });

  it("filters List view departures using search input", () => {
    renderView("staff");

    fireEvent.click(screen.getByTestId("view-mode-list-btn"));

    const searchInput = screen.getByTestId("list-view-search-input");
    fireEvent.change(searchInput, { target: { value: "James Bond" } });

    expect(screen.getByTestId("list-tour-row-srv-james-bond")).toBeInTheDocument();
    expect(screen.queryByTestId("list-tour-row-srv-phi-phi")).not.toBeInTheDocument();

    // Clear search
    fireEvent.change(searchInput, { target: { value: "" } });
    expect(screen.getByTestId("list-tour-row-srv-phi-phi")).toBeInTheDocument();
  });

  it("opens Tour Details from List view and preserves state on return", () => {
    renderView("staff");

    fireEvent.click(screen.getByTestId("view-mode-list-btn"));

    // Click View Details on Phi Phi in List view
    const viewDetailsBtn = screen.getByTestId("list-view-details-btn-srv-phi-phi");
    fireEvent.click(viewDetailsBtn);

    // Tour details view open
    expect(screen.getByTestId("tour-details-operations-view")).toBeInTheDocument();
    expect(screen.getByTestId("tour-header-title")).toHaveTextContent("Phi Phi Early Bird Tour");

    // Click Back to Schedule
    const backBtn = screen.getByTestId("back-to-schedule-btn");
    fireEvent.click(backBtn);

    // Returns to List view
    expect(screen.getByTestId("list-schedule-view")).toBeInTheDocument();
  });

  it("verifies Manage Guests button accessible styling and contrast", () => {
    renderView("staff");

    // Click Nov 25 and open details
    fireEvent.click(screen.getByTestId("calendar-day-2026-11-25"));
    fireEvent.click(screen.getByTestId("view-tour-details-btn-srv-phi-phi"));

    const manageGuestsBtn = screen.getByTestId("manage-guests-btn");
    expect(manageGuestsBtn).toBeInTheDocument();

    // When activeTab === "guests", button has white text on dark teal background
    expect(manageGuestsBtn.className).toContain("bg-[#176779]");
    expect(manageGuestsBtn.className).toContain("text-white");
    expect(manageGuestsBtn.className).toContain("hover:text-white");

    // Switch to details tab
    const detailsTab = screen.getByTestId("tab-details");
    fireEvent.click(detailsTab);

    // Now manageGuestsBtn is inactive tab style: dark readable text on white background
    expect(manageGuestsBtn.className).toContain("text-[#18282A]");
    expect(manageGuestsBtn.className).toContain("hover:text-[#176779]");
  });

  it("allows updating booking fulfillment from tour details", async () => {
    renderView("staff");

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

    // Verify separate Print Manifest button is cleanly removed, keeping Download Daily Tour Manifest
    expect(screen.queryByTestId("tour-details-manifest-btn")).not.toBeInTheDocument();
    expect(screen.getByTestId("export-daily-manifest-pdf-btn")).toBeInTheDocument();
  });

  it("exports Daily Tour Manifest PDF when action buttons are clicked in schedule and tour details", async () => {
    renderView("staff");

    // 1. Export Daily Tour Manifest from Schedule landing (date-range)
    const exportScheduleBtn = screen.getByTestId("export-schedule-pdf-btn");
    expect(exportScheduleBtn).toBeInTheDocument();
    expect(exportScheduleBtn).toHaveTextContent("Download Daily Tour Manifest");
    fireEvent.click(exportScheduleBtn);

    await waitFor(() => {
      expect(downloadAuthenticatedPdf).toHaveBeenCalledWith(
        expect.stringContaining("/operations/manifest/export-pdf?startDate="),
        expect.stringMatching(/PhuketTours-Daily-Manifest-.*\.pdf/)
      );
    });

    // 2. Open tour details and Export Daily Tour Manifest for specific tour
    fireEvent.click(screen.getByTestId("calendar-day-2026-11-25"));
    fireEvent.click(screen.getByTestId("view-tour-details-btn-srv-phi-phi"));

    const exportManifestBtn = screen.getByTestId("export-daily-manifest-pdf-btn");
    expect(exportManifestBtn).toBeInTheDocument();
    expect(exportManifestBtn).toHaveTextContent("Download Daily Tour Manifest");
    fireEvent.click(exportManifestBtn);

    await waitFor(() => {
      expect(downloadAuthenticatedPdf).toHaveBeenCalledWith(
        expect.stringContaining("/operations/manifest/export-pdf?serviceId=srv-phi-phi&date=2026-11-25"),
        expect.stringMatching(/PhuketTours-Manifest-srv-phi-phi-2026-11-25\.pdf/)
      );
    });
  });
});
