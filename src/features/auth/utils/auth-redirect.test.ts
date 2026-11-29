import { describe, it, expect, beforeEach } from "vitest";
import {
  buildAuthHref,
  clearStoredAuthRedirect,
  getStoredAuthRedirect,
  isCustomerAllowedRedirect,
  sanitizeInternalRedirect,
  saveAuthRedirect,
} from "./auth-redirect";

describe("auth-redirect utilities", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("preserves safe internal checkout redirects with query params", () => {
    const checkoutUrl = "/checkout?tourId=atv-123&type=atv&date=2026-12-01";
    expect(sanitizeInternalRedirect(checkoutUrl)).toBe(checkoutUrl);
    expect(buildAuthHref("/sign-up", checkoutUrl)).toBe(
      `/sign-up?redirect=${encodeURIComponent(checkoutUrl)}`
    );
    expect(buildAuthHref("/sign-in", checkoutUrl)).toBe(
      `/sign-in?redirect=${encodeURIComponent(checkoutUrl)}`
    );
  });

  it("rejects external, protocol-relative, backslash, and auth-loop redirects", () => {
    expect(sanitizeInternalRedirect("https://evil.com/phish")).toBeNull();
    expect(sanitizeInternalRedirect("//evil.com/phish")).toBeNull();
    expect(sanitizeInternalRedirect("/\\evil.com")).toBeNull();
    expect(sanitizeInternalRedirect("javascript:alert(1)")).toBeNull();
    expect(sanitizeInternalRedirect("/sign-in?redirect=/checkout")).toBeNull();
    expect(sanitizeInternalRedirect("/sign-up")).toBeNull();
    expect(buildAuthHref("/sign-up", "https://evil.com")).toBe("/sign-up");
  });

  it("blocks admin/staff/agent portals for customer redirects", () => {
    expect(isCustomerAllowedRedirect("/checkout?tourId=123")).toBe(true);
    expect(isCustomerAllowedRedirect("/dashboard")).toBe(true);
    expect(isCustomerAllowedRedirect("/dashboard/admin/tours")).toBe(false);
    expect(isCustomerAllowedRedirect("/dashboard/staff/bookings")).toBe(false);
    expect(isCustomerAllowedRedirect("/dashboard/agent")).toBe(false);
  });

  it("persists and clears safe redirect in sessionStorage across refresh", () => {
    const checkoutUrl = "/checkout?tourId=atv-999";
    saveAuthRedirect(checkoutUrl);
    expect(getStoredAuthRedirect()).toBe(checkoutUrl);
    clearStoredAuthRedirect();
    expect(getStoredAuthRedirect()).toBeNull();
  });
});
