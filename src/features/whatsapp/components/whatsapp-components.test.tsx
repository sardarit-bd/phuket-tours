import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { FloatingWhatsAppButton } from "./floating-whatsapp-button";
import { TourWhatsAppEnquiryButton } from "./tour-whatsapp-enquiry-button";
import { BookingWhatsAppContactButton } from "./booking-whatsapp-contact-button";
import * as whatsappApi from "../api/whatsapp-api";

vi.mock("../api/whatsapp-api", () => ({
  useGetPublicWhatsAppConfigQuery: vi.fn(),
}));

const mockQuery = vi.mocked(whatsappApi.useGetPublicWhatsAppConfigQuery);

const baseConfig = {
  businessNumber: "8801712345678",
  floatingButtonEnabled: true,
  tourEnquiryEnabled: true,
  bookingConfirmationEnabled: true,
  defaultWelcomeMessage: "Hello! Welcome to PhuketTours.",
  tourEnquiryTemplate: "Hello, I am interested in the {{tourName}}.",
  bookingConfirmationTemplate:
    "Booking Ref: {{bookingReference}} | Tour: {{tourName}} | Date: {{tourDate}}",
};

describe("Public WhatsApp Components (ON / OFF / Missing Config)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("FloatingWhatsAppButton renders with encoded welcome URL when ON and hides when OFF", () => {
    mockQuery.mockReturnValue({ data: { success: true, data: baseConfig } } as any);
    const { rerender } = render(<FloatingWhatsAppButton />);
    const link = screen.getByRole("link", { name: /chat with us on whatsapp/i });
    expect(link).toHaveAttribute(
      "href",
      "https://wa.me/8801712345678?text=Hello!%20Welcome%20to%20PhuketTours."
    );

    mockQuery.mockReturnValue({
      data: { success: true, data: { ...baseConfig, floatingButtonEnabled: false } },
    } as any);
    rerender(<FloatingWhatsAppButton />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("TourWhatsAppEnquiryButton renders with tour name when ON and hides when OFF", () => {
    mockQuery.mockReturnValue({ data: { success: true, data: baseConfig } } as any);
    const { rerender } = render(
      <TourWhatsAppEnquiryButton tourName="Phi Phi Island Speedboat Tour" />
    );
    const link = screen.getByRole("link", {
      name: /enquire about phi phi island speedboat tour on whatsapp/i,
    });
    expect(link).toHaveAttribute(
      "href",
      "https://wa.me/8801712345678?text=Hello%2C%20I%20am%20interested%20in%20the%20Phi%20Phi%20Island%20Speedboat%20Tour."
    );

    mockQuery.mockReturnValue({
      data: { success: true, data: { ...baseConfig, tourEnquiryEnabled: false } },
    } as any);
    rerender(<TourWhatsAppEnquiryButton tourName="Phi Phi Island Speedboat Tour" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("BookingWhatsAppContactButton renders with reference, tour, and date when ON and hides when OFF", () => {
    mockQuery.mockReturnValue({ data: { success: true, data: baseConfig } } as any);
    const { rerender } = render(
      <BookingWhatsAppContactButton
        bookingReference="PT-12345"
        tourName="James Bond Island"
        tourDate="December 30, 2026"
      />
    );
    const link = screen.getByRole("link", {
      name: /contact us on whatsapp about your booking/i,
    });
    expect(link).toHaveAttribute(
      "href",
      "https://wa.me/8801712345678?text=Booking%20Ref%3A%20PT-12345%20%7C%20Tour%3A%20James%20Bond%20Island%20%7C%20Date%3A%20December%2030%2C%202026"
    );

    mockQuery.mockReturnValue({
      data: { success: true, data: { ...baseConfig, bookingConfirmationEnabled: false } },
    } as any);
    rerender(
      <BookingWhatsAppContactButton
        bookingReference="PT-12345"
        tourName="James Bond Island"
        tourDate="December 30, 2026"
      />
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("all buttons stay hidden when businessNumber is missing or invalid", () => {
    mockQuery.mockReturnValue({
      data: { success: true, data: { ...baseConfig, businessNumber: "" } },
    } as any);
    render(
      <>
        <FloatingWhatsAppButton />
        <TourWhatsAppEnquiryButton tourName="Phi Phi" />
        <BookingWhatsAppContactButton bookingReference="PT-1" tourName="Phi Phi" />
      </>
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
