import { describe, it, expect } from "vitest";
import {
  normalizeWhatsAppNumber,
  isValidWhatsAppNumber,
  buildWelcomeMessage,
  buildTourEnquiryMessage,
  buildBookingConfirmationMessage,
  buildWhatsAppClickToChatUrl,
  toFriendlyTemplate,
  fromFriendlyTemplate,
} from "./whatsapp-messages";

describe("whatsapp-messages utilities", () => {
  it("normalizes and validates WhatsApp business numbers", () => {
    expect(normalizeWhatsAppNumber("+66", "081-234-5678")).toBe("66812345678");
    expect(normalizeWhatsAppNumber("66", "66812345678")).toBe("66812345678");
    expect(isValidWhatsAppNumber("66812345678")).toBe(true);
    expect(isValidWhatsAppNumber("12345")).toBe(false);
    expect(isValidWhatsAppNumber("")).toBe(false);
  });

  it("generates tour-specific enquiry messages and handles missing values", () => {
    const msg = buildTourEnquiryMessage(
      "Hello, I am interested in the {{tourName}}.",
      { tourName: "Phi Phi Island Tour" }
    );
    expect(msg).toBe("Hello, I am interested in the Phi Phi Island Tour.");

    const fallback = buildTourEnquiryMessage(null, { tourName: "" });
    expect(fallback).toContain("this Phuket tour");
  });

  it("generates booking confirmation messages with dynamic placeholders and safe fallbacks", () => {
    const msg = buildBookingConfirmationMessage(
      "Ref: {{bookingReference}} | Tour: {{tourName}} | Date: {{tourDate}}",
      {
        bookingReference: "PT-9988AA",
        tourName: "James Bond Island Cruise",
        tourDate: "December 30, 2026",
      }
    );
    expect(msg).toBe("Ref: PT-9988AA | Tour: James Bond Island Cruise | Date: December 30, 2026");

    const partial = buildBookingConfirmationMessage(null, {
      bookingReference: "PT-1234",
      tourName: null,
      tourDate: null,
    });
    expect(partial).toContain("PT-1234");
    expect(partial).toContain("Phuket Tour");
    expect(partial).toContain("Scheduled date");
  });

  it("builds properly URL-encoded Click-to-Chat URLs and returns null when unconfigured", () => {
    const url = buildWhatsAppClickToChatUrl(
      "66812345678",
      buildWelcomeMessage("Hello! Need help & pricing?")
    );
    expect(url).toBe(
      "https://wa.me/66812345678?text=Hello!%20Need%20help%20%26%20pricing%3F"
    );
    expect(buildWhatsAppClickToChatUrl("", "Hello")).toBeNull();
    expect(buildWhatsAppClickToChatUrl("123", "Hello")).toBeNull();
  });

  it("converts between internal tokens and friendly admin editor labels", () => {
    const raw =
      "Booking {{bookingReference}} for {{tourName}} on {{tourDate}}.";
    const friendly = toFriendlyTemplate(raw);
    expect(friendly).toBe(
      "Booking [Booking Reference] for [Tour Name] on [Tour Date]."
    );
    expect(fromFriendlyTemplate(friendly)).toBe(raw);
  });
});
