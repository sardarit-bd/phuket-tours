/**
 * Formats a human-readable booking reference.
 * Prefers the sequential Booking Number (e.g. "DTP1000") when present,
 * falling back to the legacy 8-character uppercase UUID prefix for older records.
 */
export function formatBookingRef(
  bookingNumber?: string | null,
  id?: string | null
): string {
  const num = bookingNumber?.trim();
  if (num) return num;
  return (id || "").slice(0, 8).toUpperCase();
}
