import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { isTourUuid } from "@/lib/tour-url";
import TourDetailsClient from "./tour-details-client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

interface PublicServiceMeta {
  id: string;
  name: string;
  slug?: string | null;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
}

async function fetchTourForSeo(idOrSlug: string): Promise<PublicServiceMeta | null> {
  if (!idOrSlug) return null;
  try {
    const res = await fetch(
      `${API_BASE_URL}/services/${encodeURIComponent(idOrSlug)}`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

function buildQueryString(
  searchParams: Record<string, string | string[] | undefined>
): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(searchParams)) {
    if (Array.isArray(val)) {
      val.forEach((v) => qs.append(key, v));
    } else if (typeof val === "string") {
      qs.set(key, val);
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const tour = await fetchTourForSeo(id);
  if (!tour) {
    return { title: "Tour Details — PhuketTours" };
  }
  const canonicalSegment = tour.slug && tour.slug.trim() ? tour.slug.trim() : tour.id;
  const canonicalPath = `/tours/${canonicalSegment}`;
  const description =
    (typeof tour.description === "string" && tour.description.slice(0, 160)) ||
    `Book ${tour.name} with PhuketTours.`;
  const featuredImage =
    typeof tour.metadata?.featuredImage === "string"
      ? tour.metadata.featuredImage
      : undefined;

  return {
    title: `${tour.name} — PhuketTours`,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: tour.name,
      description,
      url: canonicalPath,
      images: featuredImage ? [{ url: featuredImage }] : undefined,
    },
  };
}

export default async function TourDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;

  // Permanent 308/301 redirect from legacy UUID URL to canonical slug URL
  if (isTourUuid(id)) {
    const tour = await fetchTourForSeo(id);
    if (tour?.slug && tour.slug.trim() && tour.slug.trim() !== id) {
      const resolvedSearchParams = await searchParams;
      const qs = buildQueryString(resolvedSearchParams);
      permanentRedirect(`/tours/${tour.slug.trim()}${qs}`);
    }
  }

  return <TourDetailsClient />;
}
