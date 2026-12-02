import { formatDurationFromMinutes } from "./duration-converter";

/**
 * Formats a tour's duration string so the time unit is always explicit
 * in Hours or Days (never minute-based display text).
 */
export function formatTourDuration(
  duration?: string | null,
  durationCategory?: string | null
): string {
  const raw = (duration || "").trim();
  if (!raw) return "";

  const lower = raw.toLowerCase();

  // Normalize raw category slugs if stored directly as duration
  if (lower === "full-day") return "1 Day";
  if (lower === "half-day") return "Half Day";
  if (lower === "multi-day") return "Multi-Day";

  // Convert explicit minute-only strings (e.g., "180 min", "240 Minutes", "30 min") to Hours or Days
  const minMatch = raw.match(/^(\d+(?:\.\d+)?)\s*(?:mins?|minutes?)$/i);
  if (minMatch) {
    return formatDurationFromMinutes(parseFloat(minMatch[1]));
  }

  // Convert compound hour+minute strings (e.g., "1hr 30 min", "1 hour 30 minutes") to decimal Hours
  const hrMinMatch = raw.match(/^(\d+(?:\.\d+)?)\s*(?:hrs?|hours?)\s+(\d+(?:\.\d+)?)\s*(?:mins?|minutes?)$/i);
  if (hrMinMatch) {
    const totalMinutes = parseFloat(hrMinMatch[1]) * 60 + parseFloat(hrMinMatch[2]);
    return formatDurationFromMinutes(totalMinutes);
  }

  // Convert multiples of 24 Hours (e.g., "24 Hours" -> "1 Day", "48 Hours" -> "2 Days")
  const hrMatch = raw.match(/^(\d+(?:\.\d+)?)\s*(?:hrs?|hours?)$/i);
  if (hrMatch) {
    const hrs = parseFloat(hrMatch[1]);
    if (hrs >= 24 && hrs % 24 === 0) {
      const days = hrs / 24;
      return `${days} ${days === 1 ? "Day" : "Days"}`;
    }
    return `${hrs} ${hrs === 1 ? "Hour" : "Hours"}`;
  }

  // If duration already contains an explicit non-minute unit or descriptive period, preserve as-is
  if (/\b(day|days|night|nights|week|weeks|evening|morning|afternoon)\b/i.test(raw)) {
    return raw;
  }

  // If duration is a bare number or numeric range (e.g. "3-4", "3–4", "2", "1"),
  // append the unit matching the tour's configured durationCategory.
  const numericRangeMatch = raw.match(/^(\d+(?:\.\d+)?)(?:\s*[-–—]\s*(\d+(?:\.\d+)?))?$/);
  if (numericRangeMatch) {
    const first = Number(numericRangeMatch[1]);
    const second = numericRangeMatch[2] ? Number(numericRangeMatch[2]) : null;
    const isSingular = second === null && first === 1;
    const normalizedRange = second !== null ? `${numericRangeMatch[1]}–${numericRangeMatch[2]}` : numericRangeMatch[1];

    const cat = (durationCategory || "").toLowerCase();
    if (cat === "multi-day") {
      return `${normalizedRange} ${isSingular ? "Day" : "Days"}`;
    }
    if (cat === "half-day" || cat === "full-day") {
      return `${normalizedRange} ${isSingular ? "Hour" : "Hours"}`;
    }
  }

  return raw;
}

/**
 * Resolves a tour's display duration strictly from actual saved data:
 * 1. Explicit `tour.duration` (formatted via `formatTourDuration`)
 * 2. Active package `durationMinutes` (formatted in Hours or Days)
 * Returns "" when no duration exists — never fabricates a placeholder.
 */
export function resolveTourDuration(tour: {
  duration?: string | null;
  durationCategory?: string | null;
  packages?: Array<{ durationMinutes?: number | null; isActive?: boolean }> | null;
}): string {
  const formatted = formatTourDuration(tour.duration, tour.durationCategory);
  if (formatted) return formatted;

  const pkgs = Array.isArray(tour.packages) ? tour.packages : [];
  const activePkg = pkgs.find((p) => p.isActive !== false && Number(p.durationMinutes) > 0) ?? pkgs.find((p) => Number(p.durationMinutes) > 0);
  const mins = Number(activePkg?.durationMinutes);
  return formatDurationFromMinutes(mins);
}
