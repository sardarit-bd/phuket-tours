export type DurationUnit = "Minutes" | "Hours" | "Days";

export interface ParsedDuration {
  value: number;
  unit: DurationUnit;
}

/**
 * Parses any existing duration string (e.g. "1 Day", "2 Days", "6 Hours", "180 min", "30 Minutes")
 * or minutes number into a structured { value, unit }.
 */
export function parseDuration(raw?: string | number | null, defaultUnit: DurationUnit = "Hours"): ParsedDuration {
  if (typeof raw === "number") {
    if (raw <= 0) return { value: 1, unit: defaultUnit };
    if (raw >= 1440 && raw % 1440 === 0) {
      return { value: raw / 1440, unit: "Days" };
    }
    if (raw >= 60 && raw % 60 === 0) {
      return { value: raw / 60, unit: "Hours" };
    }
    return { value: raw, unit: "Minutes" };
  }

  if (!raw || typeof raw !== "string") {
    return { value: 1, unit: defaultUnit };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: 1, unit: defaultUnit };
  }

  // Match: number + optional unit
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(days?|hrs?|hours?|mins?|minutes?)?$/i);
  if (match) {
    const val = parseFloat(match[1]);
    const unitStr = (match[2] || "").toLowerCase();

    if (unitStr.startsWith("day")) {
      return { value: val, unit: "Days" };
    }
    if (unitStr.startsWith("hr") || unitStr.startsWith("hour")) {
      return { value: val, unit: "Hours" };
    }
    if (unitStr.startsWith("min")) {
      // If large minutes (e.g. 1440 or 180), convert to friendly unit
      if (val >= 1440 && val % 1440 === 0) return { value: val / 1440, unit: "Days" };
      if (val >= 60 && val % 60 === 0) return { value: val / 60, unit: "Hours" };
      return { value: val, unit: "Minutes" };
    }
    return { value: val, unit: defaultUnit };
  }

  // Handle standard categories like "full-day" -> 1 Day, "half-day" -> 4 Hours
  const lower = trimmed.toLowerCase();
  if (lower === "full-day") return { value: 1, unit: "Days" };
  if (lower === "half-day") return { value: 4, unit: "Hours" };

  return { value: 1, unit: defaultUnit };
}

export function formatDurationFromMinutes(minutes: number | null | undefined): string {
  const mins = Number(minutes);
  if (!Number.isFinite(mins) || mins <= 0) return "";
  if (mins >= 1440 && mins % 1440 === 0) {
    const days = mins / 1440;
    return `${days} ${days === 1 ? "Day" : "Days"}`;
  }
  const hours = Math.round((mins / 60) * 100) / 100;
  if (hours === 1) return "1 Hour";
  return `${hours} Hours`;
}

/**
 * Formats a duration into a clean customer-facing string with correct singular/plural.
 * Examples:
 *  - 1 + "Days"    -> "1 Day"
 *  - 2 + "Days"    -> "2 Days"
 *  - 1 + "Hours"   -> "1 Hour"
 *  - 3 + "Hours"   -> "3 Hours"
 *  - 30 + "Minutes"-> "30 Minutes"
 *  - 1 + "Minutes" -> "1 Minute"
 */
export function formatFriendlyDuration(value: number, unit: DurationUnit): string {
  const safeVal = Math.max(1, Math.round(value));
  if (unit === "Days") {
    return `${safeVal} ${safeVal === 1 ? "Day" : "Days"}`;
  }
  if (unit === "Hours") {
    return `${safeVal} ${safeVal === 1 ? "Hour" : "Hours"}`;
  }
  return `${safeVal} ${safeVal === 1 ? "Minute" : "Minutes"}`;
}

/**
 * Converts a structured duration to total minutes for backward-compatible integer storage.
 */
export function durationToMinutes(value: number, unit: DurationUnit): number {
  const safeVal = Math.max(1, value);
  if (unit === "Days") {
    return safeVal * 1440;
  }
  if (unit === "Hours") {
    return safeVal * 60;
  }
  return safeVal;
}

/**
 * Converts duration value and unit to a standard category slug:
 * "half-day" (<= 6 hours) | "full-day" (7-24 hours or 1 day) | "multi-day" (>= 2 days)
 */
export function getDurationCategory(value: number, unit: DurationUnit): "half-day" | "full-day" | "multi-day" {
  if (unit === "Days") {
    return value > 1 ? "multi-day" : "full-day";
  }
  if (unit === "Hours") {
    return value <= 6 ? "half-day" : "full-day";
  }
  return "half-day";
}
