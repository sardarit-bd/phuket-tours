import { describe, it, expect } from "vitest";
import {
  buildPublicUrl,
  buildTourUrl,
  buildCategoryUrl,
  buildWhatsAppShareUrl,
  buildTourShareMessage,
  buildCategoryShareMessage,
} from "./whatsapp";

describe("whatsapp share & public URL utilities", () => {
  const PROD_BASE = "https://www.qbictravel.com";

  describe("buildPublicUrl", () => {
    it("joins base URL and path without duplicate slashes", () => {
      expect(buildPublicUrl("/tours/123", `${PROD_BASE}/`)).toBe(
        "https://www.qbictravel.com/tours/123"
      );
      expect(buildPublicUrl("///tours//123", `${PROD_BASE}///`)).toBe(
        "https://www.qbictravel.com/tours/123"
      );
      expect(buildPublicUrl("tours/123", PROD_BASE)).toBe(
        "https://www.qbictravel.com/tours/123"
      );
    });

    it("preserves query strings cleanly", () => {
      expect(buildPublicUrl("/tours?category=jet-ski", `${PROD_BASE}/`)).toBe(
        "https://www.qbictravel.com/tours?category=jet-ski"
      );
    });

    it("replaces raw public server IP addresses with the canonical production domain", () => {
      expect(buildCategoryUrl("jet-ski", "https://72.61.112.137")).toBe(
        "https://www.qbictravel.com/tours?category=jet-ski"
      );
      expect(buildTourUrl("tour-123", "http://72.61.112.137:3003")).toBe(
        "https://www.qbictravel.com/tours/tour-123"
      );
    });

    it("preserves localhost and 127.0.0.1 for local development", () => {
      expect(buildCategoryUrl("jet-ski", "http://localhost:3000")).toBe(
        "http://localhost:3000/tours?category=jet-ski"
      );
      expect(buildCategoryUrl("jet-ski", "http://127.0.0.1:3000")).toBe(
        "http://127.0.0.1:3000/tours?category=jet-ski"
      );
    });

    it("preserves a custom configured domain", () => {
      expect(buildCategoryUrl("jet-ski", "https://staging.qbictravel.com/")).toBe(
        "https://staging.qbictravel.com/tours?category=jet-ski"
      );
    });
  });

  describe("buildTourUrl", () => {
    it("builds canonical tour URL", () => {
      expect(buildTourUrl("tour-uuid-123", PROD_BASE)).toBe(
        "https://www.qbictravel.com/tours/tour-uuid-123"
      );
    });
  });

  describe("buildCategoryUrl", () => {
    it("builds category filtered URL", () => {
      expect(buildCategoryUrl("jet-ski", PROD_BASE)).toBe(
        "https://www.qbictravel.com/tours?category=jet-ski"
      );
    });

    it("encodes special characters in category slugs", () => {
      expect(buildCategoryUrl("snorkeling & diving", PROD_BASE)).toBe(
        "https://www.qbictravel.com/tours?category=snorkeling%20%26%20diving"
      );
    });
  });

  describe("buildWhatsAppShareUrl", () => {
    it("constructs properly encoded wa.me URL", () => {
      const url = buildCategoryUrl("jet-ski", PROD_BASE);
      const message = buildCategoryShareMessage("Jet Ski & Water Sports");
      const waUrl = buildWhatsAppShareUrl(message, url);

      expect(waUrl.startsWith("https://wa.me/?text=")).toBe(true);
      const decoded = decodeURIComponent(waUrl.replace("https://wa.me/?text=", ""));
      expect(decoded).toBe(
        "Explore Jet Ski & Water Sports tours on PhuketTours: https://www.qbictravel.com/tours?category=jet-ski"
      );
    });

    it("encodes ampersands, quotes, and spaces in tour messages", () => {
      const url = buildTourUrl("abc-123", PROD_BASE);
      const message = buildTourShareMessage('Phi Phi "VIP" & Maya Bay');
      const waUrl = buildWhatsAppShareUrl(message, url);

      expect(waUrl).not.toContain(" ");
      expect(waUrl).not.toContain("&Maya");
      const decoded = decodeURIComponent(waUrl.replace("https://wa.me/?text=", ""));
      expect(decoded).toContain('Phi Phi "VIP" & Maya Bay');
      expect(decoded).toContain("https://www.qbictravel.com/tours/abc-123");
    });
  });
});
