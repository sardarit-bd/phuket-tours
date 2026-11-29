"use client";

import * as React from "react";
import { MapPin, Clock, Car, Users, Languages, Tag, ShieldCheck } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import type { Tour } from "@/features/tours/types/tour";
import {
  extractTourPackagePricing,
  extractTourPackagePickup,
} from "@/features/tours/utils/tour-package-pricing";

function fmt(amount: number, currency: string): string {
  try {
    return formatPrice(amount, currency);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  }
}

export function TourPackageDetailsSection({ tour }: { tour: Tour }) {
  const pricing = extractTourPackagePricing(tour.metadata);
  const pickup = extractTourPackagePickup(tour.metadata);

  if (!pricing && !pickup) {
    return null;
  }

  const currency = pricing?.currency || pickup?.currency || tour.price.currency || "THB";
  const taxRate =
    typeof (tour.metadata as Record<string, unknown> | undefined)?.taxRate === "number"
      ? ((tour.metadata as Record<string, unknown>).taxRate as number)
      : undefined;

  const hasDiscount =
    pricing &&
    pricing.discountedPrice !== undefined &&
    pricing.discountedPrice !== null &&
    pricing.discountedPrice > 0 &&
    pricing.discountedPrice < pricing.adultPrice;

  const hasLanguageGuide =
    pricing &&
    typeof pricing.languageGuidePrice === "number" &&
    pricing.languageGuidePrice > 0;

  return (
    <div
      data-testid="tour-package-details-section"
      className="mt-8 grid gap-6 lg:grid-cols-2"
    >
      {/* ── Configured Pricing ──────────────────────────────────────── */}
      {pricing && (
        <section
          data-testid="tour-package-pricing-card"
          className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Tag className="h-4.5 w-4.5 text-[#176779]" />
              <h2 className="font-outfit text-base font-bold text-[#18282A]">
                Package Pricing
              </h2>
            </div>
            <span className="rounded-full bg-[#F1F5F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#516268]">
              {currency}
              {taxRate && taxRate > 0 ? ` · +${taxRate}% VAT` : ""}
            </span>
          </div>

          <div className="divide-y divide-[#EFF3F4] text-sm">
            {/* Adult */}
            <div className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold text-[#18282A]">Adult</p>
                <p className="text-xs text-[#74818A]">Standard adult ticket</p>
              </div>
              <div className="text-right">
                {hasDiscount ? (
                  <div className="flex items-baseline gap-2 justify-end">
                    <span className="text-xs text-[#8A9A9C] line-through">
                      {fmt(pricing.adultPrice, currency)}
                    </span>
                    <span className="font-bold text-[#176779]">
                      {fmt(pricing.discountedPrice!, currency)}
                    </span>
                  </div>
                ) : (
                  <span className="font-bold text-[#18282A]">
                    {fmt(pricing.adultPrice, currency)}
                  </span>
                )}
              </div>
            </div>

            {/* Child */}
            {typeof pricing.childPrice === "number" && pricing.childPrice >= 0 && (
              <div className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-[#18282A]">Child</p>
                  {pricing.childAgeRange && (
                    <p className="text-xs text-[#74818A]">
                      Ages {pricing.childAgeRange}
                    </p>
                  )}
                </div>
                <span className="font-bold text-[#18282A]">
                  {fmt(pricing.childPrice, currency)}
                </span>
              </div>
            )}

            {/* Infant */}
            <div className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold text-[#18282A]">Infant</p>
                {pricing.infantAgeRange && (
                  <p className="text-xs text-[#74818A]">
                    Ages {pricing.infantAgeRange}
                  </p>
                )}
              </div>
              {pricing.freeInfant !== false ? (
                <span className="inline-flex items-center rounded-full bg-[#E6F4F1] px-2.5 py-0.5 text-xs font-semibold text-[#0E7A67]">
                  Free
                </span>
              ) : (
                <span className="font-bold text-[#18282A]">
                  {fmt(pricing.infantPrice ?? 0, currency)}
                </span>
              )}
            </div>

            {/* Language Guide Add-on */}
            {hasLanguageGuide && (
              <div className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2">
                  <Languages className="h-4 w-4 text-[#176779]" />
                  <div>
                    <p className="font-semibold text-[#18282A]">Language Guide</p>
                    <p className="text-xs text-[#74818A]">Optional add-on</p>
                  </div>
                </div>
                <span className="font-bold text-[#176779]">
                  +{fmt(pricing.languageGuidePrice!, currency)}
                </span>
              </div>
            )}
          </div>

          {/* Guest limits */}
          {(pricing.minGuests || pricing.maxGuests) && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#F8FAFB] px-3 py-2 text-xs text-[#516268]">
              <Users className="h-3.5 w-3.5 text-[#176779] shrink-0" />
              <span>
                {pricing.minGuests && pricing.maxGuests
                  ? `Group size: ${pricing.minGuests}–${pricing.maxGuests} guests`
                  : pricing.minGuests
                    ? `Minimum ${pricing.minGuests} guest(s)`
                    : `Maximum ${pricing.maxGuests} guest(s)`}
              </span>
            </div>
          )}
        </section>
      )}

      {/* ── Configured Pickup & Transfer Information ────────────────── */}
      {pickup && (
        <section
          data-testid="tour-package-pickup-card"
          className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 shadow-2xs"
        >
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-4.5 w-4.5 text-[#176779]" />
            <h2 className="font-outfit text-base font-bold text-[#18282A]">
              Pickup & Transfer Information
            </h2>
          </div>

          {/* Configured Pickup Locations & Time Ranges */}
          {pickup.locations.length > 0 && (
            <div className="space-y-1.5 mb-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#74818A]">
                Hotel Pickup Schedule
              </p>
              <div className="divide-y divide-[#EFF3F4] rounded-xl border border-[#EFF3F4] overflow-hidden">
                {pickup.locations.map((loc) => (
                  <div
                    key={loc.id || loc.location}
                    className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs bg-white"
                  >
                    <span className="font-medium text-[#18282A]">{loc.location}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#176779] shrink-0">
                      <Clock className="h-3 w-3" />
                      {loc.pickupTime}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Free Transfer Locations / Piers */}
          {pickup.freeTransferPiers.length > 0 && (
            <div className="mb-4 rounded-xl bg-[#E6F4F1]/70 border border-[#C6E7DF] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E7A67] mb-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Free Transfer Locations</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pickup.freeTransferPiers.map((pier) => (
                  <span
                    key={pier}
                    className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#0E7A67] border border-[#C6E7DF]"
                  >
                    {pier}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Private Transfer Option */}
          {pickup.privateTransferPrice > 0 && (
            <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Car className="h-4.5 w-4.5 text-[#176779] shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-[#18282A]">
                    Private Transfer Available
                  </p>
                  <p className="text-[11px] text-[#74818A]">
                    Up to 1–{pickup.privateTransferMaxPassengers} passengers per van
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-[#176779] shrink-0">
                {fmt(pickup.privateTransferPrice, currency)} / van
              </span>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
