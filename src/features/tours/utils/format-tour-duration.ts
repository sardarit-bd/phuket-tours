/**
 * Formats a tour's duration string so the time unit is always explicit
 * without inventing units or converting between days and hours.
 */
export function formatTourDuration(
  duration?: string | null,
  durationCategory?: string | null
): string {
  const raw = (duration || "").trim();
  if (!raw) return "";

  const lower = raw.toLowerCase();

  // Normalize raw category slugs if stored directly as duration
  if (lower === "full-day") return "Full Day";
  if (lower === "half-day") return "Half Day";
  if (lower === "multi-day") return "Multi-Day";

  // If duration already contains an explicit unit or descriptive period, preserve as-is
  if (/\b(min|mins|minute|minutes|hr|hrs|hour|hours|day|days|night|nights|week|weeks|evening|morning|afternoon)\b/i.test(raw)) {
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
 * 2. Active package `durationMinutes` (if present and > 0)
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
  if (!Number.isFinite(mins) || mins <= 0) return "";

  if (mins >= 60 && mins % 60 === 0) {
    const hrs = mins / 60;
    return `${hrs} ${hrs === 1 ? "Hour" : "Hours"}`;
  }
  return `${mins} Minutes`;
}
