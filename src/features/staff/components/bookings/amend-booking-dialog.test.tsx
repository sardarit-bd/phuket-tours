import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AmendBookingDialog } from "./amend-booking-dialog";
import * as adminApi from "@/features/admin/api/admin-api";
import type { StaffBookingRecord } from "@/features/admin/types/admin-bookings";

vi.mock("@/features/admin/api/admin-api", async (importOriginal) => {
  const actual = await importOriginal<typeof adminApi>();
  return {
    ...actual,
    useAmendStaffBookingMutation: vi.fn(),
    useGetAdminServiceByIdQuery: vi.fn(() => ({ data: undefined, isLoading: false })),
    useGenerateStaffPaymentLinkMutation: vi.fn(() => [vi.fn(), { isLoading: false }]),
  };
});

const MOCK_BOOKING: StaffBookingRecord = {
  id: "bkg-amend-12345678",
  status: "CONFIRMED",
  fulfillmentStatus: "NOT_STARTED",
  paymentStatus: "UNPAID",
  basePrice: 5000,
  finalPrice: 5000,
  currency: "THB",
  assignedStaffId: "staff-1",
  internalNotes: null,
  notes: "Travel Date: 2026-12-10 | Guests: 2 Adults, 1 Child, 0 Infants | Hotel: Patong Beach Hotel | Special instructions: vegetarian",
  createdAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-20T10:00:00.000Z",
  customer: {
    id: "cust-1",
    name: "John Doe",
    email: "john@example.com",
    phone: "+66 81 234 5678",
  },
  service: {
    id: "srv-1",
    name: "Phi Phi Island Day Trip",
    type: "TOUR",
  },
  availability: {
    id: "avail-1",
    date: "2026-12-10T00:00:00.000Z",
  },
  assignedStaff: {
    id: "staff-1",
    name: "Staff Member",
  },
};

const MOCK_HISTORICAL_BOOKING_WITH_CONCATENATED_NOTES: StaffBookingRecord = {
  ...MOCK_BOOKING,
  id: "bkg-hist-9999",
  availability: null,
  notes: "Travel Date: 2026-11-19 | Guests: 2 Adults | Pickup: Karon Sea Sands Resort",
};

