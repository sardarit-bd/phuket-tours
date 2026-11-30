/**
 * Formats and normalizes a time or time range string to a consistent 12-hour format (e.g. "08:30 AM – 01:30 PM").
 * Handles:
 *  - Single time: "08:30" -> "08:30 AM", "13:30" -> "01:30 PM", "8:30 am" -> "08:30 AM"
 *  - Time range: "8:30 am - 13:30 pm" -> "08:30 AM – 01:30 PM"
 *  - "08:30 - 13:30" -> "08:30 AM – 01:30 PM"
 *  - Already formatted 12h: "08:30 AM" -> "08:30 AM"
 */
export function formatDepartureTime(rawTime?: string | null): string {
  if (!rawTime || typeof rawTime !== "string") return "";
  const trimmed = rawTime.trim();
  if (!trimmed) return "";

  // Check if it's a range separated by "-", "–", "—", or "to"
  const rangeParts = trimmed.split(/\s*(?:[-–—]|(?:\bto\b))\s*/i);
  if (rangeParts.length === 2 && rangeParts[0] && rangeParts[1]) {
    const startFormatted = formatSingleTime(rangeParts[0]);
    const endFormatted = formatSingleTime(rangeParts[1]);
    if (startFormatted && endFormatted) {
      return `${startFormatted} – ${endFormatted}`;
    }
  }

  return formatSingleTime(trimmed) || trimmed;
}

/**
 * Normalizes a single time piece like "08:30", "13:30 pm", "8:30", "1:30 PM", "08:30 AM".
 */
export function formatSingleTime(raw: string): string {
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?:\s*([ap]m))?$/i);
  if (!match) return raw.trim();

  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const ampmModifier = match[3]?.toUpperCase();

  if (isNaN(hours) || hours < 0 || hours > 24) return raw.trim();

  let period: "AM" | "PM" = "AM";

  if (ampmModifier) {
    // If explicit modifier exists
    if (hours > 12) {
      // e.g. "13:30 pm" -> 13 is PM, convert 13 to 1
      hours = hours % 12;
      period = "PM";
    } else if (hours === 12) {
      period = ampmModifier === "AM" ? "AM" : "PM";
    } else {
      period = ampmModifier === "PM" ? "PM" : "AM";
    }
  } else {
    // 24-hour style inference
    if (hours >= 12) {
      period = "PM";
      if (hours > 12) hours -= 12;
    } else {
      period = "AM";
      if (hours === 0) hours = 12;
    }
  }

  const paddedHours = String(hours).padStart(2, "0");
  return `${paddedHours}:${minutes} ${period}`;
}

/**
 * Normalizes session name (e.g. replacing legacy "Morning Custom Pickup" with "Morning Session").
 */
export function formatSessionName(rawName?: string | null): string {
  if (!rawName || typeof rawName !== "string") return "";
  const trimmed = rawName.trim();
  if (/^morning\s+custom\s+pickup$/i.test(trimmed)) {
    return "Morning Session";
  }
  if (/^afternoon\s+custom\s+pickup$/i.test(trimmed)) {
    return "Afternoon Session";
  }
  return trimmed;
}
