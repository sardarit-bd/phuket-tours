import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import * as React from "react";
import { BookingsToolbar, BookingsToolbarProps } from "./bookings-toolbar";

describe("BookingsToolbar Component", () => {
  const defaultProps: BookingsToolbarProps = {
    search: "",
    onSearchChange: vi.fn(),
    bookingStatus: "ALL",
    onBookingStatusChange: vi.fn(),
    paymentStatus: "ALL",
    onPaymentStatusChange: vi.fn(),
    fulfillmentStatus: "ALL",
    onFulfillmentStatusChange: vi.fn(),
    assignedStaffId: "ALL",
    onAssignedStaffIdChange: vi.fn(),
    createdById: "ALL",
    onCreatedByIdChange: vi.fn(),
    agentId: "ALL",
    onAgentIdChange: vi.fn(),
    source: "ALL",
    onSourceChange: vi.fn(),
    travelDate: "",
    onTravelDateChange: vi.fn(),
    staffMembers: [
      {
        id: "staff-1",
        name: "Staff John",
        status: "active",
        email: "john@example.com",
        role: "staff",
        phone: "+6612345678",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
      {
        id: "staff-2",
        name: "Staff Sarah",
        status: "active",
        email: "sarah@example.com",
        role: "staff",
        phone: "+6612345679",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    ],
    agents: [
      {
        id: "agent-1",
        name: "Agent Bob",
        email: "bob@agent.com",
        agentProfile: { agencyName: "Phuket Travels" },
      },
    ],
    statusCounts: { ALL: 10, CONFIRMED: 5, PENDING: 3 },
    onResetFilters: vi.fn(),
    isFiltered: false,
  };

  it("renders status tabs with counts", () => {
    render(<BookingsToolbar {...defaultProps} />);
    expect(screen.getByTestId("status-filter-all")).toBeInTheDocument();
    expect(screen.getByTestId("status-filter-confirmed")).toBeInTheDocument();
    expect(screen.getByTestId("status-filter-pending")).toBeInTheDocument();
  });

  it("renders primary controls: Search, Payment Status, Travel Date, Fulfillment, and More Filters", () => {
    render(<BookingsToolbar {...defaultProps} />);
    expect(screen.getByTestId("bookings-search-input")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-payment-filter")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-travel-date-filter")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-fulfillment-filter")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-more-filters-trigger")).toBeInTheDocument();
  });

  it("toggles the More Filters popover and displays secondary filters", () => {
    render(<BookingsToolbar {...defaultProps} />);
    
    // Popover is initially closed
    expect(screen.queryByTestId("bookings-more-filters-popover")).not.toBeInTheDocument();

    // Click trigger to open
    const trigger = screen.getByTestId("bookings-more-filters-trigger");
    fireEvent.click(trigger);

    expect(screen.getByTestId("bookings-more-filters-popover")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-staff-filter")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-creator-filter")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-source-filter")).toBeInTheDocument();
    expect(screen.getByTestId("bookings-agent-filter")).toBeInTheDocument();

    // Click again to close
    fireEvent.click(trigger);
    expect(screen.queryByTestId("bookings-more-filters-popover")).not.toBeInTheDocument();
  });

  it("displays badge count on More Filters trigger when secondary filters are active", () => {
    render(
      <BookingsToolbar
        {...defaultProps}
        assignedStaffId="staff-1"
        source="AGENT"
      />
    );

    const badge = screen.getByTestId("bookings-active-secondary-badge");
    expect(badge).toBeInTheDocument();
    expect(badge.textContent).toBe("2");
  });

  it("renders reset button when isFiltered is true and calls onResetFilters on click", () => {
    const onResetFilters = vi.fn();
    render(<BookingsToolbar {...defaultProps} isFiltered={true} onResetFilters={onResetFilters} />);

    const resetBtn = screen.getByTestId("bookings-reset-filters-btn");
    expect(resetBtn).toBeInTheDocument();
    fireEvent.click(resetBtn);
    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });
});
