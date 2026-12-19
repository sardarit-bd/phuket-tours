import { siteConfig } from "@/config/site";

export const PRODUCTION_PUBLIC_URL = "https://www.qbictravel.com";

/**
 * Normalizes the public base URL (trims whitespace and strips trailing slashes).
 * Falls back to siteConfig.url, or PRODUCTION_PUBLIC_URL if unset.
 */
function normalizeBaseUrl(baseUrl?: string): string {
  const raw = (baseUrl ?? siteConfig.url ?? "").trim();
  if (!raw) return PRODUCTION_PUBLIC_URL;
  return raw.replace(/\/+$/, "");
}

/**
 * Builds an absolute public URL by joining the normalized base URL and path
 * without duplicate slashes.
 */
export function buildPublicUrl(path: string, baseUrl?: string): string {
  const base = normalizeBaseUrl(baseUrl);
  const trimmedPath = String(path || "").trim();
  if (!trimmedPath || trimmedPath === "/") {
    return base;
  }

  // Separate query/hash from pathname so we only normalize slashes in the path
  const match = trimmedPath.match(/^([^?#]*)(.*)$/);
  const rawPathname = match ? match[1] : trimmedPath;
  const suffix = match ? match[2] : "";

  const normalizedPathname = rawPathname
    .replace(/^\/+/, "")
    .replace(/\/{2,}/g, "/");

  if (!normalizedPathname) {
    return `${base}${suffix}`;
  }

  return `${base}/${normalizedPathname}${suffix}`;
}

/**
 * Builds the canonical public URL for an individual tour:
 * `{siteConfig.url}/tours/{tourId}`
 */
export function buildTourUrl(id: string, baseUrl?: string): string {
  const cleanId = encodeURIComponent(String(id || "").trim());
  return buildPublicUrl(`/tours/${cleanId}`, baseUrl);
}

/**
 * Builds the public URL for a filtered tour category:
 * `{siteConfig.url}/tours?category={categorySlug}`
 */
export function buildCategoryUrl(slug: string, baseUrl?: string): string {
  const cleanSlug = encodeURIComponent(String(slug || "").trim());
  return buildPublicUrl(`/tours?category=${cleanSlug}`, baseUrl);
}

/**
 * Builds a WhatsApp click-to-chat share URL (`https://wa.me/?text=...`)
 * with proper URI encoding.
 */
export function buildWhatsAppShareUrl(message: string, url: string): string {
  const trimmedMessage = String(message || "").trim();
  const trimmedUrl = String(url || "").trim();
  const combined = trimmedMessage && trimmedUrl
    ? `${trimmedMessage} ${trimmedUrl}`
    : trimmedMessage || trimmedUrl;
  return `https://wa.me/?text=${encodeURIComponent(combined)}`;
}

/**
 * Default WhatsApp message copy for sharing an individual tour.
 */
export function buildTourShareMessage(tourName: string): string {
  const cleanName = String(tourName || "").trim();
  return cleanName
    ? `Check out "${cleanName}" on PhuketTours:`
    : "Check out this tour on PhuketTours:";
}

/**
 * Default WhatsApp message copy for sharing a tour category.
 */
export function buildCategoryShareMessage(categoryName: string): string {
  const cleanName = String(categoryName || "").trim();
  return cleanName
    ? `Explore ${cleanName} tours on PhuketTours:`
    : "Explore tours on PhuketTours:";
}
