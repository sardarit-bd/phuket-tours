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

    // Travel Date should be formatted as Nov 19, 2026 in SingleDatePicker
    const dateInput = screen.getByTestId("edit-travel-date-input");
    expect(dateInput).toBeInTheDocument();
    expect(dateInput).toHaveTextContent("2026-11-19");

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

  it("renders Jet Ski model, independent Jet Ski quantity and riders (no Adults/Children/Infants), updates pricing and submits packageQuantity", async () => {
    vi.mocked(adminApi.useGetAdminServiceByIdQuery).mockReturnValue({
      data: {
        data: {
          id: "srv-jetski",
          name: "Jet Ski Island Safari",
          pricingType: "PER_PACKAGE",
          metadata: { editorType: "JETSKI" },
          packages: [
            {
              id: "pkg-yamaha",
              name: "Yamaha VX Deluxe (6 Islands)",
              sellingPrice: 6900,
              duration: "4 Hours",
              minPax: 1,
              maxCapacity: 2,
              isActive: true,
            },
            {
              id: "pkg-seadoo",
              name: "Sea-Doo GTI 130",
              sellingPrice: 7500,
              duration: "4 Hours",
              minPax: 1,
              maxCapacity: 2,
              isActive: true,
            },
          ],
          timeSlots: [
            { id: "slot-am", name: "Morning Session", departureTime: "09:00 AM", isActive: true },
          ],
          pickupZones: [
            {
              id: "zone-patong",
              zoneName: "Patong",
              surchargeAmount: 0,
              hasPrivateTransfer: true,
              privateTransferCharge: 1600,
              isActive: true,
            },
          ],
        },
      },
      isLoading: false,
    } as any);

    const jetskiBooking: any = {
      ...MOCK_BOOKING,
      id: "bkg-jetski-1",
      basePrice: 6900,
      finalPrice: 6900,
      currency: "THB",
      packageId: "pkg-yamaha",
      packageQuantity: 1,
      timeSlotId: "slot-am",
      pickupZoneId: "zone-patong",
      notes: "Travel Date: 2026-12-15 | Guests: 2 Adults | Pickup: Patong Resort (Room 405)",
      payments: [{ id: "pay-1", amount: 6900, status: "VERIFIED", currency: "THB" }],
      service: { id: "srv-jetski", name: "Jet Ski Island Safari", type: "TOUR" },
      availability: { id: "avail-js", date: "2026-12-15T00:00:00.000Z" },
    };

    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={jetskiBooking}
        onSuccess={mockOnSuccess}
      />
    );

    // Must show Jet Ski controls and NOT General Tour Adults/Children/Infants
    expect(screen.getByTestId("amend-jetski-controls")).toBeInTheDocument();
    expect(screen.queryByTestId("amend-adults-count")).not.toBeInTheDocument();
    expect(screen.queryByTestId("amend-children-count")).not.toBeInTheDocument();
    expect(screen.queryByTestId("amend-infants-count")).not.toBeInTheDocument();

    // Existing saved values loaded
    expect(screen.getByTestId("amend-jetski-quantity-count")).toHaveTextContent("1");
    expect(screen.getByTestId("amend-riders-count")).toHaveTextContent("2");
    expect(screen.getByDisplayValue("Patong Resort")).toBeInTheDocument();
    expect(screen.getByDisplayValue("405")).toBeInTheDocument();

    // Increase Jet Ski quantity from 1 to 2 -> total becomes 13,800, additional due = 6,900
    fireEvent.click(screen.getByTestId("amend-jetski-quantity-increment"));
    expect(screen.getByTestId("amend-jetski-quantity-count")).toHaveTextContent("2");
    expect(screen.getByTestId("amend-updated-total")).toHaveTextContent("13,800");
    expect(screen.getByTestId("amend-projected-additional-due")).toHaveTextContent("6,900");

    // Increase riders independently from 2 to 3 -> total MUST stay 13,800 (riders do not multiply vehicle price)
    fireEvent.click(screen.getByTestId("amend-riders-increment"));
    expect(screen.getByTestId("amend-riders-count")).toHaveTextContent("3");
    expect(screen.getByTestId("amend-updated-total")).toHaveTextContent("13,800");

    // Submit and verify packageQuantity & riders sent
    fireEvent.click(screen.getByTestId("amend-booking-submit-btn"));

    await waitFor(() => {
      expect(mockAmendStaffBooking).toHaveBeenCalledWith(
        expect.objectContaining({
          bookingId: "bkg-jetski-1",
          packageId: "pkg-yamaha",
          packageQuantity: 2,
          adults: 3,
          children: 0,
          infants: 0,
          pickupLocation: "Patong Resort (Room 405)",
        })
      );
    });
  });

  it("renders AquaThrill boat variants and passenger counter without Jet Ski quantity controls", () => {
    vi.mocked(adminApi.useGetAdminServiceByIdQuery).mockReturnValue({
      data: {
        data: {
          id: "srv-aqua",
          name: "AquaThrill Private Speedboat",
          pricingType: "PER_PACKAGE",
          metadata: { editorType: "AQUATHRILL" },
          packages: [
            {
              id: "pkg-boat-1",
              name: "Half Day Charter (4 Hours)",
              sellingPrice: 18000,
              duration: "4 Hours",
              minPax: 1,
              maxCapacity: 8,
              isActive: true,
            },
          ],
          timeSlots: [
            { id: "slot-1", name: "Morning Charter", departureTime: "08:30 AM", isActive: true },
          ],
          pickupZones: [],
        },
      },
      isLoading: false,
    } as any);

    const aquaBooking: any = {
      ...MOCK_BOOKING,
      id: "bkg-aqua-1",
      basePrice: 18000,
      finalPrice: 18000,
      packageId: "pkg-boat-1",
      notes: "Travel Date: 2026-12-20 | Guests: 5 Adults | Pickup: Kata Hotel (Room 12)",
      service: { id: "srv-aqua", name: "AquaThrill Private Speedboat", type: "TOUR" },
    };

    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={aquaBooking}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByTestId("amend-aquathrill-controls")).toBeInTheDocument();
    expect(screen.queryByTestId("amend-jetski-quantity-count")).not.toBeInTheDocument();
    expect(screen.queryByTestId("amend-adults-count")).not.toBeInTheDocument();
    expect(screen.getByTestId("amend-passengers-count")).toHaveTextContent("5");
    expect(screen.getByText(/Speedboat Variant \/ Charter Duration/i)).toBeInTheDocument();
  });

  it("renders Sirey Elephants program and Adults/Children/Infants controls with saved values", () => {
    vi.mocked(adminApi.useGetAdminServiceByIdQuery).mockReturnValue({
      data: {
        data: {
          id: "srv-elephants",
          name: "Sirey Elephants Sanctuary",
          pricingType: "PER_PERSON",
          metadata: {
            editorType: "SIREY_ELEPHANTS",
            programs: [
              { id: "prog-2", name: "Program 2: Feed & Bathe", childPrice: 2500 },
            ],
          },
          packages: [
            {
              id: "prog-2",
              name: "Program 2: Feed & Bathe",
              sellingPrice: 3000,
              duration: "Half Day",
              minPax: 1,
              maxCapacity: 20,
              isActive: true,
            },
          ],
          timeSlots: [
            { id: "slot-el", name: "Morning", departureTime: "08:00 AM", isActive: true },
          ],
          pickupZones: [],
        },
      },
      isLoading: false,
    } as any);

    const elephantBooking: any = {
      ...MOCK_BOOKING,
      id: "bkg-elephants-1",
      basePrice: 8500,
      finalPrice: 8500,
      packageId: "prog-2",
      notes: "Travel Date: 2026-12-22 | Guests: 2 Adults, 1 Child, 1 Infant | Pickup: Kamala Villa (Room 8)",
      service: { id: "srv-elephants", name: "Sirey Elephants Sanctuary", type: "TOUR" },
    };

    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={elephantBooking}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByText("Elephant Program")).toBeInTheDocument();
    expect(screen.getByTestId("amend-standard-passenger-controls")).toBeInTheDocument();
    expect(screen.getByTestId("amend-adults-count")).toHaveTextContent("2");
    expect(screen.getByTestId("amend-children-count")).toHaveTextContent("1");
    expect(screen.getByTestId("amend-infants-count")).toHaveTextContent("1");
    expect(screen.getByDisplayValue("Kamala Villa")).toBeInTheDocument();
    expect(screen.getByDisplayValue("8")).toBeInTheDocument();
  });

  it("renders ATV Duration & Booking Configuration (without Jet Ski Model or Children), preselects saved duration, updates preview, and submits durationOptionId with Rider & Passenger quantities", async () => {
    vi.mocked(adminApi.useGetAdminServiceByIdQuery).mockReturnValue({
      data: {
        data: {
          id: "d70efa24-6ac8-4078-b5bd-828aff43248a",
          name: "ATV",
          pricingType: "PER_PACKAGE",
          metadata: {
            editorType: "ATV",
            atvPricingConfig: {
              atvCharterPrice: 1800,
              adultPrice: 1300,
              childPrice: 1100,
              durationOptions: [
                { id: "atv-duration-30m", durationValue: 30, durationUnit: "MINUTES", label: "30 Minutes", driverPrice: 1200, passengerPrice: 900, routeDescription: "Sea View + Jungle", isActive: true },
                { id: "atv-duration-60m", durationValue: 60, durationUnit: "MINUTES", label: "60 Minutes", driverPrice: 1800, passengerPrice: 1300, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
                { id: "atv-duration-90m", durationValue: 1.5, durationUnit: "HOURS", label: "1.5 Hours", driverPrice: 2200, passengerPrice: 1600, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
                { id: "atv-duration-120m", durationValue: 2, durationUnit: "HOURS", label: "2 Hours", driverPrice: 2500, passengerPrice: 2200, routeDescription: "Big Buddha + Sea View + Jungle", isActive: true },
              ],
            },
          },
          packages: [
            { id: "17e5aeb0-6741-4017-b48b-2812c66a8ffe", name: "ATV", sellingPrice: 1300, durationMinutes: 60, minPax: 1, maxCapacity: 2, isActive: true },
          ],
          timeSlots: [],
          pickupZones: [],
        },
      },
      isLoading: false,
    } as any);

    const atvBooking: any = {
      ...MOCK_BOOKING,
      id: "bkg-atv-1",
      serviceId: "d70efa24-6ac8-4078-b5bd-828aff43248a",
      packageId: "17e5aeb0-6741-4017-b48b-2812c66a8ffe",
      packageQuantity: 1,
      adults: 1,
      children: 0,
      infants: 0,
      basePrice: 2100,
      finalPrice: 2100,
      currency: "THB",
      service: { id: "d70efa24-6ac8-4078-b5bd-828aff43248a", name: "ATV", type: "TOUR" },
      metadata: {
        atvPricingSnapshot: {
          durationOptionId: "atv-duration-30m",
          durationLabel: "30 Minutes",
          routeDescription: "Sea View + Jungle",
          atvQuantity: 1,
          atvCharterPrice: 1200,
          adultQuantity: 1,
          adultPrice: 900,
          subtotal: 2100,
        },
      },
    };

    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={atvBooking}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByText(/ATV Duration & Booking Configuration/i)).toBeInTheDocument();
    expect(screen.queryByText(/Jet Ski Model & Safari Package/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId("amend-atv-children-count")).not.toBeInTheDocument();

    const durationSelect = screen.getByTestId("amend-atv-duration-select") as HTMLSelectElement;
    expect(durationSelect.value).toBe("atv-duration-30m");

    // Change duration to 60 Minutes (1,800 + 1,300 = 3,100)
    fireEvent.change(durationSelect, { target: { value: "atv-duration-60m" } });
    expect(screen.getByTestId("amend-atv-duration-preview")).toHaveTextContent("Big Buddha + Sea View + Jungle");
    expect(screen.getByTestId("amend-atv-duration-preview")).toHaveTextContent("3,100");

    fireEvent.submit(screen.getByTestId("universal-booking-edit-form"));

    await waitFor(() => {
      expect(mockAmendStaffBooking).toHaveBeenCalledWith(
        expect.objectContaining({
          bookingId: "bkg-atv-1",
          durationOptionId: "atv-duration-60m",
          riderQuantity: 1,
          passengerQuantity: 1,
          children: 0,
        })
      );
    });
  });

  it("renders Buggy-specific editor (never Jet Ski Model & Safari Package) for BUGGY bookings", () => {
    vi.mocked(adminApi.useGetAdminServiceByIdQuery).mockReturnValue({
      data: {
        data: {
          id: "srv-buggy",
          name: "Phuket Buggy Adventure",
          pricingType: "PER_PACKAGE",
          metadata: { editorType: "BUGGY" },
          packages: [
            { id: "pkg-buggy-1", name: "2-Seater Buggy", sellingPrice: 2400, durationMinutes: 60, minPax: 1, maxCapacity: 2, isActive: true },
          ],
          timeSlots: [],
          pickupZones: [],
        },
      },
      isLoading: false,
    } as any);

    const buggyBooking: any = {
      ...MOCK_BOOKING,
      id: "bkg-buggy-1",
      serviceId: "srv-buggy",
      packageId: "pkg-buggy-1",
      service: { id: "srv-buggy", name: "Phuket Buggy Adventure", type: "TOUR" },
      metadata: {
        buggyPricingSnapshot: {
          buggyQuantity: 1,
          riderQuantity: 1,
          adultPassengerQuantity: 1,
          childPassengerQuantity: 0,
        },
      },
    };

    render(
      <AmendBookingDialog
        isOpen={true}
        onClose={mockOnClose}
        booking={buggyBooking}
        onSuccess={mockOnSuccess}
      />
    );

    expect(screen.getByText("Buggy Model & Package")).toBeInTheDocument();
    expect(screen.getByTestId("amend-buggy-controls")).toBeInTheDocument();
    expect(screen.queryByText(/Jet Ski Model & Safari Package/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId("amend-atv-controls")).not.toBeInTheDocument();
  });
});
