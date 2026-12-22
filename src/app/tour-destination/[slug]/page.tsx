import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, MapPin, MessageCircle, Compass } from "lucide-react";
import { siteConfig } from "@/config/site";
import { mapServiceToTour } from "@/features/tours/api/tours-api";
import type { ServiceRecord } from "@/features/tours/types/tour";
import { DestinationToursGrid } from "@/features/tours/components/destination-tours-grid";
import {
  buildDestinationUrl,
  buildDestinationShareMessage,
  buildWhatsAppShareUrl,
} from "@/lib/share/whatsapp";
import { getHeroImageUrl } from "@/features/admin/utils/cloudinary-url";

export interface PublicDestinationResponse {
  id: string;
  name: string;
  slug: string;
  description: string;
  seoTitle: string;
  metaDescription: string;
  heroImage: string;
  isPublished: boolean;
  tourIds: string[];
  tourCount: number;
  publishedTourCount: number;
  tours: ServiceRecord[];
  createdAt: string;
  updatedAt: string;
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

async function fetchPublicDestination(
  slug: string
): Promise<PublicDestinationResponse | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/tour-destinations/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !json?.data || !json.data.isPublished) {
      return null;
    }
    return json.data as PublicDestinationResponse;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const destination = await fetchPublicDestination(slug);

  if (!destination) {
    return {
      title: "Destination Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title = destination.seoTitle || `${destination.name} Tours`;
  const description =
    destination.metaDescription ||
    destination.description ||
    `Explore and book ${destination.name} tours with ${siteConfig.name}.`;
  const canonicalUrl = buildDestinationUrl(destination.slug);
  const ogImages = destination.heroImage
    ? [{ url: destination.heroImage, alt: destination.name }]
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      title,
      description,
      siteName: siteConfig.name,
      ...(ogImages ? { images: ogImages } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(destination.heroImage ? { images: [destination.heroImage] } : {}),
    },
  };
}

export default async function TourDestinationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const destination = await fetchPublicDestination(slug);

  if (!destination) {
    notFound();
  }

  const tours = Array.isArray(destination.tours)
    ? destination.tours.map(mapServiceToTour)
    : [];

  const canonicalUrl = buildDestinationUrl(destination.slug);
  const whatsappShareUrl = buildWhatsAppShareUrl(
    buildDestinationShareMessage(destination.name),
    canonicalUrl
  );

  return (
    <div
      className="flex min-h-screen flex-col bg-[#F8FAFB]"
      data-testid="tour-destination-page"
    >
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0F4C5C] via-[#176779] to-[#2B9BA8] text-white">
        {destination.heroImage && (
          <div className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getHeroImageUrl(destination.heroImage)}
              alt={destination.name}
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D36]/90 via-[#0F4C5C]/65 to-[#0F4C5C]/40" />
          </div>
        )}

        <div className="relative mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          {/* Back to Destinations Link */}
          <div className="mb-4">
            <Link
              href="/destinations"
              data-testid="back-to-destinations-link"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Back to Destinations</span>
            </Link>
          </div>

          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-white/80"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-white/50" />
            <Link href="/destinations" className="hover:text-white transition-colors">
              Destinations
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-white/50" />
            <span className="text-white">{destination.name}</span>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                <MapPin className="h-3.5 w-3.5" />
                <span>Phuket Destination Guide</span>
              </div>

              <h1
                className="font-outfit text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
                data-testid="destination-title"
              >
                {destination.name}
              </h1>

              {destination.description && (
                <p
                  className="max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base"
                  data-testid="destination-description"
                >
                  {destination.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs">
                <Compass className="h-4 w-4" />
                <span>
                  {tours.length} {tours.length === 1 ? "Tour" : "Tours"}{" "}
                  Available
                </span>
              </div>

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="destination-whatsapp-share"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Share via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Tour Listings */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-outfit text-xl font-bold text-[#18282A] sm:text-2xl">
              Available {destination.name} Tours
            </h2>
            <p className="mt-1 text-sm text-[#74818A]">
              Compare packages, view full itineraries, and book directly online.
            </p>
          </div>
          <Link
            href="/tours"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Explore all Phuket tours →
          </Link>
        </div>

        <DestinationToursGrid
          tours={tours}
          destinationSlug={destination.slug}
          destinationName={destination.name}
        />
      </main>
    </div>
  );
}
