import { siteConfig } from "@/config/site";

export const PRODUCTION_PUBLIC_URL = "https://www.qbictravel.com";

const IPV4_HOSTNAME_REGEX = /^(\d{1,3}\.){3}\d{1,3}$/;

/**
 * Returns true if the URL's hostname is a non-loopback IP address
 * (e.g., a raw VPS IP like 72.61.112.137) rather than a real domain or localhost.
 */
function isPublicIpUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]") {
      return false;
    }
    if (IPV4_HOSTNAME_REGEX.test(hostname)) {
      return true;
    }
    // IPv6 literal hostnames in URL.hostname are enclosed in brackets
    if (hostname.startsWith("[") && hostname.endsWith("]")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Normalizes the public base URL (trims whitespace and strips trailing slashes).
 * Prefers an explicit baseUrl, then NEXT_PUBLIC_SITE_URL, then siteConfig.url.
 * Preserves localhost/127.0.0.1 for local development, but replaces raw public
 * server IP addresses (e.g. https://72.61.112.137) with PRODUCTION_PUBLIC_URL.
 */
function normalizeBaseUrl(baseUrl?: string): string {
  const configured = (
    baseUrl ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    siteConfig.url ??
    ""
  ).trim();

  if (!configured) return PRODUCTION_PUBLIC_URL;
  if (isPublicIpUrl(configured)) return PRODUCTION_PUBLIC_URL;

  return configured.replace(/\/+$/, "");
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
 * Builds the canonical public URL for an SEO Destination Landing Page:
 * `{siteConfig.url}/tour-destination/{slug}/`
 */
export function buildDestinationUrl(slug: string, baseUrl?: string): string {
  const cleanSlug = encodeURIComponent(String(slug || "").trim());
  return `${buildPublicUrl(`/tour-destination/${cleanSlug}`, baseUrl)}/`;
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

/**
 * Default WhatsApp message copy for sharing an SEO Destination Landing Page.
 */
export function buildDestinationShareMessage(destinationName: string): string {
  const cleanName = String(destinationName || "").trim();
  return cleanName
    ? `Discover ${cleanName} tours on PhuketTours:`
    : "Discover Phuket tours on PhuketTours:";
}
