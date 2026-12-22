"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Compass } from "lucide-react";
import { Container } from "@/components/layout/container";
import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useGetPublicDestinationsQuery } from "../api/destinations-api";
import { DestinationCard } from "./destination-card";

function DestinationsGridSkeleton() {
  return (
    <div
      data-testid="destinations-loading"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:gap-7"
    >
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-[#E5EAED] bg-white shadow-xs"
        >
          <div className="aspect-[16/10] w-full animate-pulse bg-slate-200" />
          <div className="space-y-3 p-5">
            <div className="h-6 w-2/3 animate-pulse rounded-md bg-slate-200" />
            <div className="h-4 w-full animate-pulse rounded-md bg-slate-100" />
            <div className="h-4 w-4/5 animate-pulse rounded-md bg-slate-100" />
            <div className="pt-2">
              <div className="h-4 w-32 animate-pulse rounded-md bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DestinationsPageContent() {
  const {
    data: rawDestinations,
    isLoading,
    isError,
    refetch,
  } = useGetPublicDestinationsQuery();

  const destinations = React.useMemo(
    () => (rawDestinations ?? []).filter((d) => d.isPublished === true),
    [rawDestinations]
  );

  return (
    <>
      {/* Hero Section matching Tours listing visual style */}
      <section className="relative flex min-h-[220px] w-full items-center overflow-hidden sm:min-h-[260px] md:min-h-[290px]">
        <Image
          src="/images/hero/hero-img.jpg"
          alt="Phuket & Andaman Islands Destinations"
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E353B]/80 via-[#103D44]/55 to-black/30" />

        <Container className="relative z-10 max-w-[1320px] py-8 sm:py-10 md:py-12 lg:px-0">
          <div className="flex max-w-[760px] flex-col">
            <span className="font-outfit text-xs font-semibold uppercase tracking-[2px] text-white/90 drop-shadow-xs sm:text-[13px]">
              EXPLORE PHUKET
            </span>
            <h1 className="mt-2 font-outfit text-3xl font-bold leading-[1.15] tracking-tight text-white drop-shadow-sm sm:text-4xl md:text-[46px]">
              Destinations
            </h1>
            <p className="mt-2.5 max-w-[620px] font-outfit text-sm leading-relaxed text-white/90 drop-shadow-xs sm:text-base md:text-[16px]">
              Discover iconic islands, scenic bays, and unforgettable travel
              destinations across Phuket and the Andaman Sea.
            </p>

            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="mt-5 flex items-center gap-1.5 text-xs text-white/80 sm:mt-6 sm:text-sm"
            >
              <Link
                href="/"
                className="underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                Home
              </Link>
              <ChevronRight
                className="h-3.5 w-3.5 text-white/60"
                aria-hidden="true"
              />
              <span className="font-medium text-white" aria-current="page">
                Destinations
              </span>
            </nav>
          </div>
        </Container>
      </section>

      {/* Main Destinations Grid */}
      <main className="bg-white py-10 sm:py-12 lg:py-14">
        <Container className="max-w-[1320px] lg:px-0">
          {isLoading ? (
            <DestinationsGridSkeleton />
          ) : isError ? (
            <ErrorAlert
              className="p-6"
              title="Unable to load destinations"
              description="We couldn't reach our destinations directory right now. Please check your connection and try again."
              action={
                <Button
                  type="button"
                  size="sm"
                  onClick={() => refetch()}
                  className="rounded-full bg-primary px-5 text-xs font-semibold text-white hover:bg-primary-dark"
                >
                  Retry Loading
                </Button>
              }
            />
          ) : destinations.length === 0 ? (
            <div
              data-testid="destinations-empty"
              className="rounded-2xl border border-[#E5EAED] bg-[#F8FAFB] px-6 py-16 text-center"
            >
              <Compass
                className="mx-auto h-10 w-10 text-[#3297A3]/60"
                aria-hidden="true"
              />
              <h2 className="mt-4 font-outfit text-xl font-bold text-[#18282A]">
                No destinations available yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#556972]">
                We are preparing curated destination guides. In the meantime,
                browse all of our available Phuket tours and experiences.
              </p>
              <Link
                href="/tours"
                className="mt-6 inline-flex items-center justify-center rounded-full bg-[#3297A3] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#287D87]"
              >
                Browse All Tours
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-outfit text-2xl font-bold tracking-tight text-[#18282A]">
                    Popular Destinations
                  </h2>
                  <p className="mt-1 text-sm text-[#556972]">
                    Showing {destinations.length}{" "}
                    {destinations.length === 1 ? "destination" : "destinations"}
                  </p>
                </div>
              </div>

              <div
                data-testid="destinations-grid"
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:gap-7"
              >
                {destinations.map((destination) => (
                  <DestinationCard
                    key={destination.id}
                    destination={destination}
                  />
                ))}
              </div>
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
