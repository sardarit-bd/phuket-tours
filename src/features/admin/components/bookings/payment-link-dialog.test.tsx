import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { PaymentLinkDialog } from "./payment-link-dialog";
import * as adminApiModule from "@/features/admin/api/admin-api";

describe("PaymentLinkDialog Component", () => {
  it("renders consistent fully paid message and zero outstanding balance for PAID booking even if payments array is empty", () => {
    const mockGenerateLink = vi.fn();
    vi.spyOn(adminApiModule, "useGenerateStaffPaymentLinkMutation").mockReturnValue([
      mockGenerateLink,
      { isLoading: false } as any,
    ]);

    const paidBookingScenario = {
      id: "bkg-screenshot-179",
      status: "CONFIRMED",
      paymentStatus: "PAID",
      currency: "USD",
      basePrice: 179,
      finalPrice: 179,
      customer: {
        name: "Test Customer",
        phone: "+1234567890",
        email: "customer@example.com",
      },
      payments: [], // Empty payments array as in screenshot inconsistency
    };

    render(
      <PaymentLinkDialog
        isOpen={true}
        onClose={vi.fn()}
        booking={paidBookingScenario}
      />
    );

    // Total Booking Price & Total Paid both display $179.00
    expect(screen.getByText("Total Booking Price:")).toBeInTheDocument();
    expect(screen.getByText("Total Paid (Verified):")).toBeInTheDocument();
    const amounts = screen.getAllByText("$179.00");
    expect(amounts).toHaveLength(2);
    
    // Outstanding Balance must show $0.00, not $179.00
    expect(screen.getByText("Outstanding Balance:")).toBeInTheDocument();
    expect(screen.getByText("$0.00")).toBeInTheDocument();

    // Fully paid notification banner must be displayed
    expect(
      screen.getByText("This booking is already paid in full. No additional payment is required.")
    ).toBeInTheDocument();

    // Mutation must NOT have been called
    expect(mockGenerateLink).not.toHaveBeenCalled();
  });

  it("triggers payment link generation and displays link for unpaid booking with positive balance", async () => {
    const mockGenerateLink = vi.fn().mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          data: {
            paymentUrl: "http://localhost:3000/pay/test-token-123",
            expiresAt: "2026-12-01T00:00:00.000Z",
          },
        }),
    });
    vi.spyOn(adminApiModule, "useGenerateStaffPaymentLinkMutation").mockReturnValue([
      mockGenerateLink,
      { isLoading: false } as any,
    ]);

    const unpaidBooking = {
      id: "bkg-unpaid-150",
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
      currency: "USD",
      basePrice: 150,
      finalPrice: 150,
      customer: {
        name: "Alice",
      },
      payments: [],
    };

    render(
      <PaymentLinkDialog
        isOpen={true}
        onClose={vi.fn()}
        booking={unpaidBooking}
      />
    );

    expect(mockGenerateLink).toHaveBeenCalledWith({ bookingId: "bkg-unpaid-150" });
    expect(await screen.findByDisplayValue("http://localhost:3000/pay/test-token-123")).toBeInTheDocument();
  });
});
