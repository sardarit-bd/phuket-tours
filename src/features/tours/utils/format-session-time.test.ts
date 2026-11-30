import { describe, it, expect } from "vitest";
import {
  formatDepartureTime,
  formatSingleTime,
  formatSessionName,
} from "./format-session-time";

describe("format-session-time", () => {
  describe("formatSingleTime", () => {
    it("converts 24h string to 12h AM format", () => {
      expect(formatSingleTime("08:30")).toBe("08:30 AM");
      expect(formatSingleTime("8:30")).toBe("08:30 AM");
    });

    it("converts 24h string to 12h PM format", () => {
      expect(formatSingleTime("13:30")).toBe("01:30 PM");
      expect(formatSingleTime("12:00")).toBe("12:00 PM");
    });

    it("normalizes mixed 13:30 pm to 01:30 PM", () => {
      expect(formatSingleTime("13:30 pm")).toBe("01:30 PM");
    });

    it("keeps already formatted times clean", () => {
      expect(formatSingleTime("08:30 AM")).toBe("08:30 AM");
      expect(formatSingleTime("01:30 PM")).toBe("01:30 PM");
    });
  });

  describe("formatDepartureTime", () => {
    it("normalizes mixed range '8:30 am - 13:30 pm' to '08:30 AM – 01:30 PM'", () => {
      expect(formatDepartureTime("8:30 am - 13:30 pm")).toBe("08:30 AM – 01:30 PM");
    });

    it("normalizes '08:30 - 13:30' to '08:30 AM – 01:30 PM'", () => {
      expect(formatDepartureTime("08:30 - 13:30")).toBe("08:30 AM – 01:30 PM");
    });

    it("handles single time", () => {
      expect(formatDepartureTime("08:30")).toBe("08:30 AM");
      expect(formatDepartureTime("13:30")).toBe("01:30 PM");
    });
  });

  describe("formatSessionName", () => {
    it("replaces 'Morning Custom Pickup' with 'Morning Session'", () => {
      expect(formatSessionName("Morning Custom Pickup")).toBe("Morning Session");
      expect(formatSessionName("morning custom pickup")).toBe("Morning Session");
    });

    it("replaces 'Afternoon Custom Pickup' with 'Afternoon Session'", () => {
      expect(formatSessionName("Afternoon Custom Pickup")).toBe("Afternoon Session");
    });

    it("preserves other session names intact", () => {
      expect(formatSessionName("Morning Session")).toBe("Morning Session");
      expect(formatSessionName("Afternoon Sunset Safari")).toBe("Afternoon Sunset Safari");
      expect(formatSessionName("VIP Speedboat Departure")).toBe("VIP Speedboat Departure");
    });
  });
});
