import { describe, it, expect } from "vitest";
import {
  ALL_COUNTRIES,
  DEFAULT_COUNTRY_ISO,
  filterCountries,
  resolveCountryFromSavedConfig,
  validateAndNormalizePhone,
} from "./country-codes";

describe("country-codes utilities", () => {
  it("includes all internationally recognized ISO 3166-1 countries with flags and dialing codes", () => {
    expect(ALL_COUNTRIES.length).toBeGreaterThan(200);
    const bd = ALL_COUNTRIES.find((c) => c.iso === "BD");
    const th = ALL_COUNTRIES.find((c) => c.iso === "TH");
    const us = ALL_COUNTRIES.find((c) => c.iso === "US");
    const ca = ALL_COUNTRIES.find((c) => c.iso === "CA");

    expect(bd).toEqual(expect.objectContaining({ iso: "BD", dialCode: "880", flag: "🇧🇩" }));
    expect(th).toEqual(expect.objectContaining({ iso: "TH", dialCode: "66", flag: "🇹🇭" }));
    expect(us?.dialCode).toBe("1");
    expect(ca?.dialCode).toBe("1");
  });

  it("searches by country name, ISO code, and dialing code (with or without +)", () => {
    expect(filterCountries("Bangladesh").some((c) => c.iso === "BD")).toBe(true);
    expect(filterCountries("+880").some((c) => c.iso === "BD")).toBe(true);
    expect(filterCountries("United States").some((c) => c.iso === "US")).toBe(true);
    expect(filterCountries("+1").some((c) => c.iso === "CA")).toBe(true);
    expect(filterCountries("TH").some((c) => c.iso === "TH")).toBe(true);
  });

  it("defaults to Bangladesh (+880) when no number is configured and preserves saved config otherwise", () => {
    const defaultCountry = resolveCountryFromSavedConfig("66", "");
    expect(defaultCountry.iso).toBe(DEFAULT_COUNTRY_ISO);
    expect(defaultCountry.dialCode).toBe("880");

    const savedThai = resolveCountryFromSavedConfig("66", "812345678");
    expect(savedThai.iso).toBe("TH");

    const savedUk = resolveCountryFromSavedConfig("44", "7700900123");
    expect(savedUk.iso).toBe("GB");
  });

  it("validates and normalizes numbers with libphonenumber-js including leading zeros", () => {
    const bd = validateAndNormalizePhone("BD", "01712345678");
    expect(bd.isValid).toBe(true);
    expect(bd.e164Digits).toBe("8801712345678");

    const th = validateAndNormalizePhone("TH", "081 234 5678");
    expect(th.isValid).toBe(true);
    expect(th.e164Digits).toBe("66812345678");

    const invalid = validateAndNormalizePhone("BD", "123");
    expect(invalid.isValid).toBe(false);
  });
});
