import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  buildPublicUrl,
  buildTourUrl,
  buildCategoryUrl,
  buildDestinationUrl,
  buildWhatsAppShareUrl,
  buildTourShareMessage,
  buildCategoryShareMessage,
  buildDestinationShareMessage,
} from "./whatsapp";

describe("WhatsApp & Public URL Share Helpers (Env-Configured)", () => {
  const STAGING_BASE = "https://phuket.sardarit.cloud";
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_APP_URL = STAGING_BASE;
  });

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
    if (originalAppUrl === undefined) {
      delete process.env.NEXT_PUBLIC_APP_URL;
    } else {
      process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
    }
  });

  it("builds Tour, Category, and Destination URLs from NEXT_PUBLIC_APP_URL without duplicate slashes", () => {
    expect(buildPublicUrl("/tours/123")).toBe(`${STAGING_BASE}/tours/123`);
    expect(buildPublicUrl("tours/123", `${STAGING_BASE}/`)).toBe(
      `${STAGING_BASE}/tours/123`
    );
    expect(buildTourUrl("tour-uuid-123")).toBe(
      `${STAGING_BASE}/tours/tour-uuid-123`
    );
    expect(buildCategoryUrl("jet-ski")).toBe(
      `${STAGING_BASE}/tours?category=jet-ski`
    );
    expect(buildDestinationUrl("jet-ski-phuket")).toBe(
      `${STAGING_BASE}/tour-destination/jet-ski-phuket/`
    );
  });

  it("prefers NEXT_PUBLIC_SITE_URL over NEXT_PUBLIC_APP_URL when both are set", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://custom.phukettours.example/";
    expect(buildTourUrl("abc")).toBe("https://custom.phukettours.example/tours/abc");
  });

  it("allows localhost for local development", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    expect(buildTourUrl("local-1")).toBe("http://localhost:3000/tours/local-1");
  });

  it("throws a clear configuration error when no public base URL is configured", () => {
    expect(() => buildPublicUrl("/tours/123", "")).toThrow(
      /Public website base URL is not configured/i
    );
  });

  it("throws a clear configuration error when configured with a raw public IP", () => {
    expect(() => buildTourUrl("tour-123", "https://72.61.112.137")).toThrow(
      /cannot be a raw IP address/i
    );
  });

  it("builds properly encoded WhatsApp share URLs for tours, categories, and destinations", () => {
    const tourUrl = buildTourUrl("abc-123");
    const waTour = buildWhatsAppShareUrl(
      buildTourShareMessage("Phi Phi Island Speedboat"),
      tourUrl
    );
    expect(waTour.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(waTour.split("?text=")[1])).toContain(
      `${STAGING_BASE}/tours/abc-123`
    );

    const catUrl = buildCategoryUrl("jet-ski");
    const waCat = buildWhatsAppShareUrl(
      buildCategoryShareMessage("Jet Ski"),
      catUrl
    );
    expect(decodeURIComponent(waCat.split("?text=")[1])).toBe(
      `Explore Jet Ski tours on PhuketTours: ${STAGING_BASE}/tours?category=jet-ski`
    );

    const destUrl = buildDestinationUrl("jet-ski-phuket");
    const waDest = buildWhatsAppShareUrl(
      buildDestinationShareMessage("Jet Ski Phuket"),
      destUrl
    );
    expect(decodeURIComponent(waDest.split("?text=")[1])).toBe(
      `Discover Jet Ski Phuket tours on PhuketTours: ${STAGING_BASE}/tour-destination/jet-ski-phuket/`
    );
  });
});