describe("AmendBookingDialog Component", () => {
  const mockAmendStaffBooking = vi.fn();
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockAmendStaffBooking.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ success: true }),
    });
    vi.mocked(adminApi.useAmendStaffBookingMutation).mockReturnValue([
      mockAmendStaffBooking,
      { isLoading: false } as any,
    ]);
  });

  it("renders with initial passenger values and fields correctly parsed", () => {
    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={MOCK_BOOKING}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByText("Edit Booking")).toBeInTheDocument();
    expect(screen.getByDisplayValue("John Doe")).toBeInTheDocument();
    expect(screen.getByDisplayValue("john@example.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("+66 81 234 5678")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Patong Beach Hotel")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Special instructions: vegetarian")).toBeInTheDocument();

    // Verify counter values
    expect(screen.getByTestId("amend-adults-count")).toHaveTextContent("2");
    expect(screen.getByTestId("amend-children-count")).toHaveTextContent("1");
    expect(screen.getByTestId("amend-infants-count")).toHaveTextContent("0");
  });

  it("extracts travel date and pickup correctly from concatenated notes and leaves special notes empty if no extra remarks exist", () => {
    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={MOCK_HISTORICAL_BOOKING_WITH_CONCATENATED_NOTES}
        onSuccess={mockOnSuccess}
      />
    );

    // Travel Date should be 2026-11-19
    const dateInput = screen.getByDisplayValue("2026-11-19");
    expect(dateInput).toBeInTheDocument();

    // Pickup should be Karon Sea Sands Resort
    expect(screen.getByDisplayValue("Karon Sea Sands Resort")).toBeInTheDocument();

    // Special notes should NOT contain Travel Date: 2026-11-19, it should be empty
    const specialNotesInput = screen.getByPlaceholderText("Vegetarian, extra life jackets, etc.");
    expect((specialNotesInput as HTMLInputElement).value).toBe("");
  });

  it("increments and decrements adult count properly without going below 1", () => {
    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={MOCK_BOOKING}
        onSuccess={mockOnSuccess}
      />
    );

    const adultCount = screen.getByTestId("amend-adults-count");
    const minusBtn = screen.getByTestId("amend-adults-decrement");
    const plusBtn = screen.getByTestId("amend-adults-increment");

    expect(adultCount).toHaveTextContent("2");

    // Decrement from 2 -> 1
    fireEvent.click(minusBtn);
    expect(adultCount).toHaveTextContent("1");
    expect(minusBtn).toBeDisabled();

    // Try decrementing below 1
    fireEvent.click(minusBtn);
    expect(adultCount).toHaveTextContent("1");

    // Increment 1 -> 3
    fireEvent.click(plusBtn);
    expect(adultCount).toHaveTextContent("2");
    expect(minusBtn).not.toBeDisabled();
    fireEvent.click(plusBtn);
    expect(adultCount).toHaveTextContent("3");
  });

  it("increments and decrements child and infant count without going below 0", () => {
    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={MOCK_BOOKING}
        onSuccess={mockOnSuccess}
      />
    );

    const childCount = screen.getByTestId("amend-children-count");
    const childMinus = screen.getByTestId("amend-children-decrement");
    const childPlus = screen.getByTestId("amend-children-increment");

    expect(childCount).toHaveTextContent("1");
    fireEvent.click(childMinus);
    expect(childCount).toHaveTextContent("0");
    expect(childMinus).toBeDisabled();

    const infantCount = screen.getByTestId("amend-infants-count");
    const infantMinus = screen.getByTestId("amend-infants-decrement");
    const infantPlus = screen.getByTestId("amend-infants-increment");

    expect(infantCount).toHaveTextContent("0");
    expect(infantMinus).toBeDisabled();
    fireEvent.click(infantPlus);
    expect(infantCount).toHaveTextContent("1");
    expect(infantMinus).not.toBeDisabled();
  });

  it("submits the updated booking amendment with passenger counts and discount", async () => {
    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={MOCK_BOOKING}
        onSuccess={mockOnSuccess}
      />
    );

    // Increment adult to 3
    fireEvent.click(screen.getByTestId("amend-adults-increment"));

    // Enable direct discount
    fireEvent.click(screen.getByText("+ Apply Direct Discount"));

    // Enter discount value and reason
    fireEvent.change(screen.getByTestId("amend-discount-value-input"), {
      target: { value: "15" },
    });
    fireEvent.change(screen.getByTestId("amend-discount-reason-input"), {
      target: { value: "Special partner discount" },
    });

    // Submit form
    fireEvent.click(screen.getByTestId("amend-booking-submit-btn"));

    await waitFor(() => {
      expect(mockAmendStaffBooking).toHaveBeenCalledTimes(1);
      expect(mockAmendStaffBooking).toHaveBeenCalledWith({
        bookingId: "bkg-amend-12345678",
        customerName: "John Doe",
        customerEmail: "john@example.com",
        customerPhone: "+66 81 234 5678",
        travelDate: "2026-12-10",
        adults: 3,
        children: 1,
        infants: 0,
        pickupLocation: "Patong Beach Hotel",
        notes: "Special instructions: vegetarian",
        discount: {
          discountType: "PERCENTAGE",
          discountValue: 15,
          reason: "Special partner discount",
        },
      });
      expect(mockOnSuccess).toHaveBeenCalled();
      expect(screen.getByTestId("amend-success-payment-view")).toBeInTheDocument();
      expect(screen.getByTestId("amend-additional-due-amount")).toBeInTheDocument();
    });

    // Close success view
    fireEvent.click(screen.getByTestId("amend-success-close-btn"));
    expect(mockOnClose).toHaveBeenCalled();
  });
});
