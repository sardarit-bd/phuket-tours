export interface AtvPickupAreaOption {
  area: string;
  times: string[];
}

interface RawAtvPickupSession {
  area?: string;
  firstPickup?: string;
  secondPickup?: string;
  thirdPickup?: string;
}

/**
 * Extracts configured ATV pickup areas and their valid pickup times from
 * `metadata.atvPickupSchedule.sessions`. Never fabricates or hardcodes areas/times.
 */
export function extractAtvPickupAreas(
  metadata?: Record<string, unknown> | null
): AtvPickupAreaOption[] {
  const schedule = (
    metadata as {
      atvPickupSchedule?: { sessions?: RawAtvPickupSession[] };
    } | null | undefined
  )?.atvPickupSchedule;
  if (!schedule || !Array.isArray(schedule.sessions)) return [];

  const result: AtvPickupAreaOption[] = [];
  for (const session of schedule.sessions) {
    const area = String(session?.area || "").trim();
    if (!area) continue;
    const times = [session.firstPickup, session.secondPickup, session.thirdPickup]
      .map((t) => String(t || "").trim())
      .filter((t) => t.length > 0);
    if (times.length > 0) {
      result.push({ area, times });
    }
  }
  return result;
}

export function getAtvPickupTimesForArea(
  areas: AtvPickupAreaOption[],
  selectedArea: string
): string[] {
  const normalized = selectedArea.trim().toLowerCase();
  if (!normalized) return [];
  const match = areas.find((a) => a.area.trim().toLowerCase() === normalized);
  return match ? match.times : [];
}

export function isValidAtvPickupSelection(
  areas: AtvPickupAreaOption[],
  selectedArea: string,
  selectedTime: string
): boolean {
  const times = getAtvPickupTimesForArea(areas, selectedArea);
  if (times.length === 0) return false;
  const normTime = selectedTime.trim().toLowerCase();
  return times.some((t) => t.trim().toLowerCase() === normTime);
}
