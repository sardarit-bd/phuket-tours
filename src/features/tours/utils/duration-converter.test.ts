import { describe, it, expect } from "vitest";
import {
  parseDuration,
  formatFriendlyDuration,
  formatDurationFromMinutes,
  durationToMinutes,
  getDurationCategory,
} from "./duration-converter";
import { formatTourDuration } from "./format-tour-duration";

describe("duration-converter", () => {
  describe("formatFriendlyDuration", () => {
    it("formats days with correct singular and plural", () => {
      expect(formatFriendlyDuration(1, "Days")).toBe("1 Day");
      expect(formatFriendlyDuration(2, "Days")).toBe("2 Days");
      expect(formatFriendlyDuration(3, "Days")).toBe("3 Days");
    });

    it("formats hours with correct singular and plural", () => {
      expect(formatFriendlyDuration(1, "Hours")).toBe("1 Hour");
      expect(formatFriendlyDuration(3, "Hours")).toBe("3 Hours");
      expect(formatFriendlyDuration(6, "Hours")).toBe("6 Hours");
      expect(formatFriendlyDuration(8, "Hours")).toBe("8 Hours");
    });

    it("formats minutes with correct singular and plural", () => {
      expect(formatFriendlyDuration(1, "Minutes")).toBe("1 Minute");
      expect(formatFriendlyDuration(30, "Minutes")).toBe("30 Minutes");
      expect(formatFriendlyDuration(45, "Minutes")).toBe("45 Minutes");
    });
  });

  describe("parseDuration", () => {
    it("parses numeric minutes and converts to human readable units", () => {
      expect(parseDuration(180)).toEqual({ value: 3, unit: "Hours" });
      expect(parseDuration(1440)).toEqual({ value: 1, unit: "Days" });
      expect(parseDuration(2880)).toEqual({ value: 2, unit: "Days" });
      expect(parseDuration(30)).toEqual({ value: 30, unit: "Minutes" });
    });

    it("parses string representations", () => {
      expect(parseDuration("1 Day")).toEqual({ value: 1, unit: "Days" });
      expect(parseDuration("2 Days")).toEqual({ value: 2, unit: "Days" });
      expect(parseDuration("8 Hours")).toEqual({ value: 8, unit: "Hours" });
      expect(parseDuration("30 Minutes")).toEqual({ value: 30, unit: "Minutes" });
      expect(parseDuration("180 min")).toEqual({ value: 3, unit: "Hours" });
    });
  });

  describe("durationToMinutes", () => {
    it("converts days and hours accurately to minutes", () => {
      expect(durationToMinutes(1, "Days")).toBe(1440);
      expect(durationToMinutes(2, "Days")).toBe(2880);
      expect(durationToMinutes(1, "Hours")).toBe(60);
      expect(durationToMinutes(3, "Hours")).toBe(180);
      expect(durationToMinutes(30, "Minutes")).toBe(30);
    });
  });

  describe("getDurationCategory", () => {
    it("categorizes correctly", () => {
      expect(getDurationCategory(1, "Days")).toBe("full-day");
      expect(getDurationCategory(2, "Days")).toBe("multi-day");
      expect(getDurationCategory(4, "Hours")).toBe("half-day");
      expect(getDurationCategory(8, "Hours")).toBe("full-day");
    });
  });

  describe("formatDurationFromMinutes & formatTourDuration (Hours/Days standardization)", () => {
    it("formats minute counts as Hours or Days without minute-based text", () => {
      expect(formatDurationFromMinutes(60)).toBe("1 Hour");
      expect(formatDurationFromMinutes(120)).toBe("2 Hours");
      expect(formatDurationFromMinutes(180)).toBe("3 Hours");
      expect(formatDurationFromMinutes(240)).toBe("4 Hours");
      expect(formatDurationFromMinutes(30)).toBe("0.5 Hours");
      expect(formatDurationFromMinutes(90)).toBe("1.5 Hours");
      expect(formatDurationFromMinutes(1440)).toBe("1 Day");
      expect(formatDurationFromMinutes(2880)).toBe("2 Days");
    });

    it("normalizes minute and 24h+ strings to Hours or Days", () => {
      expect(formatTourDuration("180 min")).toBe("3 Hours");
      expect(formatTourDuration("240 Minutes")).toBe("4 Hours");
      expect(formatTourDuration("30 min")).toBe("0.5 Hours");
      expect(formatTourDuration("1hr 30 min")).toBe("1.5 Hours");
      expect(formatTourDuration("24 Hours")).toBe("1 Day");
      expect(formatTourDuration("48 Hours")).toBe("2 Days");
    });
  });
});
