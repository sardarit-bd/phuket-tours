import { describe, it, expect } from "vitest";
import {
  extractAtvPickupAreas,
  getAtvPickupTimesForArea,
  isValidAtvPickupSelection,
} from "./atv-pickup";

const SAMPLE_METADATA = {
  atvPickupSchedule: {
    sessions: [
      { area: "Patong", firstPickup: "08:30 AM", secondPickup: "12:00 PM", thirdPickup: "02:30 PM" },
      { area: "Kata–Karon", firstPickup: "08:45 AM", secondPickup: "12:15 PM", thirdPickup: "02:45 PM" },
      { area: "Rawai–Chalong–Nai Harn", firstPickup: "08:30 AM", secondPickup: "11:00 AM", thirdPickup: "01:30 PM" },
    ],
  },
};

describe("ATV Pickup Area & Time Helpers", () => {
  it("extracts Patong, Kata–Karon, and Rawai–Chalong–Nai Harn pickup times accurately", () => {
    const areas = extractAtvPickupAreas(SAMPLE_METADATA);
    expect(areas).toHaveLength(3);
    expect(getAtvPickupTimesForArea(areas, "Patong")).toEqual(["08:30 AM", "12:00 PM", "02:30 PM"]);
    expect(getAtvPickupTimesForArea(areas, "Kata–Karon")).toEqual(["08:45 AM", "12:15 PM", "02:45 PM"]);
    expect(getAtvPickupTimesForArea(areas, "Rawai–Chalong–Nai Harn")).toEqual([
      "08:30 AM",
      "11:00 AM",
      "01:30 PM",
    ]);
  });

  it("validates matching area/time and rejects mismatched or missing selections", () => {
    const areas = extractAtvPickupAreas(SAMPLE_METADATA);
    expect(isValidAtvPickupSelection(areas, "Patong", "08:30 AM")).toBe(true);
    expect(isValidAtvPickupSelection(areas, "Kata–Karon", "12:15 PM")).toBe(true);
    expect(isValidAtvPickupSelection(areas, "Rawai–Chalong–Nai Harn", "01:30 PM")).toBe(true);

    // Mismatched area/time combinations
    expect(isValidAtvPickupSelection(areas, "Patong", "08:45 AM")).toBe(false);
    expect(isValidAtvPickupSelection(areas, "Kata–Karon", "08:30 AM")).toBe(false);
    expect(isValidAtvPickupSelection(areas, "Patong", "")).toBe(false);
    expect(isValidAtvPickupSelection(areas, "Unknown Area", "08:30 AM")).toBe(false);
  });
});
