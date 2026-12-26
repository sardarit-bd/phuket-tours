const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isTourUuid(value: string): boolean {
  return UUID_REGEX.test(String(value || "").trim());
}

/**
 * Returns the canonical public tour path using slug when available,
 * falling back to UUID for backward compatibility with unmigrated records.
 */
export function getTourHref(tour: { id: string; slug?: string | null }): string {
  const segment = tour.slug && tour.slug.trim() ? tour.slug.trim() : tour.id;
  return `/tours/${segment}`;
}
