import { describe, it, expect } from "vitest";
import { formatBookingRef } from "./format-booking-ref";

describe("formatBookingRef", () => {
  it("returns bookingNumber when present", () => {
    expect(formatBookingRef("DTP1000", "a1b2c3d4-e5f6-7890-abcd-ef1234567890")).toBe("DTP1000");
  });

  it("falls back to uppercase 8-char UUID prefix when bookingNumber is null or empty", () => {
    expect(formatBookingRef(null, "a1b2c3d4-e5f6-7890-abcd-ef1234567890")).toBe("A1B2C3D4");
    expect(formatBookingRef("", "a1b2c3d4-e5f6-7890-abcd-ef1234567890")).toBe("A1B2C3D4");
    expect(formatBookingRef(undefined, "a1b2c3d4-e5f6-7890-abcd-ef1234567890")).toBe("A1B2C3D4");
  });
});
